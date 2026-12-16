import mongoose from "mongoose";
import { SCHEMA_OPTIONS } from "@/lib/modelHelpers";

const LeaveRequestSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    employeeName: { type: String, required: true },
    employeeEmail: { type: String, required: true },
    leaveType: { type: String, required: true },
    leaveTypeCode: { type: String, uppercase: true, trim: true, default: "CL" },
    startDate: { type: String, required: true },
    endDate: { type: String, required: true },
    startSession: {
      type: String,
      enum: ["Full Day", "Morning", "Afternoon"],
      default: "Full Day",
    },
    endSession: {
      type: String,
      enum: ["Full Day", "Morning", "Afternoon"],
      default: "Full Day",
    },
    days: { type: Number, required: true, min: 0.5 },
    reason: { type: String, required: true },
    approver: { type: String, default: "HR & Engineering Admin" },
    status: {
      type: String,
      enum: ["Pending", "Approved", "Rejected", "Cancelled"],
      default: "Pending",
    },
  },
  SCHEMA_OPTIONS
);

export default mongoose.models.LeaveRequest ||
  mongoose.model("LeaveRequest", LeaveRequestSchema);
