import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { connectToDatabase } from "@/lib/mongodb";
import Holiday from "@/models/Holiday";

export async function POST(request) {
  try {
    const auth = await requireAdmin(request);
    if (auth.errorResponse) return auth.errorResponse;

    const body = await request.json();
    const name = String(body?.name ?? "").trim();
    const date = String(body?.date ?? "").trim();
    const type = body?.type === "Optional" ? "Optional" : "Public";
    const region = String(body?.region ?? "India").trim();

    if (!name || !date) {
      return NextResponse.json(
        { ok: false, error: "Holiday name and date are required." },
        { status: 400 }
      );
    }

    await connectToDatabase();
    const created = await Holiday.create({ name, date, type, region });
    return NextResponse.json({ ok: true, holiday: created.toJSON() }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : "Failed to add holiday." },
      { status: 500 }
    );
  }
}

export async function DELETE(request) {
  try {
    const auth = await requireAdmin(request);
    if (auth.errorResponse) return auth.errorResponse;

    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");
    if (!id) {
      return NextResponse.json({ ok: false, error: "Holiday ID is required." }, { status: 400 });
    }

    await connectToDatabase();
    await Holiday.findByIdAndDelete(id);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : "Failed to remove holiday." },
      { status: 500 }
    );
  }
}
