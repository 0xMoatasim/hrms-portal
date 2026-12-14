import mongoose from "mongoose";
import { SCHEMA_OPTIONS } from "@/lib/modelHelpers";

const EnpsResponseSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    score: { type: Number, required: true, min: 0, max: 10 },
    comment: { type: String, default: "Pulse submitted" },
  },
  SCHEMA_OPTIONS
);

export default mongoose.models.EnpsResponse ||
  mongoose.model("EnpsResponse", EnpsResponseSchema);
