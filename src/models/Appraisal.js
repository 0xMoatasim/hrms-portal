import mongoose from "mongoose";
import { SCHEMA_OPTIONS } from "@/lib/modelHelpers";

const AppraisalSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    cycle: { type: String, enum: ["Mid-Year", "Annual"], required: true },
    reviewerName: { type: String, required: true },
    reviewerType: { type: String, enum: ["Self", "Peer", "Manager"], required: true },
    rating: { type: Number, required: true, min: 1, max: 5 },
    summary: { type: String, required: true },
    status: { type: String, enum: ["Pending", "Submitted"], default: "Submitted" },
  },
  SCHEMA_OPTIONS
);

export default mongoose.models.Appraisal ||
  mongoose.model("Appraisal", AppraisalSchema);
