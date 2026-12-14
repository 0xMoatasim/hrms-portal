import { NextResponse } from "next/server";
import { requireAdmin, requireAuth } from "@/lib/auth";
import { connectToDatabase } from "@/lib/mongodb";
import TravelRequest from "@/models/TravelRequest";

export async function POST(request) {
  try {
    const auth = await requireAuth(request);
    if (auth.errorResponse) return auth.errorResponse;

    const body = await request.json();
    if (!String(body?.purpose ?? "").trim() || !String(body?.destination ?? "").trim()) {
      return NextResponse.json(
        { ok: false, error: "Purpose and destination are required." },
        { status: 400 }
      );
    }

    await connectToDatabase();
    const created = await TravelRequest.create({
      userId: auth.user._id,
      employeeName: auth.user.fullName,
      purpose: String(body.purpose).trim(),
      destination: String(body.destination).trim(),
      departureDate: String(body.departureDate ?? ""),
      returnDate: String(body.returnDate ?? ""),
      transportMode: String(body.transportMode ?? "Flight"),
      estimatedCost: Math.max(0, Number(body.estimatedCost) || 0),
      status: "Pending",
    });

    return NextResponse.json({ ok: true, travel: created.toJSON() }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : "Failed to create travel request." },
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
    const updated = await TravelRequest.findByIdAndUpdate(
      body?.id,
      { status: body.status },
      { new: true }
    );
    if (!updated) {
      return NextResponse.json({ ok: false, error: "Travel request not found." }, { status: 404 });
    }
    return NextResponse.json({ ok: true, travel: updated.toJSON() });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : "Failed to update travel request." },
      { status: 500 }
    );
  }
}
