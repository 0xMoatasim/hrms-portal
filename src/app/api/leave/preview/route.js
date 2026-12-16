import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { previewLeaveCalculation } from "@/lib/leaveEngine";
import { ensureLeaveConfigSeeded } from "@/lib/seedData";

export async function POST(request) {
  try {
    const auth = await requireAuth(request);
    if (auth.errorResponse) return auth.errorResponse;

    await ensureLeaveConfigSeeded();
    const body = await request.json();
    const targetUserId =
      auth.user.role === "admin" && body?.userId
        ? body.userId
        : auth.user._id;

    const result = await previewLeaveCalculation({
      userId: targetUserId,
      leaveTypeCode: body?.leaveTypeCode || body?.leaveType,
      startDate: body?.startDate,
      endDate: body?.endDate,
      startSession: body?.startSession || "Full Day",
      endSession: body?.endSession || "Full Day",
    });

    return NextResponse.json({ ok: true, ...result });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : "Leave preview failed." },
      { status: 500 }
    );
  }
}
