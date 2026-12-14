import mongoose from "mongoose";
import { SCHEMA_OPTIONS } from "@/lib/modelHelpers";

const KpiGoalSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    assignedToName: { type: String, default: "All Employees" },
    title: { type: String, required: true },
    category: {
      type: String,
      enum: ["Delivery", "Quality", "Collaboration", "Growth"],
      default: "Delivery",
    },
    metricTarget: { type: String, required: true },
    weightPercent: { type: Number, default: 25 },
    progressPercent: { type: Number, default: 0, min: 0, max: 100 },
    dueDate: { type: String, required: true },
    status: {
      type: String,
      enum: ["On Track", "At Risk", "Completed"],
      default: "On Track",
    },
  },
  SCHEMA_OPTIONS
);

export default mongoose.models.KpiGoal || mongoose.model("KpiGoal", KpiGoalSchema);
