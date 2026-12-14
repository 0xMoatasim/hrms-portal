import mongoose from "mongoose";
import { SCHEMA_OPTIONS } from "@/lib/modelHelpers";

const LineItemSchema = new mongoose.Schema(
  {
    label: { type: String, required: true },
    amount: { type: Number, required: true },
  },
  { _id: false }
);

const PayslipSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    employeeName: { type: String, required: true },
    employeeEmail: { type: String, required: true },
    month: { type: String, required: true },
    grossPay: { type: Number, required: true },
    deductions: { type: Number, required: true },
    taxWithheld: { type: Number, required: true },
    netPay: { type: Number, required: true },
    status: { type: String, enum: ["Paid", "Pending"], default: "Paid" },
    earnings: { type: [LineItemSchema], default: [] },
    deductionItems: { type: [LineItemSchema], default: [] },
  },
  SCHEMA_OPTIONS
);

export default mongoose.models.Payslip || mongoose.model("Payslip", PayslipSchema);
