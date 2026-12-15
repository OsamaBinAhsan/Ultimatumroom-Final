import { NextResponse } from "next/server";
import { isCronAuthorized } from "@/lib/cron";
import { runNurtureQueue } from "@/lib/email";

export async function GET(req: Request) {
  if (!isCronAuthorized(req)) return NextResponse.json({ ok: false }, { status: 401 });
  return NextResponse.json({ ok: true, sent: await runNurtureQueue() });
}
