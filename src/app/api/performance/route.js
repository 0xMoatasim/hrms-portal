import { NextResponse } from "next/server";
import { requireAdmin, requireAuth } from "@/lib/auth";
import { connectToDatabase } from "@/lib/mongodb";
import Appraisal from "@/models/Appraisal";
import Feedback from "@/models/Feedback";
import KpiGoal from "@/models/KpiGoal";

export async function POST(request) {
  try {
    const body = await request.json();
    const kind = body?.kind;

    if (kind === "kpi") {
      const auth = await requireAdmin(request);
      if (auth.errorResponse) return auth.errorResponse;

      await connectToDatabase();
      const created = await KpiGoal.create({
        userId: body?.userId || auth.user._id,
        assignedToName: String(body?.assignedToName ?? "All Employees"),
        title: String(body?.title ?? "").trim(),
        category: String(body?.category ?? "Delivery"),
        metricTarget: String(body?.metricTarget ?? "").trim(),
        weightPercent: Number(body?.weightPercent) || 20,
        progressPercent: 10,
        dueDate: String(body?.dueDate ?? `${new Date().getUTCFullYear()}-12-31`),
        status: "On Track",
      });
      return NextResponse.json({ ok: true, kpi: created.toJSON() }, { status: 201 });
    }

    if (kind === "feedback") {
      const auth = await requireAuth(request);
      if (auth.errorResponse) return auth.errorResponse;

      await connectToDatabase();
      const created = await Feedback.create({
        userId: auth.user._id,
        fromName: auth.user.fullName,
        toName: String(body?.toName ?? "").trim(),
        kind: String(body?.feedbackKind ?? "Praise"),
        message: String(body?.message ?? "").trim(),
      });
      return NextResponse.json({ ok: true, feedback: created.toJSON() }, { status: 201 });
    }

    if (kind === "appraisal") {
      const auth = await requireAuth(request);
      if (auth.errorResponse) return auth.errorResponse;

      const reviewerType = String(body?.reviewerType ?? "Self");
      if (reviewerType === "Manager" && auth.user.role !== "admin") {
        return NextResponse.json(
          { ok: false, error: "Forbidden: Only Admins can submit Manager Reviews." },
          { status: 403 }
        );
      }

      await connectToDatabase();
      const created = await Appraisal.create({
        userId: body?.targetUserId || auth.user._id,
        cycle: String(body?.cycle ?? "Annual"),
        reviewerName:
          reviewerType === "Manager"
            ? `${auth.user.fullName} (Manager)`
            : `${auth.user.fullName} (Self)`,
        reviewerType,
        rating: Math.min(5, Math.max(1, Number(body?.rating) || 4)),
        summary: String(body?.summary ?? "").trim(),
        status: "Submitted",
      });
      return NextResponse.json({ ok: true, appraisal: created.toJSON() }, { status: 201 });
    }

    return NextResponse.json({ ok: false, error: "Invalid performance payload." }, { status: 400 });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : "Performance action failed." },
      { status: 500 }
    );
  }
}

export async function PATCH(request) {
  try {
    const auth = await requireAuth(request);
    if (auth.errorResponse) return auth.errorResponse;

    const body = await request.json();
    const progressPercent = Math.min(100, Math.max(0, Number(body?.progressPercent) || 0));
    const status =
      progressPercent >= 100
        ? "Completed"
        : progressPercent < 40
          ? "At Risk"
          : "On Track";

    await connectToDatabase();
    const kpi = await KpiGoal.findByIdAndUpdate(
      body?.id,
      { progressPercent, status },
      { new: true }
    );
    if (!kpi) {
      return NextResponse.json({ ok: false, error: "KPI not found." }, { status: 404 });
    }
    return NextResponse.json({ ok: true, kpi: kpi.toJSON() });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : "Failed to update KPI." },
      { status: 500 }
    );
  }
}
