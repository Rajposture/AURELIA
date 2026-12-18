import crypto from "node:crypto";
import express from "express";
import { Enquiry } from "../models/Enquiry.js";
import { getDbState } from "../config/db.js";

const router = express.Router();
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const VALID_SERVICES = new Set([
  "Private viewing",
  "Property advisory",
  "Owner services",
  "Architectural curation",
  "General enquiry"
]);
const VALID_STATUSES = new Set(["new", "contacted", "scheduled", "archived"]);

// Bounded in-memory fallback when MongoDB isn't connected in local dev
const memoryEnquiries = [];

function requireAdminKey(req, res) {
  const expectedKey = process.env.ADMIN_API_KEY;
  const providedKey = req.header("x-api-key");
  if (!expectedKey || providedKey !== expectedKey) {
    res.status(401).json({ error: "Unauthorized. Provide a valid x-api-key header." });
    return false;
  }
  return true;
}

function toPublicTrackingDto(doc) {
  const firstName = String(doc.name || "Client").trim().split(/\s+/)[0] || "Client";
  return {
    referenceCode: doc.referenceCode,
    clientFirstName: firstName,
    interest: doc.interest || "General enquiry",
    serviceType: doc.serviceType || "Private viewing",
    preferredDate: doc.preferredDate || "",
    status: doc.status || "new",
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt || doc.createdAt
  };
}

function makeRef() {
  const token = crypto.randomBytes(3).toString("hex").toUpperCase();
  return `AUR-${new Date().getFullYear()}-${token}`;
}

/* POST /api/enquiries */
router.post("/", async (req, res, next) => {
  try {
    const body = req.body || {};
    const name = String(body.name || "").trim();
    const email = String(body.email || "").trim().toLowerCase();
    const phone = String(body.phone || "").trim().slice(0, 40);
    const interest = String(body.interest || "General enquiry").trim().slice(0, 120);
    const rawService = String(body.serviceType || "Private viewing").trim();
    const serviceType = VALID_SERVICES.has(rawService) ? rawService : "General enquiry";
    const preferredDate = String(body.preferredDate || "").trim().slice(0, 40);
    const message = String(body.message || "").trim().slice(0, 2000);
    const sourcePage = String(body.sourcePage || "contact").trim().slice(0, 80);

    const fieldErrors = {};
    if (name.length < 2) fieldErrors.name = "Please enter your full name (at least 2 characters).";
    if (!EMAIL_RE.test(email)) fieldErrors.email = "Please enter a valid email address.";
    if (message.length > 2000) fieldErrors.message = "Message must be 2,000 characters or fewer.";

    if (Object.keys(fieldErrors).length > 0) {
      return res.status(400).json({
        error: "Please correct the highlighted fields.",
        fieldErrors
      });
    }

    const referenceCode = makeRef();

    if (!getDbState().connected) {
      if (process.env.NODE_ENV === "production") {
        return res.status(503).json({
          error: "Database is temporarily unavailable. Please try again shortly."
        });
      }
      const record = {
        referenceCode,
        name,
        email,
        phone,
        interest,
        serviceType,
        preferredDate,
        message,
        sourcePage,
        status: "new",
        createdAt: new Date().toISOString()
      };
      memoryEnquiries.unshift(record);
      if (memoryEnquiries.length > 100) memoryEnquiries.pop();
      return res.status(201).json({
        message: "Your private enquiry has been received. Our advisory team will respond within 24 hours.",
        referenceCode,
        storage: "memory-dev",
        data: record
      });
    }

    const created = await Enquiry.create({
      referenceCode,
      name,
      email,
      phone,
      interest,
      serviceType,
      preferredDate,
      message,
      sourcePage
    });

    return res.status(201).json({
      message: "Your private enquiry has been received. Our advisory team will respond within 24 hours.",
      referenceCode: created.referenceCode,
      storage: "mongodb",
      data: {
        id: created._id,
        referenceCode: created.referenceCode,
        name: created.name,
        interest: created.interest,
        serviceType: created.serviceType,
        createdAt: created.createdAt
      }
    });
  } catch (err) {
    return next(err);
  }
});

