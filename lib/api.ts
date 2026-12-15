import "server-only";
import { NextResponse } from "next/server";
import { AppError } from "./db";

type Handler<C> = (req: Request, ctx: C) => Promise<Response | object>;

/**
 * Wraps a route handler: same-origin check for writes, JSON responses,
 * and safe error messages (internal errors never leak to the browser).
 */
export function route<C = unknown>(handler: Handler<C>) {
  return async (req: Request, ctx: C) => {
    try {
      if (req.method !== "GET" && req.method !== "HEAD" && !isSameOrigin(req)) {
        throw new AppError("Cross-site request blocked.", 403);
      }
      const out = await handler(req, ctx);
      return out instanceof Response ? out : NextResponse.json(out);
    } catch (err) {
      if (err instanceof AppError) {
        return NextResponse.json({ ok: false, error: err.message }, { status: err.status });
      }
      console.error(`[api] ${req.method} ${new URL(req.url).pathname}`, err);
      return NextResponse.json({ ok: false, error: "Something went wrong. Please try again." }, { status: 500 });
    }
  };
}

function isSameOrigin(req: Request) {
  const origin = req.headers.get("origin");
  if (!origin) return true; // non-browser clients (cron) authenticate separately
  const host = req.headers.get("x-forwarded-host") || req.headers.get("host");
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

export async function jsonBody<T = Record<string, unknown>>(req: Request, maxBytes = 64_000): Promise<T> {
  const text = await req.text();
  if (text.length > maxBytes) throw new AppError("Request too large.", 413);
  try {
    return (text ? JSON.parse(text) : {}) as T;
  } catch {
    throw new AppError("Invalid JSON body.");
  }
}

export function str(v: unknown, name: string, { min = 1, max = 500 } = {}): string {
  if (typeof v !== "string") throw new AppError(`${name} is required.`);
  const s = v.trim();
  if (s.length < min || s.length > max) throw new AppError(`${name} must be ${min}–${max} characters.`);
  return s;
}

export function int(v: unknown, name: string, { min = 0, max = 2_000_000_000 } = {}): number {
  const n = typeof v === "string" ? Number(v) : v;
  if (typeof n !== "number" || !Number.isInteger(n) || n < min || n > max) throw new AppError(`${name} must be a whole number between ${min} and ${max}.`);
  return n;
}

export function clientIp(req: Request) {
  return (req.headers.get("x-forwarded-for") || "").split(",")[0].trim() || req.headers.get("x-real-ip") || "local";
}

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
