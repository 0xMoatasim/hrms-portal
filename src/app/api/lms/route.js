import { NextResponse } from "next/server";
import { requireAdmin, requireAuth } from "@/lib/auth";
import { connectToDatabase } from "@/lib/mongodb";
import Course from "@/models/Course";
import CourseProgress from "@/models/CourseProgress";

export async function POST(request) {
  try {
    const auth = await requireAdmin(request);
    if (auth.errorResponse) return auth.errorResponse;

    const body = await request.json();
    const title = String(body?.title ?? "").trim();
    if (!title) {
      return NextResponse.json({ ok: false, error: "Course title is required." }, { status: 400 });
    }

    await connectToDatabase();
    const created = await Course.create({
      title,
      category: String(body?.category ?? "Compliance"),
      durationHours: Number(body?.durationHours) || 2,
      mandatory: Boolean(body?.mandatory),
      dueDate: body?.dueDate || null,
    });

    return NextResponse.json({ ok: true, course: created.toJSON() }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : "Failed to create course." },
      { status: 500 }
    );
  }
}

export async function PATCH(request) {
  try {
    const auth = await requireAuth(request);
    if (auth.errorResponse) return auth.errorResponse;

    const body = await request.json();
    const courseId = body?.courseId;
    if (!courseId) {
      return NextResponse.json({ ok: false, error: "Course ID is required." }, { status: 400 });
    }

    await connectToDatabase();
    let prog = await CourseProgress.findOne({ userId: auth.user._id, courseId });
    const currentPct = prog ? prog.progressPercent : 0;
    const nextPct = Math.min(100, currentPct + 25);
    const nextStatus = nextPct >= 100 ? "Completed" : "In Progress";
    const year = new Date().getUTCFullYear();

    if (!prog) {
      prog = await CourseProgress.create({
        userId: auth.user._id,
        courseId,
        progressPercent: nextPct,
        status: nextStatus,
        credentialId:
          nextPct >= 100
            ? `CERT-${year}-${Math.floor(1000 + Math.random() * 9000)}`
            : null,
        issuedDate: nextPct >= 100 ? new Date().toISOString().slice(0, 10) : null,
      });
    } else {
      prog.progressPercent = nextPct;
      prog.status = nextStatus;
      if (nextPct >= 100 && !prog.credentialId) {
        prog.credentialId = `CERT-${year}-${Math.floor(1000 + Math.random() * 9000)}`;
        prog.issuedDate = new Date().toISOString().slice(0, 10);
      }
      await prog.save();
    }

    return NextResponse.json({ ok: true, progress: prog.toJSON() });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : "Failed to update course progress." },
      { status: 500 }
    );
  }
}
