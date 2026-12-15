import { NextResponse } from "next/server";
import { isCronAuthorized } from "@/lib/cron";
import { processWeeklyPayouts } from "@/lib/payouts";
import { previousWeekId } from "@/lib/platform";

/** Runs right after Sunday 23:59:59 UTC (see vercel.json) and pays the week that just closed. */
export async function GET(req: Request) {
  if (!isCronAuthorized(req)) return NextResponse.json({ ok: false }, { status: 401 });
  try {
    return NextResponse.json({ ok: true, ...(await processWeeklyPayouts(previousWeekId(), "SYSTEM_CRON")) });
  } catch (err) {
    console.error("[cron:payouts]", err);
    return NextResponse.json({ ok: false, error: (err as Error).message }, { status: 500 });
  }
}
