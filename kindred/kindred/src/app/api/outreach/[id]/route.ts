import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getUserId } from "@/lib/auth";
import { addDays, nextBusinessSlot } from "@/lib/utils";
import { isPastChat, sendInitial, sendPreview, sendThanks } from "@/lib/outreach";

/**
 * PATCH body: { action, ...fields }
 * save | test_copy | send_now | schedule | switch_email | mark_replied | start_followup | mark_booked | cancel_booking | mark_completed | send_thanks | unschedule | update_tracking
 */
export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  const userId = await getUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const o = await prisma.outreach.findFirst({ where: { id: params.id, userId } });
  if (!o) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const b = await req.json();
  const upd = (data: object) => prisma.outreach.update({ where: { id: o.id }, data });
  const now = new Date();

  // Persist edits made in the draft editor with every action that uses them.
  const edits: Record<string, string> = {};
  for (const k of ["subject", "body", "signature", "toEmail"]) if (typeof b[k] === "string") edits[k] = b[k];
  if (Object.keys(edits).length && ["DRAFTED", "SCHEDULED", "NEW", "BOUNCED"].includes(o.status)) await upd(edits);

  switch (b.action) {
    case "save":
      return NextResponse.json(await upd({ status: o.status === "NEW" ? "DRAFTED" : o.status }));
    case "test_copy": {
      const r = await sendPreview(o.id);
      return NextResponse.json(r, { status: r.ok ? 200 : 502 });
    }
    case "send_now": {
      const r = await sendInitial(o.id);
      return NextResponse.json(r, { status: r.ok ? 200 : 502 });
    }
    case "schedule": {
      if (await isPastChat(userId, o.personId)) return NextResponse.json({ error: "You already contacted this person." }, { status: 409 });
      const when = new Date(b.scheduledAt);
      if (isNaN(+when) || when < now) return NextResponse.json({ error: "Pick a time in the future." }, { status: 400 });
      const snapped = nextBusinessSlot(when); // keep sends inside Mon-Fri business hours
      const row = await upd({ status: "SCHEDULED", scheduledAt: snapped });
      return NextResponse.json({ ...row, snapped: +snapped !== +when });
    }
    case "unschedule":
      return NextResponse.json(await upd({ status: "DRAFTED", scheduledAt: null }));
    case "switch_email": {
      if (!/^\S+@\S+\.\S+$/.test(b.toEmail ?? "")) return NextResponse.json({ error: "Enter a valid email." }, { status: 400 });
      await upd({ toEmail: b.toEmail, bounceReason: null });
      const r = await sendInitial(o.id); // retry immediately on the alternate address
      return NextResponse.json(r, { status: r.ok ? 200 : 502 });
    }
    case "mark_replied":
      return NextResponse.json(await upd({ repliedAt: now, nextFollowUpAt: null, status: "REPLIED" }));
    case "start_followup": // manual follow-up marker; the day 7/14/21 cron continues from here
      return NextResponse.json(await upd({ status: "FOLLOWUP_ACTIVE" }));
    case "update_tracking":
      return NextResponse.json(await upd({ notes: String(b.notes ?? "").slice(0, 2000), nextStep: String(b.nextStep ?? "").slice(0, 200) }));
    case "mark_booked":
      return NextResponse.json(await upd({ status: "BOOKED", bookedAt: now, nextFollowUpAt: null }));
    case "cancel_booking": // reset the cadence: day 7 / 14 / 21 start again from now
      return NextResponse.json(await upd({
        status: "FOLLOWUP_ACTIVE", bookedAt: null, repliedAt: null, followUpsSent: 0, cycleStartAt: now, nextFollowUpAt: nextBusinessSlot(addDays(now, 7)),
      }));
    case "mark_completed":
      return NextResponse.json(await upd({ status: "COMPLETED", nextFollowUpAt: null }));
    case "send_thanks": {
      const r = await sendThanks(o.id);
      return NextResponse.json(r, { status: r.ok ? 200 : 502 });
    }
    default:
      return NextResponse.json({ error: "Unknown action" }, { status: 400 });
  }
}

export async function DELETE(_: Request, { params }: { params: { id: string } }) {
  const userId = await getUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  await prisma.outreach.deleteMany({ where: { id: params.id, userId } });
  return NextResponse.json({ ok: true });
}
