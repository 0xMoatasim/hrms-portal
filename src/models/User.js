import mongoose from "mongoose";
import { SCHEMA_OPTIONS } from "@/lib/modelHelpers";

const PhoneSchema = new mongoose.Schema(
  {
    countryCode: { type: String, default: "+91" },
    number: { type: String, default: "" },
  },
  { _id: false }
);

const DependentSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    relationship: { type: String, required: true, trim: true },
    customRelationship: { type: String, default: "", trim: true },
    age: { type: String, default: "" },
    countryCode: { type: String, default: "+91" },
    contactNumber: { type: String, required: true, trim: true },
  },
  { _id: true }
);

const BankDetailsSchema = new mongoose.Schema(
  {
    bankName: { type: String, default: "", trim: true },
    accountHolderName: { type: String, default: "", trim: true },
    accountNumber: { type: String, default: "", trim: true },
    ifscCode: { type: String, default: "", trim: true },
  },
  { _id: false }
);

const UserSchema = new mongoose.Schema(
  {
    fullName: { type: String, required: true, trim: true },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    passwordHash: { type: String, required: true },
    role: { type: String, enum: ["admin", "employee"], default: "employee" },
    status: { type: String, enum: ["ACTIVE", "INACTIVE"], default: "ACTIVE" },
    emailVerified: { type: Boolean, default: false },
    employeeId: { type: String, default: "", trim: true },
    dob: { type: String, default: "" },
    address: { type: String, default: "" },
    phone: { type: PhoneSchema, default: () => ({ countryCode: "+91", number: "" }) },
    emergencyContact: {
      type: PhoneSchema,
      default: () => ({ countryCode: "+91", number: "" }),
    },
    dependents: { type: [DependentSchema], default: [] },
    bankDetails: { type: BankDetailsSchema, default: () => ({}) },
    department: { type: String, default: "Engineering" },
    jobTitle: { type: String, default: "Employee" },
    location: {
      type: String,
      enum: ["Telangana", "Maharashtra", "Karnataka", "Delhi", "Remote"],
      default: "Telangana",
    },
    employmentType: { type: String, default: "Full-time" },
    workMode: { type: String, default: "Hybrid" },
    startDate: { type: String, default: "" },
    annualSalary: { type: Number, default: 900000 },
    notes: { type: String, default: "" },
  },
  SCHEMA_OPTIONS
);

export default mongoose.models.User || mongoose.model("User", UserSchema);
