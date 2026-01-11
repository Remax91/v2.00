import Fastify from "fastify";
import axios from "axios";
import { Client } from "./model/Client.js";
import cors from "@fastify/cors";
import mongoose from "mongoose";

const yandexSubnets = [
  "77.88.0.0/18",
  "5.255.192.0/18",
  "77.88.32.0/20",
  "37.9.64.0/18",
  "77.88.26.26",
  "87.250.241.78",
  "87.250.241.65",
  "77.88.59.171",
  "77.88.44.121",
  "95.25.54.169",
  "77.88.23.5",
  "80.251.119.140",
  "95.108.142.150",
  "77.88.17.195",
  "93.158.130.181",
  "83.222.5.171",
  "77.88.17.197",
  "93.158.130.182",
  "77.88.17.198",
  "95.108.147.181",
  "95.108.147.238",
  "95.108.147.241",
  "77.88.17.196",
  "95.108.147.242",
];

const scannerUserAgents = [
  "CensysInspect",
  "Shodan",
  "Masscan",
  "Zgrab",
  "Nuclei",
  "Nessus",
  "OpenVAS",
  "QualysGuard",
  "Rapid7",
  "Acunetix",
  "Nikto",
  "Dirbuster",
  "Gobuster",
  "Dirb",
  "Wpscan",
  "Sqlmap",
  "Burp Suite",
  "OWASP ZAP",
  "Fiddler",
  "Charles Proxy",
  "Postman",
  "Insomnia",
  "Httpie",
  "Curl",
  "Wget",
  "Lynx",
  "Elinks",
  "Links",
  "W3m",
  "HTTrack",
  "wget",
  "curl",
];

//----------settings db connection----------//

const MONGO_URI =
  process.env.MONGO_URI ||
  "mongodb://root:rootpassword@mongo:27017/testdb?authSource=admin";

const fastify = Fastify({ logger: true });

fastify.register(cors, {
  origin: true,
  methods: ["GET", "POST", "OPTIONS"],
});

function ipToInt(ip) {
  if (!ip || typeof ip !== "string") {
    return null;
  }
  return ip.split(".").reduce((acc, oct) => (acc << 8) + parseInt(oct, 10), 0);
}

function ipInSubnet(ip, subnet) {
  if (!ip) return false;
  const [range, bits] = subnet.split("/");
  const mask = -1 << (32 - bits);
  const ipNum = ipToInt(ip);
  if (ipNum === null) return false;
  const rangeNum = ipToInt(range);
  return (ipNum & mask) === (rangeNum & mask);
}

function isYandexBot({ userAgent, ip, events, touchPatterns, campaigns = [] }) {
  if (
    /YandexBot|YandexImages|YandexRenderResourcesBot|YandexAccessibilityBot/i.test(
      userAgent
    )
  ) {
    return true;
  }

  if (yandexSubnets.some((subnet) => ipInSubnet(ip, subnet))) {
    return true;
  }

  if (
    (!events || events.length === 0) &&
    (!touchPatterns || touchPatterns.length === 0)
  ) {
    return true;
  }
  if (campaigns.length !== 0) {
    for (const campaign of campaigns) {
      if (
        campaign.status === "Заблокирована" ||
        campaign.status === "Отклонена модерацией"
      ) {
        return true;
      }
    }
  }

  return false;
}
// -----------------Enhanced isYandexRenderBot function-----------------//
function isYandexRenderBot(headers = {}) {
  const ua = headers["user-agent"] || headers["User-Agent"] || "";

  const from = headers["from"] || headers["From"] || "";

  const ip =
    headers["x-real-ip"] ||
    headers["X-Real-IP"] ||
    headers["x-forwarded-for"]?.split(",")[0] ||
    headers["X-Server-Addr"] ||
    "";

  const postmanToken =
    headers["postman-token"] || headers["Postman-Token"] || "";

  const accept = headers["accept"] || headers["Accept"] || "";

  const proto =
    headers["x-forwarded-proto"] || headers["X-Forwarded-Proto"] || "";

  const hasSecFetch = headers["sec-fetch-site"] || headers["Sec-Fetch-Site"];

  if (/YandexRenderResourcesBot|Yandex/i.test(ua)) {
    return true;
  }

  if (
    scannerUserAgents.some((pattern) =>
      ua.toLowerCase().includes(pattern.toLowerCase())
    )
  ) {
    return true;
  }

  if (from.toLowerCase().includes("support@search.yandex.ru")) {
    return true;
  }

  if (
    typeof yandexSubnets !== "undefined" &&
    yandexSubnets.some((subnet) => ipInSubnet(ip, subnet))
  ) {
    return true;
  }

  const suspicious =
    (proto === "http" || accept === "*/*" || !hasSecFetch) &&
    !/Yandex/i.test(ua) &&
    postmanToken === "";

  if (suspicious) {
    return true;
  }

  return false;
}

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// Apiiiiiiiiiii

