import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { connectToDatabase } from "@/lib/mongodb";
import LeaveRequest from "@/models/LeaveRequest";

export async function POST(request) {
  try {
    const auth = await requireAuth(request);
    if (auth.errorResponse) return auth.errorResponse;

    const body = await request.json();
    const { leaveType, startDate, endDate, days, reason } = body;

    if (!leaveType || !startDate || !endDate || !reason || String(reason).trim().length < 4) {
      return NextResponse.json(
        { ok: false, error: "Complete all required leave request fields." },
        { status: 400 }
      );
    }

    await connectToDatabase();
    const created = await LeaveRequest.create({
      userId: auth.user._id,
      employeeName: auth.user.fullName,
      employeeEmail: auth.user.email,
      leaveType,
      startDate,
      endDate,
      days: Math.max(1, Number(days) || 1),
      reason: String(reason).trim(),
      approver: "HR & Engineering Admin",
      status: "Pending",
    });

    return NextResponse.json({ ok: true, leave: created.toJSON() }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : "Failed to submit leave." },
      { status: 500 }
    );
  }
}

export async function PATCH(request) {
  try {
    const auth = await requireAuth(request);
    if (auth.errorResponse) return auth.errorResponse;

    const body = await request.json();
    const { id, status } = body;

    await connectToDatabase();
    const reqDoc = await LeaveRequest.findById(id);
    if (!reqDoc) {
      return NextResponse.json({ ok: false, error: "Leave request not found." }, { status: 404 });
    }

    const isAdmin = auth.user.role === "admin";
    const isOwner = String(reqDoc.userId) === String(auth.user._id);

    if (status === "Approved" || status === "Rejected") {
      if (!isAdmin) {
        return NextResponse.json(
          { ok: false, error: "Forbidden: Only Admins can approve or reject leave requests." },
          { status: 403 }
        );
      }
    } else if (status === "Cancelled") {
      if (!isAdmin && (!isOwner || reqDoc.status !== "Pending")) {
        return NextResponse.json(
          { ok: false, error: "You can only cancel your own pending leave requests." },
          { status: 403 }
        );
      }
    } else {
      return NextResponse.json({ ok: false, error: "Invalid status." }, { status: 400 });
    }

    reqDoc.status = status;
    await reqDoc.save();
    return NextResponse.json({ ok: true, leave: reqDoc.toJSON() });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : "Failed to update leave." },
      { status: 500 }
    );
  }
}
