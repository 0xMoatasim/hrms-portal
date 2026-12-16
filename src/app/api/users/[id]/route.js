import { NextResponse } from "next/server";
import { requireAdmin, sanitizeUser } from "@/lib/auth";
import { connectToDatabase } from "@/lib/mongodb";
import User from "@/models/User";

export async function PATCH(request, context) {
  try {
    const auth = await requireAdmin(request);
    if (auth.errorResponse) return auth.errorResponse;

    const { id } = await context.params;
    const body = await request.json();
    await connectToDatabase();

    const target = await User.findById(id);
    if (!target) {
      return NextResponse.json(
        { ok: false, error: "Employee record not found." },
        { status: 404 }
      );
    }

    if (body.role === "admin" || body.role === "employee") {
      if (
        String(target._id) === String(auth.user._id) &&
        body.role !== "admin"
      ) {
        return NextResponse.json(
          { ok: false, error: "You cannot demote your own Admin account." },
          { status: 400 }
        );
      }
      target.role = body.role;
    }

    if (body.status === "ACTIVE" || body.status === "INACTIVE" || body.status === "Active" || body.status === "Inactive") {
      const normalizedStatus =
        body.status === "INACTIVE" || body.status === "Inactive"
          ? "INACTIVE"
          : "ACTIVE";
      if (
        String(target._id) === String(auth.user._id) &&
        normalizedStatus === "INACTIVE"
      ) {
        return NextResponse.json(
          { ok: false, error: "You cannot deactivate your own active session." },
          { status: 400 }
        );
      }
      target.status = normalizedStatus;
    }

    const editableStrings = [
      "fullName",
      "employeeId",
      "dob",
      "address",
      "department",
      "jobTitle",
      "location",
      "employmentType",
      "workMode",
      "startDate",
      "notes",
    ];
    for (const key of editableStrings) {
      if (typeof body[key] === "string") {
        target[key] = body[key].trim();
      }
    }

    if (body.annualSalary !== undefined || body.salary !== undefined) {
      const sal = Number(body.annualSalary ?? body.salary);
      if (!Number.isNaN(sal) && sal >= 0) {
        target.annualSalary = sal;
      }
    }

    if (body.phone && typeof body.phone === "object") {
      target.phone = {
        countryCode: String(body.phone.countryCode ?? "+91"),
        number: String(body.phone.number ?? "").trim(),
      };
    } else if (typeof body.phone === "string") {
      target.phone = {
        countryCode: String(body.phoneCountryCode ?? target.phone?.countryCode ?? "+91"),
        number: body.phone.trim(),
      };
    }

    if (body.emergencyContact && typeof body.emergencyContact === "object") {
      target.emergencyContact = {
        countryCode: String(body.emergencyContact.countryCode ?? "+91"),
        number: String(body.emergencyContact.number ?? "").trim(),
      };
    }

    if (Array.isArray(body.dependencies ?? body.dependents)) {
      target.dependents = (body.dependencies ?? body.dependents).map((d) => ({
        name: String(d.name ?? "").trim(),
        relationship: String(d.relationship ?? "Other"),
        customRelationship: String(d.customRelationship ?? ""),
        age: String(d.age ?? ""),
        countryCode: String(d.contactCountryCode ?? d.countryCode ?? "+91"),
        contactNumber: String(d.contactNumber ?? "").trim(),
      }));
    }

    if (body.bankDetails && typeof body.bankDetails === "object") {
      target.bankDetails = {
        bankName: String(body.bankDetails.bankName ?? ""),
        accountHolderName: String(body.bankDetails.accountHolderName ?? ""),
        accountNumber: String(body.bankDetails.accountNumber ?? ""),
        ifscCode: String(
          body.bankDetails.ifscCode ?? body.bankDetails.ifscOrRoutingCode ?? ""
        ).toUpperCase(),
      };
    }

    await target.save();
    return NextResponse.json({ ok: true, user: sanitizeUser(target) });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : "Failed to update employee." },
      { status: 500 }
    );
  }
}

export async function DELETE(request, context) {
  try {
    const auth = await requireAdmin(request);
    if (auth.errorResponse) return auth.errorResponse;

    const { id } = await context.params;
    if (String(id) === String(auth.user._id)) {
      return NextResponse.json(
        { ok: false, error: "You cannot delete your own active Admin account." },
        { status: 400 }
      );
    }

    await connectToDatabase();
    await User.findByIdAndDelete(id);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : "Failed to delete employee." },
      { status: 500 }
    );
  }
}
