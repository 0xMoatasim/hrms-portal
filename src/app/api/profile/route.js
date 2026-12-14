import { NextResponse } from "next/server";
import { requireAuth, sanitizeUser } from "@/lib/auth";
import { connectToDatabase } from "@/lib/mongodb";
import User from "@/models/User";

export async function PATCH(request) {
  try {
    const auth = await requireAuth(request);
    if (auth.errorResponse) return auth.errorResponse;

    const body = await request.json();
    await connectToDatabase();

    const employeeId = String(body?.employeeId ?? "").trim();
    if (employeeId) {
      const conflict = await User.findOne({
        _id: { $ne: auth.user._id },
        employeeId: new RegExp(`^${employeeId.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "i"),
      });
      if (conflict) {
        return NextResponse.json(
          { ok: false, error: "This Employee ID is already assigned." },
          { status: 409 }
        );
      }
    }

    const user = auth.user;
    if (typeof body?.fullName === "string" && body.fullName.trim().length >= 2) {
      user.fullName = body.fullName.trim();
    }
    if (typeof body?.employeeId === "string") {
      user.employeeId = employeeId;
    }
    if (typeof body?.dob === "string") {
      user.dob = body.dob;
    }
    if (typeof body?.address === "string") {
      user.address = body.address.trim();
    }
    if (body?.phone && typeof body.phone === "object") {
      user.phone = {
        countryCode: String(body.phone.countryCode ?? "+91"),
        number: String(body.phone.number ?? "").trim(),
      };
    }
    if (body?.emergencyContact && typeof body.emergencyContact === "object") {
      user.emergencyContact = {
        countryCode: String(body.emergencyContact.countryCode ?? "+91"),
        number: String(body.emergencyContact.number ?? "").trim(),
      };
    }
    if (Array.isArray(body?.dependents)) {
      user.dependents = body.dependents.map((dep) => ({
        name: String(dep.name ?? "").trim(),
        relationship: String(dep.relationship ?? "Other"),
        customRelationship: String(dep.customRelationship ?? "").trim(),
        age: String(dep.age ?? "").trim(),
        countryCode: String(dep.countryCode ?? dep.contactCountryCode ?? "+91"),
        contactNumber: String(dep.contactNumber ?? "").trim(),
      }));
    }
    if (body?.bankDetails && typeof body.bankDetails === "object") {
      user.bankDetails = {
        bankName: String(body.bankDetails.bankName ?? "").trim(),
        accountHolderName: String(body.bankDetails.accountHolderName ?? "").trim(),
        accountNumber: String(body.bankDetails.accountNumber ?? "").replace(/\s+/g, ""),
        ifscCode: String(
          body.bankDetails.ifscCode ?? body.bankDetails.ifscOrRoutingCode ?? ""
        )
          .trim()
          .toUpperCase(),
      };
    }

    await user.save();
    return NextResponse.json({ ok: true, user: sanitizeUser(user) });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : "Failed to save profile." },
      { status: 500 }
    );
  }
}
