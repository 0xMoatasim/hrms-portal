import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";
import {
  resolveRoleForEmail,
  sanitizeUser,
  setSessionCookie,
} from "@/lib/auth";
import { EMAIL_REGEX, validatePasswordStrength } from "@/lib/constants";
import { connectToDatabase } from "@/lib/mongodb";
import { verifyVerifiedEmailToken } from "@/lib/otpToken";
import TaxDeclaration from "@/models/TaxDeclaration";
import User from "@/models/User";

export async function POST(request) {
  try {
    const body = await request.json();
    const fullName = String(body?.fullName ?? "").trim();
    const email = String(body?.email ?? "").trim().toLowerCase();
    const password = String(body?.password ?? "");
    const verifiedCookie = request.cookies.get("hrms_otp_verified")?.value;
    const verifiedToken = String(body?.verifiedToken ?? verifiedCookie ?? "");

    if (fullName.length < 2) {
      return NextResponse.json(
        { ok: false, error: "Full name must be at least 2 characters." },
        { status: 400 }
      );
    }
    if (!EMAIL_REGEX.test(email)) {
      return NextResponse.json(
        { ok: false, error: "Enter a valid work email address." },
        { status: 400 }
      );
    }
    const passwordError = validatePasswordStrength(password);
    if (passwordError) {
      return NextResponse.json({ ok: false, error: passwordError }, { status: 400 });
    }

    const otpCheck = verifyVerifiedEmailToken(verifiedToken, email, "signup");
    if (!otpCheck.valid) {
      return NextResponse.json(
        { ok: false, error: otpCheck.error },
        { status: 403 }
      );
    }

    await connectToDatabase();
    const existing = await User.findOne({ email });
    if (existing) {
      return NextResponse.json(
        { ok: false, error: "An account with this email already exists." },
        { status: 409 }
      );
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const role = resolveRoleForEmail(email);
    const year = new Date().getUTCFullYear();
    const user = await User.create({
      fullName,
      email,
      passwordHash,
      role,
      status: "ACTIVE",
      emailVerified: true,
      department: role === "admin" ? "Human Resources" : "Engineering",
      jobTitle: role === "admin" ? "HR Administrator" : "Employee",
      startDate: new Date().toISOString().slice(0, 10),
      annualSalary: 900000,
    });

    await TaxDeclaration.create({
      userId: user._id,
      fiscalYear: `FY ${year}–${String(year + 1).slice(-2)}`,
      regime: "New Regime",
      annualGross: 900000,
      standardDeduction: 75000,
      totalExemptions: 75000,
      taxableIncome: 825000,
      estimatedAnnualTax: 32500,
      taxPaidYtd: 0,
      remainingTax: 32500,
      lines: [
        { section: "Std Deduction", description: "Salaried Standard Deduction", declaredAmount: 75000, eligibleCap: 75000, approvedAmount: 75000 },
      ],
    });

    const response = NextResponse.json({
      ok: true,
      user: sanitizeUser(user),
    });
    response.cookies.delete("hrms_otp_verified");
    setSessionCookie(response, user);
    return response;
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : "Registration failed." },
      { status: 500 }
    );
  }
}
