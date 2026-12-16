import express from "express";
import { Subscriber } from "../models/Subscriber.js";
import { getDbState } from "../config/db.js";

const router = express.Router();
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const memorySubscribers = new Set();

/* POST /api/subscribers */
router.post("/", async (req, res, next) => {
  try {
    const email = String(req.body?.email || "").trim().toLowerCase();
    const source = String(req.body?.source || "footer").trim().slice(0, 60);

    if (!EMAIL_RE.test(email)) {
      return res.status(400).json({ error: "Please enter a valid email address." });
    }

    if (!getDbState().connected) {
      if (process.env.NODE_ENV === "production") {
        return res.status(503).json({
          error: "Subscription service is temporarily unavailable."
        });
      }
      const already = memorySubscribers.has(email);
      memorySubscribers.add(email);
      return res.status(already ? 200 : 201).json({
        alreadySubscribed: already,
        message: already
          ? "You are already on our private release list."
          : "Welcome to Aurelia Estates. You are subscribed to private releases."
      });
    }

    const existing = await Subscriber.findOne({ email }).lean();
    if (existing) {
      return res.status(200).json({
        alreadySubscribed: true,
        message: "You are already on our private release list."
      });
    }

    await Subscriber.create({ email, source });
    return res.status(201).json({
      alreadySubscribed: false,
      message: "Welcome to Aurelia Estates. You are subscribed to private releases."
    });
  } catch (err) {
    if (err?.code === 11000) {
      return res.status(200).json({
        alreadySubscribed: true,
        message: "You are already on our private release list."
      });
    }
    return next(err);
  }
});

export default router;
