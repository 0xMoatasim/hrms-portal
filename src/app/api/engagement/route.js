import { NextResponse } from "next/server";
import { requireAdmin, requireAuth } from "@/lib/auth";
import { connectToDatabase } from "@/lib/mongodb";
import EnpsResponse from "@/models/EnpsResponse";
import Kudos from "@/models/Kudos";
import Poll from "@/models/Poll";

export async function POST(request) {
  try {
    const body = await request.json();
    const kind = body?.kind;

    if (kind === "kudos") {
      const auth = await requireAuth(request);
      if (auth.errorResponse) return auth.errorResponse;

      await connectToDatabase();
      const created = await Kudos.create({
        userId: auth.user._id,
        fromName: auth.user.fullName,
        toName: String(body?.toName ?? "").trim(),
        badge: String(body?.badge ?? "Customer Champion"),
        points: Number(body?.points) || 100,
        message: String(body?.message ?? "").trim(),
      });
      return NextResponse.json({ ok: true, kudos: created.toJSON() }, { status: 201 });
    }

    if (kind === "enps") {
      const auth = await requireAuth(request);
      if (auth.errorResponse) return auth.errorResponse;

      await connectToDatabase();
      const created = await EnpsResponse.create({
        userId: auth.user._id,
        score: Math.min(10, Math.max(0, Number(body?.score) || 9)),
        comment: String(body?.comment ?? "").trim() || "Pulse submitted",
      });
      return NextResponse.json({ ok: true, enps: created.toJSON() }, { status: 201 });
    }

    if (kind === "poll") {
      const auth = await requireAdmin(request);
      if (auth.errorResponse) return auth.errorResponse;

      const question = String(body?.question ?? "").trim();
      const options = Array.isArray(body?.options)
        ? body.options.map((label) => ({ label: String(label).trim(), votes: 0 })).filter((o) => o.label)
        : [];
      if (!question || options.length < 2) {
        return NextResponse.json(
          { ok: false, error: "Provide a poll question and at least 2 options." },
          { status: 400 }
        );
      }

      await connectToDatabase();
      const created = await Poll.create({
        question,
        closesOn: String(body?.closesOn ?? new Date().toISOString().slice(0, 10)),
        options,
      });
      return NextResponse.json({ ok: true, poll: created.toJSON() }, { status: 201 });
    }

    return NextResponse.json({ ok: false, error: "Invalid engagement action." }, { status: 400 });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : "Engagement action failed." },
      { status: 500 }
    );
  }
}

export async function PATCH(request) {
  try {
    const body = await request.json();
    const kind = body?.kind;

    if (kind === "vote") {
      const auth = await requireAuth(request);
      if (auth.errorResponse) return auth.errorResponse;

      await connectToDatabase();
      const poll = await Poll.findById(body?.pollId);
      if (!poll) {
        return NextResponse.json({ ok: false, error: "Poll not found." }, { status: 404 });
      }
      if (poll.closed) {
        return NextResponse.json({ ok: false, error: "This poll is closed." }, { status: 400 });
      }

      const userIdStr = String(auth.user._id);
      if (!poll.voters.includes(userIdStr)) {
        poll.voters.push(userIdStr);
        const opt = poll.options.id(body?.optionId);
        if (opt) {
          opt.votes += 1;
        }
        await poll.save();
      }
      return NextResponse.json({ ok: true, poll: poll.toJSON() });
    }

    if (kind === "closePoll") {
      const auth = await requireAdmin(request);
      if (auth.errorResponse) return auth.errorResponse;

      await connectToDatabase();
      const poll = await Poll.findByIdAndUpdate(
        body?.pollId,
        { closed: true },
        { new: true }
      );
      if (!poll) {
        return NextResponse.json({ ok: false, error: "Poll not found." }, { status: 404 });
      }
      return NextResponse.json({ ok: true, poll: poll.toJSON() });
    }

    return NextResponse.json({ ok: false, error: "Invalid update action." }, { status: 400 });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : "Failed to update poll." },
      { status: 500 }
    );
  }
}
