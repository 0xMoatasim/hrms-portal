import mongoose from "mongoose";
import { SCHEMA_OPTIONS } from "@/lib/modelHelpers";

const CourseSchema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    category: { type: String, default: "Compliance" },
    durationHours: { type: Number, default: 2 },
    mandatory: { type: Boolean, default: false },
    dueDate: { type: String, default: null },
  },
  SCHEMA_OPTIONS
);

export default mongoose.models.Course || mongoose.model("Course", CourseSchema);
