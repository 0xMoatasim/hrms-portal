import mongoose from "mongoose";
import { SCHEMA_OPTIONS } from "@/lib/modelHelpers";

const LeaveLedgerSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    leaveTypeCode: {
      type: String,
      required: true,
      uppercase: true,
      trim: true,
      index: true,
    },
    txnType: {
      type: String,
      enum: ["ACCRUAL", "LOCK", "UNLOCK", "DEBIT", "CF", "LAPSE", "ADJ"],
      required: true,
    },
    days: { type: Number, required: true },
    refRequestId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "LeaveRequest",
      default: null,
    },
    effectiveDate: { type: String, required: true },
    note: { type: String, default: "" },
  },
  SCHEMA_OPTIONS
);

export default mongoose.models.LeaveLedger ||
  mongoose.model("LeaveLedger", LeaveLedgerSchema);
