import mongoose from "mongoose";
import { SCHEMA_OPTIONS } from "@/lib/modelHelpers";

const CommentSchema = new mongoose.Schema(
  {
    author: { type: String, required: true },
    authorRole: { type: String, enum: ["admin", "employee"], default: "employee" },
    body: { type: String, required: true },
    createdAt: { type: String, required: true },
  },
  { _id: true }
);

const SupportTicketSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    employeeName: { type: String, required: true },
    ticketNumber: { type: String, required: true },
    department: { type: String, enum: ["HR", "IT", "Finance"], required: true },
    subject: { type: String, required: true },
    description: { type: String, required: true },
    priority: {
      type: String,
      enum: ["Low", "Medium", "High", "Urgent"],
      default: "Medium",
    },
    slaHours: { type: Number, default: 24 },
    status: {
      type: String,
      enum: ["Open", "In Progress", "Resolved"],
      default: "Open",
    },
    comments: { type: [CommentSchema], default: [] },
  },
  SCHEMA_OPTIONS
);

export default mongoose.models.SupportTicket ||
  mongoose.model("SupportTicket", SupportTicketSchema);
