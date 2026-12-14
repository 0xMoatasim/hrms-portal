import mongoose from "mongoose";
import { SCHEMA_OPTIONS } from "@/lib/modelHelpers";

const RegularizationRequestSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    employeeName: { type: String, required: true },
    employeeEmail: { type: String, required: true },
    date: { type: String, required: true },
    requestedIn: { type: String, required: true },
    requestedOut: { type: String, required: true },
    reason: { type: String, required: true },
    status: {
      type: String,
      enum: ["Pending", "Approved", "Rejected"],
      default: "Pending",
    },
  },
  SCHEMA_OPTIONS
);

export default mongoose.models.RegularizationRequest ||
  mongoose.model("RegularizationRequest", RegularizationRequestSchema);
