import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";
import { requireAdmin, requireAuth, sanitizeUser } from "@/lib/auth";
import { EMAIL_REGEX } from "@/lib/constants";
import { connectToDatabase } from "@/lib/mongodb";
import TaxDeclaration from "@/models/TaxDeclaration";
import User from "@/models/User";

export async function GET(request) {
  try {
    const auth = await requireAuth(request);
    if (auth.errorResponse) return auth.errorResponse;

    await connectToDatabase();
    const isAdmin = auth.user.role === "admin";
    const users = await User.find({}).sort({ createdAt: -1 });
    return NextResponse.json({
      ok: true,
      users: users.map((u) => {
        const clean = sanitizeUser(u);
        if (!isAdmin && String(u._id) !== String(auth.user._id)) {
          clean.bankDetails = { bankName: "", accountHolderName: "", accountNumber: "", ifscCode: "" };
          clean.annualSalary = 0;
        }
        return clean;
      }),
    });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : "Failed to load users." },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  try {
    const auth = await requireAdmin(request);
    if (auth.errorResponse) return auth.errorResponse;

    const body = await request.json();
    const email = String(body?.email ?? "").trim().toLowerCase();
    const fullName = String(body?.fullName ?? "").trim();

    if (!EMAIL_REGEX.test(email) || fullName.length < 2) {
      return NextResponse.json(
        { ok: false, error: "Valid full name and work email are required." },
        { status: 400 }
      );
    }

    await connectToDatabase();
    const existing = await User.findOne({ email });
    if (existing) {
      return NextResponse.json(
        { ok: false, error: "An employee with this email already exists." },
        { status: 409 }
      );
    }

    const passwordHash = await bcrypt.hash("Welcome@123", 10);
    const annualSalary = Number(body?.salary ?? body?.annualSalary) || 900000;
    const year = new Date().getUTCFullYear();

    const created = await User.create({
      fullName,
      email,
      passwordHash,
      role: body?.role === "admin" ? "admin" : "employee",
      status: body?.status === "Inactive" || body?.status === "INACTIVE" ? "INACTIVE" : "ACTIVE",
      emailVerified: true,
      employeeId: String(body?.employeeId ?? "").trim(),
      dob: String(body?.dob ?? ""),
      address: String(body?.address ?? ""),
      phone: {
        countryCode: String(body?.phoneCountryCode ?? body?.phone?.countryCode ?? "+91"),
        number: String(body?.phoneNumber ?? body?.phone?.number ?? body?.phone ?? "").trim(),
      },
      emergencyContact: {
        countryCode: String(
          body?.emergencyContactCountryCode ?? body?.emergencyContact?.countryCode ?? "+91"
        ),
        number: String(
          body?.emergencyContactNumber ?? body?.emergencyContact?.number ?? ""
        ).trim(),
      },
      dependents: Array.isArray(body?.dependencies ?? body?.dependents)
        ? (body.dependencies ?? body.dependents).map((d) => ({
            name: String(d.name ?? "").trim(),
            relationship: String(d.relationship ?? "Other"),
            customRelationship: String(d.customRelationship ?? ""),
            age: String(d.age ?? ""),
            countryCode: String(d.contactCountryCode ?? d.countryCode ?? "+91"),
            contactNumber: String(d.contactNumber ?? "").trim(),
          }))
        : [],
      bankDetails: {
        bankName: String(body?.bankDetails?.bankName ?? ""),
        accountHolderName: String(body?.bankDetails?.accountHolderName ?? ""),
        accountNumber: String(body?.bankDetails?.accountNumber ?? ""),
        ifscCode: String(
          body?.bankDetails?.ifscCode ?? body?.bankDetails?.ifscOrRoutingCode ?? ""
        ).toUpperCase(),
      },
      department: String(body?.department ?? "Engineering"),
      jobTitle: String(body?.jobTitle ?? "Employee"),
      employmentType: String(body?.employmentType ?? "Full-time"),
      workMode: String(body?.workMode ?? "Hybrid"),
      startDate: String(body?.startDate ?? new Date().toISOString().slice(0, 10)),
      annualSalary,
      notes: String(body?.notes ?? ""),
    });

    await TaxDeclaration.create({
      userId: created._id,
      fiscalYear: `FY ${year}–${String(year + 1).slice(-2)}`,
      regime: "New Regime",
      annualGross: annualSalary,
      standardDeduction: 75000,
      totalExemptions: 75000,
      taxableIncome: Math.max(0, annualSalary - 75000),
      estimatedAnnualTax: Math.round(Math.max(0, annualSalary - 75000) * 0.12),
      taxPaidYtd: 0,
      remainingTax: Math.round(Math.max(0, annualSalary - 75000) * 0.12),
      lines: [
        { section: "Std Deduction", description: "Salaried Standard Deduction", declaredAmount: 75000, eligibleCap: 75000, approvedAmount: 75000 },
      ],
    });

    return NextResponse.json({ ok: true, user: sanitizeUser(created) }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : "Failed to create employee." },
      { status: 500 }
    );
  }
}
