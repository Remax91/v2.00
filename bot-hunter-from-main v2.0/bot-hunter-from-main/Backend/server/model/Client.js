import mongoose from "mongoose";

const { Schema, model } = mongoose;

const eventsSchema = new Schema(
  {
    type: { type: String },
    x: { type: Number, default: 0 },
    y: { type: Number, default: 0 },
    time: { type: Number, default: 0 },
  },
  { _id: false }
);
const touchPatternsShema = new Schema(
  {
    fingers: { type: Number },
    pressure: { type: Number, default: 0 },

    coordinates: {
      x: { type: Number, default: 0 },
      y: { type: Number, default: 0 },
    },
  },
  { _id: false }
);

const clientSchema = new Schema(
  {
    userAgent: { type: String, default: "" },
    ip: { type: String, default: "" },
    events: { type: [eventsSchema], default: [] },
    url: { type: String, default: "" },
    type: {
      type: String,
      enum: ["bot", "human", "unknown"],
      default: "unknown",
    },
    ts: { type: Number, default: 0 },
    touchPatterns: { type: [touchPatternsShema], default: [] },
    statusCampaigns: { type: Array, default: [] },
    headers: { type: Object, default: {} },
    runtimeEnvironment: {
      type: String,
      enum: ["browser", "api"],
      default: "browser",
    },
  },
  {
    timestamps: true,
  }
);

export const Client = model("Client", clientSchema);
