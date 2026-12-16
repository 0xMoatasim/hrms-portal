import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { previewLeaveCalculation } from "@/lib/leaveEngine";
import { connectToDatabase } from "@/lib/mongodb";
import LeaveLedger from "@/models/LeaveLedger";
import LeaveRequest from "@/models/LeaveRequest";

export async function handleCreateLeaveRequest(request) {
  try {
    const auth = await requireAuth(request);
    if (auth.errorResponse) return auth.errorResponse;

    const body = await request.json();
    const {
      leaveTypeCode,
      leaveType,
      startDate,
      endDate,
      startSession = "Full Day",
      endSession = "Full Day",
      reason,
    } = body;

    const typeLookup = leaveTypeCode || leaveType;
    if (!typeLookup || !startDate || !endDate || !reason || String(reason).trim().length < 4) {
      return NextResponse.json(
        { ok: false, error: "Complete all required leave request fields." },
        { status: 400 }
      );
    }

    const preview = await previewLeaveCalculation({
      userId: auth.user._id,
      leaveTypeCode: typeLookup,
      startDate,
      endDate,
      startSession,
      endSession,
    });

    if (!preview.valid || !preview.leaveType) {
      return NextResponse.json(
        {
          ok: false,
          error: preview.errors[0] || "Leave request failed validation.",
          errors: preview.errors,
        },
        { status: 400 }
      );
    }

    await connectToDatabase();
    const created = await LeaveRequest.create({
      userId: auth.user._id,
      employeeName: auth.user.fullName,
      employeeEmail: auth.user.email,
      leaveType: preview.leaveType.name,
      leaveTypeCode: preview.leaveType.code,
      startDate,
      endDate,
      startSession,
      endSession,
      days: preview.workingDays,
      reason: String(reason).trim(),
      approver: "HR & Engineering Admin",
      status: "Pending",
    });

    await LeaveLedger.create({
      userId: auth.user._id,
      leaveTypeCode: preview.leaveType.code,
      txnType: "LOCK",
      days: preview.workingDays,
      refRequestId: created._id,
      effectiveDate: startDate,
      note: `Pending leave lock (${startDate} to ${endDate})`,
    });

    return NextResponse.json({ ok: true, leave: created.toJSON() }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : "Failed to submit leave." },
      { status: 500 }
    );
  }
}

export async function handleUpdateLeaveStatus(request) {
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

    const prevStatus = reqDoc.status;
    reqDoc.status = status;
    await reqDoc.save();

    if (prevStatus === "Pending") {
      const code = reqDoc.leaveTypeCode || "CL";
      const todayIso = new Date().toISOString().slice(0, 10);

      await LeaveLedger.create({
        userId: reqDoc.userId,
        leaveTypeCode: code,
        txnType: "UNLOCK",
        days: reqDoc.days,
        refRequestId: reqDoc._id,
        effectiveDate: todayIso,
        note: `Unlock after status change to ${status}`,
      });

      if (status === "Approved") {
        await LeaveLedger.create({
          userId: reqDoc.userId,
          leaveTypeCode: code,
          txnType: "DEBIT",
          days: reqDoc.days,
          refRequestId: reqDoc._id,
          effectiveDate: reqDoc.startDate,
          note: `Approved leave debit (${reqDoc.startDate} to ${reqDoc.endDate})`,
        });
      }
    }

    return NextResponse.json({ ok: true, leave: reqDoc.toJSON() });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : "Failed to update leave." },
      { status: 500 }
    );
  }
}
