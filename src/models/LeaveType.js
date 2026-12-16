import mongoose from "mongoose";
import { SCHEMA_OPTIONS } from "@/lib/modelHelpers";

const LeaveTypeSchema = new mongoose.Schema(
  {
    code: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
    },
    name: { type: String, required: true, trim: true },
    isPaid: { type: Boolean, default: true },
    unit: {
      type: String,
      enum: ["Full Day", "Half Day", "Hours"],
      default: "Full Day",
    },
    annualQuota: { type: Number, default: 12, min: 0 },
    accrualType: {
      type: String,
      enum: ["Upfront", "Monthly", "Quarterly"],
      default: "Upfront",
    },
    carryForwardMax: { type: Number, default: 0, min: 0 },
    maxBalanceCap: { type: Number, default: 30, min: 0 },
    negativeAllowed: { type: Boolean, default: false },
    sandwichRule: { type: Boolean, default: false },
    requiresAttachmentAfterDays: { type: Number, default: 0, min: 0 },
    active: { type: Boolean, default: true },
  },
  SCHEMA_OPTIONS
);

export default mongoose.models.LeaveType ||
  mongoose.model("LeaveType", LeaveTypeSchema);
