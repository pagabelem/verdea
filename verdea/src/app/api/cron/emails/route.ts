import { NextResponse } from "next/server";
import { processPending } from "@/lib/email";
import { maybeSendDeadlineReminder } from "@/lib/notify";

// Appelée chaque jour par Vercel Cron (voir vercel.json) avec l'en-tête Authorization: Bearer <CRON_SECRET>
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const reminder = await maybeSendDeadlineReminder();
  const processed = await processPending(50);
  return NextResponse.json({ ok: true, reminder, processed });
}
