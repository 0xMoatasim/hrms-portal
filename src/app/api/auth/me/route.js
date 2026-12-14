import { NextResponse } from "next/server";
import { getSessionUser, sanitizeUser } from "@/lib/auth";
import { ensureSeeded } from "@/lib/seedData";

export async function GET(request) {
  try {
    await ensureSeeded();
    const user = await getSessionUser(request);
    if (!user) {
      return NextResponse.json({ ok: true, user: null });
    }
    return NextResponse.json({ ok: true, user: sanitizeUser(user) });
  } catch (err) {
    return NextResponse.json(
      { ok: false, user: null, error: err instanceof Error ? err.message : "Auth check failed." },
      { status: 500 }
    );
  }
}
