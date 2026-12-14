import mongoose from "mongoose";
import { SCHEMA_OPTIONS } from "@/lib/modelHelpers";

const FeedbackSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    fromName: { type: String, required: true },
    toName: { type: String, required: true },
    kind: {
      type: String,
      enum: ["Praise", "Coaching", "Check-in"],
      default: "Praise",
    },
    message: { type: String, required: true },
  },
  SCHEMA_OPTIONS
);

export default mongoose.models.Feedback || mongoose.model("Feedback", FeedbackSchema);
