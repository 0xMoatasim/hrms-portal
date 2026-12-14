import mongoose from "mongoose";
import { SCHEMA_OPTIONS } from "@/lib/modelHelpers";

const ExpenseClaimSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    employeeName: { type: String, required: true },
    title: { type: String, required: true },
    category: {
      type: String,
      enum: ["Meals", "Travel", "Lodging", "Internet & WFH", "Client Hosting"],
      required: true,
    },
    amount: { type: Number, required: true, min: 1 },
    expenseDate: { type: String, required: true },
    merchant: { type: String, required: true },
    receiptName: { type: String, default: null },
    receiptDataUrl: { type: String, default: null },
    policyCheck: {
      passed: { type: Boolean, default: true },
      warnings: { type: [String], default: [] },
      limitUsd: { type: Number, default: 250 },
    },
    status: {
      type: String,
      enum: ["Pending", "Approved", "Rejected"],
      default: "Pending",
    },
  },
  SCHEMA_OPTIONS
);

export default mongoose.models.ExpenseClaim ||
  mongoose.model("ExpenseClaim", ExpenseClaimSchema);
