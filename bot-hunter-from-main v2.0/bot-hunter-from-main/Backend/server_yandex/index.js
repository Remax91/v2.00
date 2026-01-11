import Fastify from "fastify";
import "dotenv/config";
import { loginAndGetCampaigns } from "./yandexDirectChecker.js";

const PORT = process.env.PORT || 3001;

const fastify = Fastify({ logger: true });

fastify.post("/campaign", async (request, reply) => {
  console.log("Received request for campaigns");
  try {
    let y = await loginAndGetCampaigns({
      login: process.env.YANDEX_CLIENT_LOGIN,
      password: process.env.YANDEX_CLIENT_PASSWORD,
      question: process.env.YANDEX_CLIENT_QUESTION,
      headless: true,
      slowMo: 100,
    });
    return reply.code(200).send({
      message: "Ok",
      campaigns: y,
    });
  } catch (e) {
    fastify.log.error(e.response?.data ?? e.message);
    console.error("Internal API error:", e.response?.data || e.message);
    reply.code(502).send({ error: "Upstream service failed" });
  }
});

const start = async () => {
  try {
    await fastify.listen({ port: PORT, host: "0.0.0.0" });
    console.log(`Yandex Direct service listening on port ${PORT}`);
  } catch (err) {
    fastify.log.error(err);
    process.exit(1);
  }
};

start();
