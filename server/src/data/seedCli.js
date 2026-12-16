import dotenv from "dotenv";
dotenv.config({ path: new URL("../../.env", import.meta.url) });
dotenv.config();
import mongoose from "mongoose";
import { connectDatabase } from "../config/db.js";
import { Residence } from "../models/Residence.js";
import { SEED_RESIDENCES } from "./seedResidences.js";

async function run() {
  const ok = await connectDatabase(process.env.MONGODB_URI);
  if (!ok) {
    console.error("[seed] Unable to connect to MongoDB.");
    process.exit(1);
  }
  for (const item of SEED_RESIDENCES) {
    await Residence.updateOne({ slug: item.slug }, { $set: item }, { upsert: true });
  }
  console.log(`[seed] Upserted ${SEED_RESIDENCES.length} residences.`);
  await mongoose.disconnect();
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
