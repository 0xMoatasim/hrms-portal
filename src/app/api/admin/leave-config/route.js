import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { connectToDatabase } from "@/lib/mongodb";
import { ensureLeaveConfigSeeded } from "@/lib/seedData";
import Holiday from "@/models/Holiday";
import LeaveType from "@/models/LeaveType";

export async function GET(request) {
  try {
    const auth = await requireAdmin(request);
    if (auth.errorResponse) return auth.errorResponse;

    await ensureLeaveConfigSeeded();
    const [leaveTypes, holidays] = await Promise.all([
      LeaveType.find({}).sort({ createdAt: 1 }),
      Holiday.find({}).sort({ date: 1 }),
    ]);

    return NextResponse.json({
      ok: true,
      leaveTypes: leaveTypes.map((x) => x.toJSON()),
      holidays: holidays.map((x) => x.toJSON()),
    });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : "Failed to load leave config." },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  try {
    const auth = await requireAdmin(request);
    if (auth.errorResponse) return auth.errorResponse;

    const body = await request.json();
    const kind = body?.kind || "leaveType";
    await connectToDatabase();

    if (kind === "holiday") {
      const name = String(body?.name ?? "").trim();
      const date = String(body?.date ?? "").trim();
      if (!name || !date) {
        return NextResponse.json(
          { ok: false, error: "Holiday name and date are required." },
          { status: 400 }
        );
      }

      const applicableLocations =
        Array.isArray(body?.applicableLocations) && body.applicableLocations.length > 0
          ? body.applicableLocations
          : ["ALL"];
      const excludedLocations = Array.isArray(body?.excludedLocations)
        ? body.excludedLocations
        : [];

      const created = await Holiday.create({
        name,
        date,
        type: body?.type === "Optional" ? "Optional" : "Public",
        region: applicableLocations.join(", "),
        applicableLocations,
        excludedLocations,
      });

      return NextResponse.json({ ok: true, holiday: created.toJSON() }, { status: 201 });
    }

    const code = String(body?.code ?? "").trim().toUpperCase();
    const name = String(body?.name ?? "").trim();
    if (!code || !name) {
      return NextResponse.json(
        { ok: false, error: "Leave type code and name are required." },
        { status: 400 }
      );
    }

    const exists = await LeaveType.findOne({ code });
    if (exists) {
      return NextResponse.json(
        { ok: false, error: `Leave type code "${code}" already exists.` },
        { status: 409 }
      );
    }

    const created = await LeaveType.create({
      code,
      name,
      isPaid: body?.isPaid !== false,
      unit: body?.unit || "Full Day",
      annualQuota: Math.max(0, Number(body?.annualQuota) || 0),
      accrualType: body?.accrualType || "Upfront",
      carryForwardMax: Math.max(0, Number(body?.carryForwardMax) || 0),
      maxBalanceCap: Math.max(0, Number(body?.maxBalanceCap) || 0),
      negativeAllowed: Boolean(body?.negativeAllowed),
      sandwichRule: Boolean(body?.sandwichRule),
      requiresAttachmentAfterDays: Math.max(
        0,
        Number(body?.requiresAttachmentAfterDays) || 0
      ),
      active: body?.active !== false,
    });

    return NextResponse.json({ ok: true, leaveType: created.toJSON() }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : "Failed to create config." },
      { status: 500 }
    );
  }
}

export async function PUT(request) {
  try {
    const auth = await requireAdmin(request);
    if (auth.errorResponse) return auth.errorResponse;

    const body = await request.json();
    const kind = body?.kind || "leaveType";
    const id = body?.id;
    if (!id) {
      return NextResponse.json({ ok: false, error: "Record ID is required." }, { status: 400 });
    }

    await connectToDatabase();

    if (kind === "holiday") {
      const applicableLocations =
        Array.isArray(body?.applicableLocations) && body.applicableLocations.length > 0
          ? body.applicableLocations
          : ["ALL"];
      const excludedLocations = Array.isArray(body?.excludedLocations)
        ? body.excludedLocations
        : [];

      const updated = await Holiday.findByIdAndUpdate(
        id,
        {
          name: String(body?.name ?? "").trim(),
          date: String(body?.date ?? "").trim(),
          type: body?.type === "Optional" ? "Optional" : "Public",
          region: applicableLocations.join(", "),
          applicableLocations,
          excludedLocations,
        },
        { new: true }
      );
      if (!updated) {
        return NextResponse.json({ ok: false, error: "Holiday not found." }, { status: 404 });
      }
      return NextResponse.json({ ok: true, holiday: updated.toJSON() });
    }

    const updated = await LeaveType.findByIdAndUpdate(
      id,
      {
        code: String(body?.code ?? "").trim().toUpperCase(),
        name: String(body?.name ?? "").trim(),
        isPaid: Boolean(body?.isPaid),
        unit: body?.unit || "Full Day",
        annualQuota: Math.max(0, Number(body?.annualQuota) || 0),
        accrualType: body?.accrualType || "Upfront",
        carryForwardMax: Math.max(0, Number(body?.carryForwardMax) || 0),
        maxBalanceCap: Math.max(0, Number(body?.maxBalanceCap) || 0),
        negativeAllowed: Boolean(body?.negativeAllowed),
        sandwichRule: Boolean(body?.sandwichRule),
        requiresAttachmentAfterDays: Math.max(
          0,
          Number(body?.requiresAttachmentAfterDays) || 0
        ),
        active: body?.active !== false,
      },
      { new: true }
    );
    if (!updated) {
      return NextResponse.json({ ok: false, error: "Leave type not found." }, { status: 404 });
    }
    return NextResponse.json({ ok: true, leaveType: updated.toJSON() });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : "Failed to update config." },
      { status: 500 }
    );
  }
}

export async function DELETE(request) {
  try {
    const auth = await requireAdmin(request);
    if (auth.errorResponse) return auth.errorResponse;

    const { searchParams } = new URL(request.url);
    const kind = searchParams.get("kind") || "leaveType";
    const id = searchParams.get("id");
    if (!id) {
      return NextResponse.json({ ok: false, error: "Record ID is required." }, { status: 400 });
    }

    await connectToDatabase();
    if (kind === "holiday") {
      await Holiday.findByIdAndDelete(id);
    } else {
      await LeaveType.findByIdAndDelete(id);
    }
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : "Failed to delete config." },
      { status: 500 }
    );
  }
}
