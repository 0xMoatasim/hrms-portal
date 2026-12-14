import mongoose from "mongoose";
import { SCHEMA_OPTIONS } from "@/lib/modelHelpers";

const TravelRequestSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    employeeName: { type: String, required: true },
    purpose: { type: String, required: true },
    destination: { type: String, required: true },
    departureDate: { type: String, required: true },
    returnDate: { type: String, required: true },
    transportMode: {
      type: String,
      enum: ["Flight", "Train", "Cab / Rental", "Hotel Only"],
      default: "Flight",
    },
    estimatedCost: { type: Number, required: true, min: 0 },
    status: {
      type: String,
      enum: ["Pending", "Approved", "Rejected"],
      default: "Pending",
    },
  },
  SCHEMA_OPTIONS
);

export default mongoose.models.TravelRequest ||
  mongoose.model("TravelRequest", TravelRequestSchema);
