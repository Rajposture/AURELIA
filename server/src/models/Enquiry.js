import mongoose from "mongoose";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const enquirySchema = new mongoose.Schema(
  {
    referenceCode: { type: String, required: true, unique: true, index: true },
    name: {
      type: String,
      required: [true, "Full name is required."],
      trim: true,
      minlength: [2, "Name must be at least 2 characters."],
      maxlength: [120, "Name cannot exceed 120 characters."]
    },
    email: {
      type: String,
      required: [true, "Email address is required."],
      trim: true,
      lowercase: true,
      match: [EMAIL_RE, "Please enter a valid email address."]
    },
    phone: {
      type: String,
      trim: true,
      maxlength: [40, "Phone number is too long."],
      default: ""
    },
    interest: {
      type: String,
      trim: true,
      maxlength: [120, "Residence selection is too long."],
      default: "General enquiry"
    },
    serviceType: {
      type: String,
      trim: true,
      enum: ["Private viewing", "Property advisory", "Owner services", "Architectural curation", "General enquiry"],
      default: "Private viewing"
    },
    preferredDate: {
      type: String,
      trim: true,
      maxlength: [40, "Preferred date is too long."],
      default: ""
    },
    message: {
      type: String,
      trim: true,
      maxlength: [2000, "Message cannot exceed 2,000 characters."],
      default: ""
    },
    sourcePage: {
      type: String,
      trim: true,
      maxlength: [80, "Source page is too long."],
      default: "contact"
    },
    status: {
      type: String,
      enum: ["new", "contacted", "scheduled", "archived"],
      default: "new"
    }
  },
  { timestamps: true }
);

export const Enquiry = mongoose.models.Enquiry || mongoose.model("Enquiry", enquirySchema);
