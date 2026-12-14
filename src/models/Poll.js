import mongoose from "mongoose";
import { SCHEMA_OPTIONS } from "@/lib/modelHelpers";

const PollOptionSchema = new mongoose.Schema(
  {
    label: { type: String, required: true },
    votes: { type: Number, default: 0 },
  },
  { _id: true }
);

const PollSchema = new mongoose.Schema(
  {
    question: { type: String, required: true },
    closesOn: { type: String, required: true },
    closed: { type: Boolean, default: false },
    options: { type: [PollOptionSchema], default: [] },
    voters: { type: [String], default: [] },
  },
  SCHEMA_OPTIONS
);

export default mongoose.models.Poll || mongoose.model("Poll", PollSchema);
