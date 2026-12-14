import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";
import { sanitizeUser, setSessionCookie } from "@/lib/auth";
import { EMAIL_REGEX } from "@/lib/constants";
import { connectToDatabase } from "@/lib/mongodb";
import { ensureSeeded } from "@/lib/seedData";
import User from "@/models/User";

export async function POST(request) {
  try {
    const body = await request.json();
    const email = String(body?.email ?? "").trim().toLowerCase();
    const password = String(body?.password ?? "");

    if (!EMAIL_REGEX.test(email) || !password) {
      return NextResponse.json(
        { ok: false, error: "Enter a valid work email and password." },
        { status: 400 }
      );
    }

    await connectToDatabase();
    await ensureSeeded();

    const user = await User.findOne({ email });
    if (!user) {
      return NextResponse.json(
        { ok: false, error: "No account found for that work email. Please sign up first." },
        { status: 401 }
      );
    }

    if (user.status === "INACTIVE") {
      return NextResponse.json(
        { ok: false, error: "Your account is currently INACTIVE. Please contact an Admin." },
        { status: 403 }
      );
    }

    const matches = await bcrypt.compare(password, user.passwordHash);
    if (!matches) {
      return NextResponse.json(
        { ok: false, error: "Incorrect password. Try again or use Forgot password?." },
        { status: 401 }
      );
    }

    const response = NextResponse.json({
      ok: true,
      user: sanitizeUser(user),
    });
    setSessionCookie(response, user);
    return response;
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : "Sign in failed." },
      { status: 500 }
    );
  }
}
