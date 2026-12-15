import { route, jsonBody, str, clientIp, EMAIL_RE } from "@/lib/api";
import { query, AppError } from "@/lib/db";
import { rateLimit } from "@/lib/platform";

const TOPICS = ["advertising", "sponsorship", "press", "partnership", "reader", "other"];

export const POST = route(async (req) => {
  await rateLimit(`contact:${clientIp(req)}`, 5, 3600);
  const body = await jsonBody(req);
  if (typeof body.website === "string" && body.website) return { ok: true }; // honeypot
  const name = str(body.name, "Name", { max: 120 });
  const email = str(body.email, "Email", { max: 255 });
  if (!EMAIL_RE.test(email)) throw new AppError("Enter a valid email address.");
  const topic = str(body.topic, "Topic", { max: 40 });
  if (!TOPICS.includes(topic)) throw new AppError("Pick a topic.");
  const message = str(body.message, "Message", { min: 10, max: 4000 });
  const company = typeof body.company === "string" ? body.company.trim().slice(0, 150) : null;
  await query(`INSERT INTO dbo.contact_inquiries (name, email, company, topic, message) VALUES (@name, @email, @company, @topic, @message)`, { name, email, company, topic, message });
  return { ok: true };
});
