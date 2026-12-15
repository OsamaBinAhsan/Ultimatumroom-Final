import { route, jsonBody, str, clientIp, EMAIL_RE } from "@/lib/api";
import { query, AppError, isUniqueViolation } from "@/lib/db";
import { rateLimit } from "@/lib/platform";
import { LEAD_MAGNETS } from "@/lib/leads";
import { sendNurtureStep } from "@/lib/email";

/** Lead-magnet opt-in: stores the subscriber, returns the PDF link, and starts the 3-part nurture sequence. */
export const POST = route(async (req) => {
  await rateLimit(`lead:${clientIp(req)}`, 8, 3600);
  const body = await jsonBody(req);
  const email = str(body.email, "Email", { max: 255 }).toLowerCase();
  if (!EMAIL_RE.test(email)) throw new AppError("Enter a valid email address.");
  if (body.consent !== true) throw new AppError("Please tick the box to agree to receive the guide and follow-up emails.");
  const magnet = LEAD_MAGNETS.find((m) => m.slug === body.magnet);
  if (!magnet) throw new AppError("Unknown guide.", 404);
  let isNew = true;
  try {
    await query(
      `INSERT INTO dbo.lead_subscribers (email, source_vertical, lead_magnet_slug, nurture_step, next_nurture_at)
       VALUES (@email, @vertical, @magnet, 0, GETUTCDATE())`,
      { email, vertical: magnet.vertical, magnet: magnet.slug },
    );
  } catch (err) {
    if (!isUniqueViolation(err)) throw err;
    isNew = false;
  }
  if (isNew) await sendNurtureStep(email).catch((e) => console.error("[leads] first email failed", e));
  return { ok: true, downloadUrl: magnet.file };
});
