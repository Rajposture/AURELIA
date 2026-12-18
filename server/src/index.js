import dotenv from "dotenv";
dotenv.config({ path: new URL("../.env", import.meta.url) });
dotenv.config();

import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import rateLimit from "express-rate-limit";
import mongoose from "mongoose";

import { connectDatabase, getDbState } from "./config/db.js";
import { Residence } from "./models/Residence.js";
import { SEED_RESIDENCES } from "./data/seedResidences.js";
import residencesRouter from "./routes/residences.js";
import enquiriesRouter from "./routes/enquiries.js";
import subscribersRouter from "./routes/subscribers.js";
import { errorHandler, notFoundHandler } from "./middleware/errorHandler.js";

const PORT = Number(process.env.PORT || 5000);
const NODE_ENV = process.env.NODE_ENV || "development";

const allowedOrigins = (process.env.CORS_ORIGIN || "http://localhost:5173,http://127.0.0.1:5173")
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean);

const app = express();
app.set("trust proxy", 1);

app.use(
  helmet({
    crossOriginResourcePolicy: { policy: "cross-origin" }
  })
);

app.use(
  cors({
    origin(origin, cb) {
      // Allow server-to-server / health checks without an Origin header
      if (!origin) return cb(null, true);
      if (allowedOrigins.includes("*") || allowedOrigins.includes(origin)) return cb(null, true);
      if (NODE_ENV !== "production" && /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)) {
        return cb(null, true);
      }
      // Allow Vercel preview deployments if a *.vercel.app wildcard is configured
      if (allowedOrigins.some((rule) => rule.startsWith("*.") && origin.endsWith(rule.slice(1)))) {
        return cb(null, true);
      }
      const err = new Error("Origin not allowed by CORS");
      err.status = 403;
      return cb(err);
    },
    methods: ["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "x-api-key"]
  })
);

app.use(morgan(NODE_ENV === "production" ? "combined" : "dev"));
app.use(express.json({ limit: "32kb" }));

const writeLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 25,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  skip: (req) => req.method !== "POST",
  message: { error: "Too many submissions from this IP. Please try again in 15 minutes." }
});

/* Root & Health check (used by Render zero-downtime health checks) */
app.get("/", (_req, res) => {
  res.json({
    service: "Aurelia Estates REST API",
    version: "1.1.0",
    endpoints: [
      "/api/health",
      "/api/residences",
      "/api/residences/:slug",
      "/api/enquiries",
      "/api/enquiries/track/:referenceCode",
      "/api/subscribers"
    ]
  });
});

app.get("/api/health", (_req, res) => {
  const db = getDbState();
  res.json({
    status: "ok",
    environment: NODE_ENV,
    uptimeSeconds: Math.round(process.uptime()),
    database: db
  });
});

app.use("/api/residences", residencesRouter);
app.use("/api/enquiries", writeLimiter, enquiriesRouter);
app.use("/api/subscribers", writeLimiter, subscribersRouter);

app.use(notFoundHandler);
app.use(errorHandler);

async function ensureSeeded() {
  if (!getDbState().connected) return;
  const count = await Residence.countDocuments();
  if (count === 0) {
    await Residence.insertMany(SEED_RESIDENCES);
    console.log(`[seed] Seeded ${SEED_RESIDENCES.length} Aurelia residences into MongoDB.`);
  }
}

async function bootstrap() {
  await connectDatabase(process.env.MONGODB_URI);
  await ensureSeeded();

  const server = app.listen(PORT, () => {
    console.log(`[api] Aurelia Estates API listening on port ${PORT} (${NODE_ENV})`);
  });

  const shutdown = async (signal) => {
    console.log(`[api] ${signal} received, closing server...`);
    server.close(async () => {
      if (mongoose.connection.readyState === 1) await mongoose.disconnect();
      process.exit(0);
    });
  };
  process.on("SIGINT", () => shutdown("SIGINT"));
  process.on("SIGTERM", () => shutdown("SIGTERM"));
}

bootstrap().catch((err) => {
  console.error("[api] Failed to start:", err);
  process.exit(1);
});
