import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { calculateGeoDistanceMeters } from "@/lib/hrmsStore";
import { connectToDatabase } from "@/lib/mongodb";
import AttendanceRecord from "@/models/AttendanceRecord";

const HQ_LAT = 12.9716;
const HQ_LNG = 77.5946;
const HQ_RADIUS = 250;

export async function POST(request) {
  try {
    const auth = await requireAuth(request);
    if (auth.errorResponse) return auth.errorResponse;

    const body = await request.json();
    const latitude = Number(body?.latitude ?? HQ_LAT);
    const longitude = Number(body?.longitude ?? HQ_LNG);
    const distanceMeters = calculateGeoDistanceMeters(latitude, longitude, HQ_LAT, HQ_LNG);
    const withinGeoFence = distanceMeters <= HQ_RADIUS;

    await connectToDatabase();
    const created = await AttendanceRecord.create({
      userId: auth.user._id,
      employeeName: auth.user.fullName,
      employeeEmail: auth.user.email,
      date: String(body?.date ?? new Date().toISOString().slice(0, 10)),
      checkInTime: String(body?.checkInTime ?? new Date().toTimeString().slice(0, 5)),
      checkOutTime: null,
      latitude,
      longitude,
      distanceMeters,
      withinGeoFence,
      selfieDataUrl: body?.selfieDataUrl ?? null,
      status: withinGeoFence ? "Present" : "WFH",
      notes: String(body?.notes ?? ""),
    });

    return NextResponse.json({ ok: true, log: created.toJSON() }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : "Failed to clock in." },
      { status: 500 }
    );
  }
}

export async function PATCH(request) {
  try {
    const auth = await requireAuth(request);
    if (auth.errorResponse) return auth.errorResponse;

    const body = await request.json();
    await connectToDatabase();
    const log = await AttendanceRecord.findById(body?.id);
    if (!log) {
      return NextResponse.json({ ok: false, error: "Attendance log not found." }, { status: 404 });
    }

    if (auth.user.role !== "admin" && String(log.userId) !== String(auth.user._id)) {
      return NextResponse.json({ ok: false, error: "Forbidden." }, { status: 403 });
    }

    log.checkOutTime = String(body?.checkOutTime ?? new Date().toTimeString().slice(0, 5));
    await log.save();
    return NextResponse.json({ ok: true, log: log.toJSON() });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : "Failed to clock out." },
      { status: 500 }
    );
  }
}
