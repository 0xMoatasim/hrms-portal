import mongoose from "mongoose";
import { SCHEMA_OPTIONS } from "@/lib/modelHelpers";

const ShiftScheduleSchema = new mongoose.Schema(
  {
    day: { type: String, required: true },
    shiftName: { type: String, required: true },
    startTime: { type: String, required: true },
    endTime: { type: String, required: true },
    mode: { type: String, enum: ["On-site", "Hybrid", "Remote"], default: "On-site" },
    location: { type: String, default: "HQ Tech Park" },
  },
  SCHEMA_OPTIONS
);

export default mongoose.models.ShiftSchedule ||
  mongoose.model("ShiftSchedule", ShiftScheduleSchema);
