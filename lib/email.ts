import { query, queryOne, execute } from "./db";
import { LEAD_MAGNETS } from "./leads";

const NURTURE_DELAYS_DAYS = [0, 2, 5];

/**
 * Sends one email. Uses Resend's HTTP API when RESEND_API_KEY and EMAIL_FROM are
 * set; otherwise logs to the server console (local development).
 */
export async function sendEmail(to: string, subject: string, text: string) {
  const key = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;
  if (!key || !from) {
    console.info(`[email:dev] to=${to} subject="${subject}"\n${text}`);
    return;
  }
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from, to: [to], subject, text }),
  });
  if (!res.ok) throw new Error(`Email provider returned ${res.status}`);
}

function siteUrl() {
  return (process.env.SITE_URL || "http://localhost:3000").replace(/\/$/, "");
}

/** Sends the subscriber's next nurture email (if due) and schedules the one after. */
export async function sendNurtureStep(email: string) {
  const sub = await queryOne<{ id: number; lead_magnet_slug: string; nurture_step: number; unsubscribe_token: string; unsubscribed_at: Date | null }>(
    `SELECT id, lead_magnet_slug, nurture_step, unsubscribe_token, unsubscribed_at FROM lead_subscribers WHERE email = @email`,
    { email },
  );
  if (!sub || sub.unsubscribed_at) return;
  const magnet = LEAD_MAGNETS.find((m) => m.slug === sub.lead_magnet_slug);
  const step = magnet?.nurture[sub.nurture_step];
  if (!magnet || !step) return;
  // Claim the step first so two workers can't send the same email.
  const claimed = await execute(
    `UPDATE lead_subscribers SET nurture_step = nurture_step + 1,
            next_nurture_at = CASE WHEN nurture_step + 1 < @total THEN (UTC_TIMESTAMP(3) + INTERVAL @delay DAY) ELSE NULL END
      WHERE id = @id AND nurture_step = @step`,
    { id: sub.id, step: sub.nurture_step, total: magnet.nurture.length, delay: (NURTURE_DELAYS_DAYS[sub.nurture_step + 1] ?? 0) - (NURTURE_DELAYS_DAYS[sub.nurture_step] ?? 0) },
  );
  if (claimed.affectedRows === 0) return;
  const body =
    step.body.replace("{{download}}", `${siteUrl()}${magnet.file}`) +
    `\n\n—\nUltimatumRoom · You're getting this because you downloaded "${magnet.title}".\nUnsubscribe: ${siteUrl()}/api/leads/unsubscribe?token=${sub.unsubscribe_token}`;
  await sendEmail(email, step.subject, body);
}

/** Cron worker: sends every nurture email that is due. */
export async function runNurtureQueue(limit = 200) {
  const due = await query<{ email: string }>(
    `SELECT email FROM lead_subscribers WHERE unsubscribed_at IS NULL AND next_nurture_at IS NOT NULL AND next_nurture_at <= UTC_TIMESTAMP(3) ORDER BY next_nurture_at LIMIT @limit`,
    { limit: Math.max(1, Math.floor(limit)) },
  );
  let sent = 0;
  for (const d of due) {
    try {
      await sendNurtureStep(d.email);
      sent++;
    } catch (e) {
      console.error("[nurture]", e);
    }
  }
  return sent;
}