/* GET /api/enquiries/track/:referenceCode — public non-PII booking status tracker */
router.get("/track/:referenceCode", async (req, res, next) => {
  try {
    const rawCode = String(req.params.referenceCode || "").trim().toUpperCase();
    if (!/^AUR-\d{4}-[A-Z0-9]{4,12}$/.test(rawCode)) {
      return res.status(400).json({
        error: "Please enter a valid booking reference code (e.g. AUR-2026-8F3A1C)."
      });
    }

    if (!getDbState().connected) {
      const found = memoryEnquiries.find((item) => item.referenceCode.toUpperCase() === rawCode);
      if (!found) {
        return res.status(404).json({ error: "No private enquiry found with that reference code." });
      }
      return res.json({ storage: "memory-dev", data: toPublicTrackingDto(found) });
    }

    const found = await Enquiry.findOne({ referenceCode: rawCode }).lean();
    if (!found) {
      return res.status(404).json({ error: "No private enquiry found with that reference code." });
    }
    return res.json({ storage: "mongodb", data: toPublicTrackingDto(found) });
  } catch (err) {
    return next(err);
  }
});

/* GET /api/enquiries — protected by ADMIN_API_KEY */
router.get("/", async (req, res, next) => {
  try {
    if (!requireAdminKey(req, res)) return;

    if (!getDbState().connected) {
      return res.json({ storage: "memory-dev", count: memoryEnquiries.length, data: memoryEnquiries });
    }

    const items = await Enquiry.find().sort({ createdAt: -1 }).limit(200).lean();
    return res.json({ storage: "mongodb", count: items.length, data: items });
  } catch (err) {
    return next(err);
  }
});

/* PATCH /api/enquiries/:referenceCode/status — protected by ADMIN_API_KEY */
router.patch("/:referenceCode/status", async (req, res, next) => {
  try {
    if (!requireAdminKey(req, res)) return;

    const rawCode = String(req.params.referenceCode || "").trim().toUpperCase();
    const status = String(req.body?.status || "").trim().toLowerCase();

    if (!VALID_STATUSES.has(status)) {
      return res.status(400).json({
        error: "Status must be one of: new, contacted, scheduled, archived."
      });
    }

    if (!getDbState().connected) {
      const item = memoryEnquiries.find((e) => e.referenceCode.toUpperCase() === rawCode);
      if (!item) return res.status(404).json({ error: "Enquiry not found." });
      item.status = status;
      item.updatedAt = new Date().toISOString();
      return res.json({ storage: "memory-dev", data: item });
    }

    const updated = await Enquiry.findOneAndUpdate(
      { referenceCode: rawCode },
      { $set: { status } },
      { new: true }
    ).lean();

    if (!updated) {
      return res.status(404).json({ error: "Enquiry not found." });
    }

    return res.json({ storage: "mongodb", data: updated });
  } catch (err) {
    return next(err);
  }
});

/* DELETE /api/enquiries/:referenceCode — protected by ADMIN_API_KEY */
router.delete("/:referenceCode", async (req, res, next) => {
  try {
    if (!requireAdminKey(req, res)) return;

    const rawCode = String(req.params.referenceCode || "").trim().toUpperCase();

    if (!getDbState().connected) {
      const idx = memoryEnquiries.findIndex((e) => e.referenceCode.toUpperCase() === rawCode);
      if (idx === -1) return res.status(404).json({ error: "Enquiry not found." });
      const [removed] = memoryEnquiries.splice(idx, 1);
      return res.json({ storage: "memory-dev", deleted: true, referenceCode: removed.referenceCode });
    }

    const deleted = await Enquiry.findOneAndDelete({ referenceCode: rawCode }).lean();
    if (!deleted) {
      return res.status(404).json({ error: "Enquiry not found." });
    }

    return res.json({ storage: "mongodb", deleted: true, referenceCode: deleted.referenceCode });
  } catch (err) {
    return next(err);
  }
});

export default router;
