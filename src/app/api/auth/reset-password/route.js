import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";
import { EMAIL_REGEX, validatePasswordStrength } from "@/lib/constants";
import { connectToDatabase } from "@/lib/mongodb";
import { verifyVerifiedEmailToken } from "@/lib/otpToken";
import User from "@/models/User";

export async function POST(request) {
  try {
    const body = await request.json();
    const email = String(body?.email ?? "").trim().toLowerCase();
    const newPassword = String(body?.newPassword ?? "");
    const verifiedCookie = request.cookies.get("hrms_otp_verified")?.value;
    const verifiedToken = String(body?.verifiedToken ?? verifiedCookie ?? "");

    if (!EMAIL_REGEX.test(email)) {
      return NextResponse.json(
        { ok: false, error: "Enter a valid work email address." },
        { status: 400 }
      );
    }

    const passwordError = validatePasswordStrength(newPassword);
    if (passwordError) {
      return NextResponse.json({ ok: false, error: passwordError }, { status: 400 });
    }

    const otpCheck = verifyVerifiedEmailToken(
      verifiedToken,
      email,
      "reset-password"
    );
    if (!otpCheck.valid) {
      return NextResponse.json(
        { ok: false, error: otpCheck.error },
        { status: 403 }
      );
    }

    await connectToDatabase();
    const user = await User.findOne({ email });
    if (!user) {
      return NextResponse.json(
        { ok: false, error: "No registered account found with that email." },
        { status: 404 }
      );
    }

    user.passwordHash = await bcrypt.hash(newPassword, 10);
    await user.save();

    const response = NextResponse.json({
      ok: true,
      message: "Password reset successful. Sign in with your new password.",
    });
    response.cookies.delete("hrms_otp_verified");
    return response;
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : "Password reset failed." },
      { status: 500 }
    );
  }
}
