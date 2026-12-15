import { HOME_HTML } from "@/lib/landing/home";

// The home page: a static HTML document built with the taste-skill kit (lib/landing/home.ts).
export const dynamic = "force-static";

export function GET() {
  return new Response(HOME_HTML, { headers: { "Content-Type": "text/html; charset=utf-8" } });
}
