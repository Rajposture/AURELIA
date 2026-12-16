import mongoose from "mongoose";

const residenceSchema = new mongoose.Schema(
  {
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    number: { type: String, required: true, trim: true },
    name: { type: String, required: true, trim: true },
    collectionName: {
      type: String,
      required: true,
      enum: ["Coastal", "Signature", "Horizon", "Evening"],
      index: true
    },
    collectionLabel: { type: String, required: true, trim: true },
    location: { type: String, required: true, trim: true },
    region: { type: String, required: true, trim: true },
    tagline: { type: String, required: true, trim: true },
    description: { type: String, required: true, trim: true },
    architecturalNote: { type: String, required: true, trim: true },
    price: { type: String, required: true, trim: true },
    priceNumeric: { type: Number, required: true, min: 0 },
    beds: { type: Number, required: true, min: 1 },
    baths: { type: Number, required: true, min: 1 },
    sqft: { type: Number, required: true, min: 500 },
    lotAcres: { type: String, default: "1.2 acres" },
    yearBuilt: { type: Number, default: 2025 },
    tag: { type: String, required: true, trim: true },
    art: { type: String, default: "coast" },
    frame: { type: Number, required: true, min: 1, max: 300 },
    galleryFrames: { type: [Number], default: [] },
    amenities: { type: [String], default: [] },
    highlights: {
      type: [{ label: String, value: String }],
      default: []
    },
    featured: { type: Boolean, default: false, index: true },
    status: {
      type: String,
      enum: ["Available", "Private Release", "Reserved"],
      default: "Available"
    }
  },
  { timestamps: true }
);

export const Residence = mongoose.models.Residence || mongoose.model("Residence", residenceSchema);