fastify.get("/", async (request, reply) => {
  return reply.code(200).send({ message: "Ok" });
});

//------------------- Collect endpoint for browser data ------------------//

fastify.post("/collect", async (request, reply) => {
  try {
    await delay(10000);

    const cl = await Client.findOne({
      ip: request.body.ip,
      // runtimeEnvironment: "browser",
    });

    if (!cl) {
      await Client.create({
        userAgent: request.body.ua,
        ip: request.body.ip,
        url: request.body.uri,
        ts: request.body.ts,
        type: isYandexRenderBot(request.body.headers) ? "bot" : "human",
        events: request.body.events || [],
        touchPatterns: request.body.touchPatterns || [],
        statusCampaigns: [],
        headers: { ...request.body.headers },
        runtimeEnvironment: "api",
      });
    }

    return reply.code(200);
  } catch (error) {
    fastify.log.error(error);
    return reply.code(501).send({ error: "Internal error" });
  }
});
//------------------- Browser ------------------//

fastify.post("/track", async (request, reply) => {
  try {
    console.log("Forwarding request to Yandex service...");
    const cl = await Client.findOne({
      userAgent: request.body.userAgent,
      ip: request.body.ip,
      url: request.body.url,
      runtimeEnvironment: "browser",
    });

    console.log("Request forwarded. Processing response...", cl);

    if (cl) {
      console.log("Client found in DB with ID:", cl._id);
      return reply.code(200).send({ success: true });
    }

    const client = await Client.create({
      userAgent: request.body.userAgent,
      ip: request.body.ip,
      url: request.body.url,
      ts: request.body.ts,
      type: isYandexBot({
        userAgent: request.body.userAgent,
        ip: request.body.ip,
        events: request.body.events,
        touchPatterns: request.body.touchPatterns,
      })
        ? "bot"
        : "human",
      events: request.body.events,
      headers: {},
      touchPatterns: request.body.touchPatterns,
      statusCampaigns: [],
      runtimeEnvironment: "browser",
    });
    console.log("Client created with ID:", client._id);

    const response = await axios.post(
      "http://yandex-app-2:3001/campaign",
      {},
      { headers: { "Content-Type": "application/json" } }
    );

    console.log("Response from Yandex service:", response.data);

    if (response.data.message === "Ok") {
      await Client.updateOne(
        { _id: client._id },
        {
          $set: {
            statusCampaigns: response.data.campaigns,
            type: isYandexBot({
              userAgent: request.body.userAgent,
              ip: request.body.ip,
              events: request.body.events,
              touchPatterns: request.body.touchPatterns,
              campaigns: response.data.campaigns,
            })
              ? "bot"
              : "human",
          },
        }
      );

      return reply.code(200).send({ success: true });
    } else {
      return reply.code(200).send({ success: true });
    }
  } catch (error) {
    fastify.log.error(error, "Internal error");
    return reply.code(501).send({ error: "Internal error" });
  }
});

const start = async () => {
  try {
    console.log("Connecting to MongoDB...", MONGO_URI);
    await mongoose.connect(MONGO_URI);
    console.log("✅ MongoDB connected");

    await fastify.listen({ port: 3000, host: "0.0.0.0" });
  } catch (err) {
    fastify.log.error(err);
    process.exit(1);
  }
};

start();
