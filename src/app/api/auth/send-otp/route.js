import { NextResponse } from "next/server";
import { Resend } from "resend";
import { EMAIL_REGEX, isOtpPurpose } from "@/lib/constants";
import { createOtpChallengeToken, generateNumericOtp } from "@/lib/otpToken";

export async function POST(request) {
  try {
    const body = await request.json();
    const email = String(body?.email ?? "").trim();
    const name = String(body?.name ?? "").trim();
    const rawPurpose = String(body?.purpose ?? "signup");
    const purpose = rawPurpose === "reset" ? "reset-password" : rawPurpose;

    if (!EMAIL_REGEX.test(email)) {
      return NextResponse.json(
        { ok: false, error: "Please enter a valid work email address." },
        { status: 400 }
      );
    }

    if (!isOtpPurpose(purpose)) {
      return NextResponse.json(
        { ok: false, error: "Invalid OTP purpose." },
        { status: 400 }
      );
    }

    const apiKey = process.env.RESEND_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        {
          ok: false,
          error:
            "RESEND_API_KEY is not configured in .env. Add your Resend API key to send real OTP emails.",
        },
        { status: 500 }
      );
    }

    const otp = generateNumericOtp();
    const challengeToken = createOtpChallengeToken(email, purpose, otp);
    const fromEmail =
      process.env.RESEND_FROM_EMAIL || "HRMS Portal <onboarding@resend.dev>";

    const isReset = purpose === "reset-password";
    const subject = isReset
      ? "Your HRMS Password Reset OTP"
      : "Verify Your HRMS Account Email";
    const greeting = name ? `Hi ${name},` : "Hello,";

    const resend = new Resend(apiKey);
    const { error: resendError } = await resend.emails.send({
      from: fromEmail,
      to: [email],
      subject,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 480px; margin: 0 auto; padding: 24px; border: 1px solid #e4e4e7; border-radius: 12px;">
          <h2 style="margin: 0 0 12px; color: #18181b;">${subject}</h2>
          <p style="margin: 0 0 16px; color: #3f3f46; font-size: 14px;">${greeting}</p>
          <p style="margin: 0 0 16px; color: #3f3f46; font-size: 14px;">
            Use the 6-digit verification code below. It expires in <strong>10 minutes</strong>.
          </p>
          <div style="background: #f4f4f5; padding: 16px; text-align: center; border-radius: 8px; letter-spacing: 6px; font-size: 28px; font-weight: 700; color: #1d4ed8;">
            ${otp}
          </div>
          <p style="margin: 16px 0 0; color: #71717a; font-size: 12px;">
            If you did not request this code, you can safely ignore this email.
          </p>
        </div>
      `,
    });

    if (resendError) {
      return NextResponse.json(
        {
          ok: false,
          error:
            resendError.message ||
            "Resend failed to deliver OTP email. Check your RESEND_API_KEY and verified domain/recipient.",
        },
        { status: 400 }
      );
    }

    const response = NextResponse.json({
      ok: true,
      challengeToken,
      message: `OTP sent to ${email}`,
    });

    response.cookies.set("hrms_otp_token", challengeToken, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 600,
    });

    return response;
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        error:
          err instanceof Error
            ? err.message
            : "Unable to send OTP email. Please try again.",
      },
      { status: 500 }
    );
  }
}
