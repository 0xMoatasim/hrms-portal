import mongoose from "mongoose";
import { SCHEMA_OPTIONS } from "@/lib/modelHelpers";

const TaxLineSchema = new mongoose.Schema(
  {
    section: { type: String, required: true },
    description: { type: String, required: true },
    declaredAmount: { type: Number, required: true },
    eligibleCap: { type: Number, required: true },
    approvedAmount: { type: Number, required: true },
  },
  { _id: true }
);

const TaxDeclarationSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    fiscalYear: { type: String, required: true },
    regime: { type: String, enum: ["New Regime", "Old Regime"], default: "New Regime" },
    annualGross: { type: Number, required: true },
    standardDeduction: { type: Number, default: 75000 },
    totalExemptions: { type: Number, default: 125000 },
    taxableIncome: { type: Number, required: true },
    estimatedAnnualTax: { type: Number, required: true },
    taxPaidYtd: { type: Number, default: 64000 },
    remainingTax: { type: Number, default: 32000 },
    lines: { type: [TaxLineSchema], default: [] },
  },
  SCHEMA_OPTIONS
);

export default mongoose.models.TaxDeclaration ||
  mongoose.model("TaxDeclaration", TaxDeclarationSchema);
