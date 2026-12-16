import express from "express";
import { Residence } from "../models/Residence.js";
import { getDbState } from "../config/db.js";
import { SEED_RESIDENCES } from "../data/seedResidences.js";

const router = express.Router();

const SORT_MAP = {
  featured: { featured: -1, number: 1 },
  "price-asc": { priceNumeric: 1 },
  "price-desc": { priceNumeric: -1 },
  "sqft-desc": { sqft: -1 },
  newest: { yearBuilt: -1, number: 1 }
};

function filterFallback({ collection, search, featured, sort }) {
  let list = [...SEED_RESIDENCES];
  if (collection && collection !== "All") {
    list = list.filter((r) => r.collectionName.toLowerCase() === collection.toLowerCase());
  }
  if (featured === "true") {
    list = list.filter((r) => r.featured);
  }
  if (search) {
    const q = search.toLowerCase();
    list = list.filter(
      (r) =>
        r.name.toLowerCase().includes(q) ||
        r.location.toLowerCase().includes(q) ||
        r.region.toLowerCase().includes(q) ||
        r.tagline.toLowerCase().includes(q)
    );
  }
  if (sort === "price-asc") list.sort((a, b) => a.priceNumeric - b.priceNumeric);
  else if (sort === "price-desc") list.sort((a, b) => b.priceNumeric - a.priceNumeric);
  else if (sort === "sqft-desc") list.sort((a, b) => b.sqft - a.sqft);
  else if (sort === "newest") list.sort((a, b) => b.yearBuilt - a.yearBuilt);
  else list.sort((a, b) => Number(b.featured) - Number(a.featured) || a.number.localeCompare(b.number));
  return list;
}

/* GET /api/residences */
router.get("/", async (req, res, next) => {
  try {
    const { collection = "All", search = "", featured, sort = "featured" } = req.query;
    const trimmedSearch = String(search).trim().slice(0, 80);
    const trimmedCollection = String(collection).trim();

    if (!getDbState().connected) {
      const items = filterFallback({
        collection: trimmedCollection,
        search: trimmedSearch,
        featured,
        sort
      });
      return res.json({ source: "catalog-fallback", count: items.length, data: items });
    }

    const query = {};
    if (trimmedCollection && trimmedCollection !== "All") {
      query.collectionName = new RegExp(`^${trimmedCollection.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "i");
    }
    if (featured === "true") {
      query.featured = true;
    }
    if (trimmedSearch) {
      const safe = trimmedSearch.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const rx = new RegExp(safe, "i");
      query.$or = [{ name: rx }, { location: rx }, { region: rx }, { tagline: rx }];
    }

    const sortSpec = SORT_MAP[sort] || SORT_MAP.featured;
    const items = await Residence.find(query).sort(sortSpec).lean();
    return res.json({ source: "mongodb", count: items.length, data: items });
  } catch (err) {
    return next(err);
  }
});

/* GET /api/residences/:slug */
router.get("/:slug", async (req, res, next) => {
  try {
    const slug = String(req.params.slug || "").trim().toLowerCase();
    if (!slug) return res.status(400).json({ error: "Residence slug is required." });

    if (!getDbState().connected) {
      const item = SEED_RESIDENCES.find((r) => r.slug === slug);
      if (!item) return res.status(404).json({ error: "Residence not found." });
      return res.json({ source: "catalog-fallback", data: item });
    }

    const item = await Residence.findOne({ slug }).lean();
    if (!item) return res.status(404).json({ error: "Residence not found." });
    return res.json({ source: "mongodb", data: item });
  } catch (err) {
    return next(err);
  }
});

export default router;
