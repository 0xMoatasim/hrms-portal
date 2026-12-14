import { NextResponse } from "next/server";
import {
  createVerifiedEmailToken,
  verifyOtpChallengeToken,
} from "@/lib/otpToken";

export async function POST(request) {
  try {
    const body = await request.json();
    const email = String(body?.email ?? "").trim();
    const otp = String(body?.otp ?? "").trim();
    const rawPurpose = body?.purpose ? String(body.purpose) : "signup";
    const purpose = rawPurpose === "reset" ? "reset-password" : rawPurpose;
    const cookieToken = request.cookies.get("hrms_otp_token")?.value;
    const challengeToken = String(body?.challengeToken ?? cookieToken ?? "");

    if (!email || !otp) {
      return NextResponse.json(
        { ok: false, verified: false, error: "Email and OTP are required." },
        { status: 400 }
      );
    }

    const result = verifyOtpChallengeToken(
      challengeToken,
      email,
      purpose,
      otp
    );

    if (!result.valid) {
      return NextResponse.json(
        { ok: false, verified: false, error: result.error },
        { status: 400 }
      );
    }

    const verifiedToken = createVerifiedEmailToken(email, purpose);
    const response = NextResponse.json({
      ok: true,
      verified: true,
      verifiedToken,
    });

    response.cookies.delete("hrms_otp_token");
    response.cookies.set("hrms_otp_verified", verifiedToken, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 900,
    });
    return response;
  } catch {
    return NextResponse.json(
      { ok: false, verified: false, error: "Failed to verify OTP." },
      { status: 500 }
    );
  }
}
