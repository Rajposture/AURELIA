import mongoose from "mongoose";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const subscriberSchema = new mongoose.Schema(
  {
    email: {
      type: String,
      required: [true, "Email address is required."],
      unique: true,
      trim: true,
      lowercase: true,
      match: [EMAIL_RE, "Please provide a valid email address."]
    },
    source: {
      type: String,
      trim: true,
      default: "footer"
    }
  },
  { timestamps: true }
);

export const Subscriber = mongoose.models.Subscriber || mongoose.model("Subscriber", subscriberSchema);
