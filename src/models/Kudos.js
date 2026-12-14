import mongoose from "mongoose";
import { SCHEMA_OPTIONS } from "@/lib/modelHelpers";

const KudosSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    fromName: { type: String, required: true },
    toName: { type: String, required: true },
    badge: { type: String, required: true },
    points: { type: Number, default: 100 },
    message: { type: String, required: true },
  },
  SCHEMA_OPTIONS
);

export default mongoose.models.Kudos || mongoose.model("Kudos", KudosSchema);
