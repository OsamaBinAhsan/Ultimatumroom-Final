import { route, jsonBody, str } from "@/lib/api";
import { requireRole } from "@/lib/auth";
import { processWeeklyPayouts } from "@/lib/payouts";
import { audit, previousWeekId } from "@/lib/platform";

/** 1-click payout trigger (SUPER_ADMIN). Safe to click twice: a paid week is skipped. */
export const POST = route(async (req) => {
  const user = await requireRole("SUPER_ADMIN");
  const body = await jsonBody(req);
  const week = body.week ? str(body.week, "week", { max: 10 }) : previousWeekId();
  const result = await processWeeklyPayouts(week, `admin:${user.username}`);
  await audit(user.id, "PAYOUT_TRIGGER", result);
  return { ok: true, ...result };
});
