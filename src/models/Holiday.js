import mongoose from "mongoose";
import { SCHEMA_OPTIONS } from "@/lib/modelHelpers";

const HolidaySchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    date: { type: String, required: true },
    type: { type: String, enum: ["Public", "Optional"], default: "Public" },
    region: { type: String, default: "ALL" },
    applicableLocations: { type: [String], default: ["ALL"] },
    excludedLocations: { type: [String], default: [] },
  },
  SCHEMA_OPTIONS
);

export default mongoose.models.Holiday || mongoose.model("Holiday", HolidaySchema);
