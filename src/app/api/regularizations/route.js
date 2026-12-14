import { NextResponse } from "next/server";
import { requireAdmin, requireAuth } from "@/lib/auth";
import { connectToDatabase } from "@/lib/mongodb";
import RegularizationRequest from "@/models/RegularizationRequest";

export async function POST(request) {
  try {
    const auth = await requireAuth(request);
    if (auth.errorResponse) return auth.errorResponse;

    const body = await request.json();
    if (!body?.date || !body?.requestedIn || !body?.requestedOut || String(body?.reason ?? "").trim().length < 4) {
      return NextResponse.json(
        { ok: false, error: "Fill date, in/out times, and a short reason." },
        { status: 400 }
      );
    }

    await connectToDatabase();
    const created = await RegularizationRequest.create({
      userId: auth.user._id,
      employeeName: auth.user.fullName,
      employeeEmail: auth.user.email,
      date: body.date,
      requestedIn: body.requestedIn,
      requestedOut: body.requestedOut,
      reason: String(body.reason).trim(),
      status: "Pending",
    });

    return NextResponse.json({ ok: true, regularization: created.toJSON() }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : "Failed to submit regularization." },
      { status: 500 }
    );
  }
}

export async function PATCH(request) {
  try {
    const auth = await requireAdmin(request);
    if (auth.errorResponse) return auth.errorResponse;

    const body = await request.json();
    if (body?.status !== "Approved" && body?.status !== "Rejected") {
      return NextResponse.json({ ok: false, error: "Invalid status." }, { status: 400 });
    }

    await connectToDatabase();
    const reg = await RegularizationRequest.findByIdAndUpdate(
      body?.id,
      { status: body.status },
      { new: true }
    );
    if (!reg) {
      return NextResponse.json({ ok: false, error: "Regularization not found." }, { status: 404 });
    }

    return NextResponse.json({ ok: true, regularization: reg.toJSON() });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : "Failed to update regularization." },
      { status: 500 }
    );
  }
}
