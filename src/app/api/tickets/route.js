import { NextResponse } from "next/server";
import { requireAdmin, requireAuth } from "@/lib/auth";
import { connectToDatabase } from "@/lib/mongodb";
import SupportTicket from "@/models/SupportTicket";

const SLA_BY_PRIORITY = { Low: 48, Medium: 24, High: 8, Urgent: 2 };

export async function POST(request) {
  try {
    const auth = await requireAuth(request);
    if (auth.errorResponse) return auth.errorResponse;

    const body = await request.json();
    const subject = String(body?.subject ?? "").trim();
    const description = String(body?.description ?? "").trim();
    const department = String(body?.department ?? "HR");
    const priority = String(body?.priority ?? "Medium");

    if (subject.length < 4 || description.length < 6) {
      return NextResponse.json(
        { ok: false, error: "Enter a clear subject and description." },
        { status: 400 }
      );
    }

    const prefix = department === "Finance" ? "FIN" : department;
    await connectToDatabase();
    const created = await SupportTicket.create({
      userId: auth.user._id,
      employeeName: auth.user.fullName,
      ticketNumber: `${prefix}-${Math.floor(1000 + Math.random() * 8999)}`,
      department,
      subject,
      description,
      priority,
      slaHours: SLA_BY_PRIORITY[priority] ?? 24,
      status: "Open",
      comments: [],
    });

    return NextResponse.json({ ok: true, ticket: created.toJSON() }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : "Failed to raise ticket." },
      { status: 500 }
    );
  }
}

export async function PATCH(request) {
  try {
    const body = await request.json();
    const action = body?.action;

    if (action === "status") {
      const auth = await requireAdmin(request);
      if (auth.errorResponse) return auth.errorResponse;

      await connectToDatabase();
      const updated = await SupportTicket.findByIdAndUpdate(
        body?.ticketId,
        { status: body?.status },
        { new: true }
      );
      if (!updated) {
        return NextResponse.json({ ok: false, error: "Ticket not found." }, { status: 404 });
      }
      return NextResponse.json({ ok: true, ticket: updated.toJSON() });
    }

    if (action === "comment") {
      const auth = await requireAuth(request);
      if (auth.errorResponse) return auth.errorResponse;

      await connectToDatabase();
      const ticket = await SupportTicket.findById(body?.ticketId);
      if (!ticket) {
        return NextResponse.json({ ok: false, error: "Ticket not found." }, { status: 404 });
      }

      if (auth.user.role !== "admin" && String(ticket.userId) !== String(auth.user._id)) {
        return NextResponse.json({ ok: false, error: "Forbidden." }, { status: 403 });
      }

      ticket.comments.push({
        author:
          auth.user.role === "admin"
            ? `${auth.user.fullName} (Support Desk)`
            : auth.user.fullName,
        authorRole: auth.user.role,
        body: String(body?.body ?? "").trim(),
        createdAt: new Date().toISOString(),
      });
      await ticket.save();
      return NextResponse.json({ ok: true, ticket: ticket.toJSON() });
    }

    return NextResponse.json({ ok: false, error: "Invalid ticket action." }, { status: 400 });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : "Failed to update ticket." },
      { status: 500 }
    );
  }
}
