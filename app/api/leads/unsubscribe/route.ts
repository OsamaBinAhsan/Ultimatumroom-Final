import { NextResponse } from "next/server";
import { query } from "@/lib/db";

export async function GET(req: Request) {
  const token = new URL(req.url).searchParams.get("token") || "";
  if (/^[0-9A-Fa-f]{32}$/.test(token)) {
    await query(`UPDATE dbo.lead_subscribers SET unsubscribed_at = GETUTCDATE(), next_nurture_at = NULL WHERE unsubscribe_token = @token`, { token });
  }
  return NextResponse.redirect(new URL("/?unsubscribed=1", req.url));
}
