import mongoose from "mongoose";
import { SCHEMA_OPTIONS } from "@/lib/modelHelpers";

const LeaveRequestSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    employeeName: { type: String, required: true },
    employeeEmail: { type: String, required: true },
    leaveType: {
      type: String,
      enum: ["Annual Leave", "Sick Leave", "Casual Leave", "Comp-Off", "WFH"],
      required: true,
    },
    startDate: { type: String, required: true },
    endDate: { type: String, required: true },
    days: { type: Number, required: true, min: 1 },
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
