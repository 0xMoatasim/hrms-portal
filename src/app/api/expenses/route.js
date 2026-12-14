import { NextResponse } from "next/server";
import { requireAdmin, requireAuth } from "@/lib/auth";
import { evaluateExpensePolicy } from "@/lib/hrmsStore";
import { connectToDatabase } from "@/lib/mongodb";
import ExpenseClaim from "@/models/ExpenseClaim";

export async function POST(request) {
  try {
    const auth = await requireAuth(request);
    if (auth.errorResponse) return auth.errorResponse;

    const body = await request.json();
    const amount = Number(body?.amount) || 0;
    const category = String(body?.category ?? "Meals");
    if (!String(body?.title ?? "").trim() || !String(body?.merchant ?? "").trim() || amount <= 0) {
      return NextResponse.json(
        { ok: false, error: "Title, merchant, and a positive amount are required." },
        { status: 400 }
      );
    }

    const policyCheck = evaluateExpensePolicy(
      category,
      amount,
      Boolean(body?.receiptName)
    );

    await connectToDatabase();
    const created = await ExpenseClaim.create({
      userId: auth.user._id,
      employeeName: auth.user.fullName,
      title: String(body.title).trim(),
      category,
      amount,
      expenseDate: String(body?.expenseDate ?? new Date().toISOString().slice(0, 10)),
      merchant: String(body.merchant).trim(),
      receiptName: body?.receiptName ?? null,
      receiptDataUrl: body?.receiptDataUrl ?? null,
      policyCheck,
      status: "Pending",
    });

    return NextResponse.json({ ok: true, claim: created.toJSON() }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : "Failed to submit claim." },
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
    const updated = await ExpenseClaim.findByIdAndUpdate(
      body?.id,
      { status: body.status },
      { new: true }
    );
    if (!updated) {
      return NextResponse.json({ ok: false, error: "Expense claim not found." }, { status: 404 });
    }
    return NextResponse.json({ ok: true, claim: updated.toJSON() });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : "Failed to update claim." },
      { status: 500 }
    );
  }
}
