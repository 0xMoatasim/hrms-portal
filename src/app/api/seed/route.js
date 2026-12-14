import { NextResponse } from "next/server";
import { ensureSeeded } from "@/lib/seedData";

export async function POST() {
  try {
    const result = await ensureSeeded();
    return NextResponse.json({ ok: true, ...result });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : "Seed failed." },
      { status: 500 }
    );
  }
}

export async function GET() {
  try {
    const result = await ensureSeeded();
    return NextResponse.json({ ok: true, ...result });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : "Seed failed." },
      { status: 500 }
    );
  }
}
