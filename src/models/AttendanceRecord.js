import mongoose from "mongoose";
import { SCHEMA_OPTIONS } from "@/lib/modelHelpers";

const AttendanceRecordSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    employeeName: { type: String, required: true },
    employeeEmail: { type: String, required: true },
    date: { type: String, required: true },
    checkInTime: { type: String, required: true },
    checkOutTime: { type: String, default: null },
    latitude: { type: Number, required: true },
    longitude: { type: Number, required: true },
    distanceMeters: { type: Number, required: true },
    withinGeoFence: { type: Boolean, default: true },
    selfieDataUrl: { type: String, default: null },
    status: { type: String, enum: ["Present", "WFH"], default: "Present" },
    notes: { type: String, default: "" },
  },
  SCHEMA_OPTIONS
);

export default mongoose.models.AttendanceRecord ||
  mongoose.model("AttendanceRecord", AttendanceRecordSchema);
