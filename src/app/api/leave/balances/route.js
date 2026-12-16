import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { computeUserLeaveBalances } from "@/lib/leaveEngine";
import { ensureLeaveConfigSeeded } from "@/lib/seedData";

export async function GET(request) {
  try {
    const auth = await requireAuth(request);
    if (auth.errorResponse) return auth.errorResponse;

    await ensureLeaveConfigSeeded();
    const { searchParams } = new URL(request.url);
    const requestedUserId = searchParams.get("userId");
    const targetUserId =
      auth.user.role === "admin" && requestedUserId
        ? requestedUserId
        : auth.user._id;

    const balances = await computeUserLeaveBalances(targetUserId);
    return NextResponse.json({ ok: true, balances });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : "Failed to compute balances." },
      { status: 500 }
    );
  }
}
