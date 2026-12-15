"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { io, type Socket } from "socket.io-client";

export interface LobbyPlayer { id: string; username: string; ready: boolean; connected: boolean; isGuest: boolean }
export interface ResultRow { userId: string; username: string; score: number; line: string; won: boolean; coins: number; rank: number | null; newBest: boolean; note?: string }
export interface Results { rows: ResultRow[]; summary: unknown }
export interface RoomState { code: string; slug: string; title: string; hostId: string; phase: "LOBBY" | "PLAYING" | "RESULTS"; minPlayers: number; maxPlayers: number; players: LobbyPlayer[]; results: Results | null }
export interface ChatLine { from: string; userId: string; text: string; at: number }

async function fetchTicket() {
  const r = await fetch("/api/arcade/ticket", { method: "POST", headers: { "content-type": "application/json" }, body: "{}" });
  const j = await r.json();
  if (!j.ok) throw new Error(j.error || "Couldn't reach the game server.");
  return j as { ticket: string; url: string; player: { id: string; username: string; isGuest: boolean } };
}

/** Connects to the realtime server and tracks one room. */
export function useRoom(slug: string) {
  const sock = useRef<Socket | null>(null);
  const codeRef = useRef<string | null>(null);
  const [me, setMe] = useState<{ id: string; username: string; isGuest: boolean } | null>(null);
  const [status, setStatus] = useState<"idle" | "connecting" | "online" | "offline">("idle");
  const [room, setRoom] = useState<RoomState | null>(null);
  const [snap, setSnap] = useState<unknown>(null);
  const [chat, setChat] = useState<ChatLine[]>([]);
  const [error, setError] = useState<string | null>(null);

  const connect = useCallback(async () => {
    if (sock.current) return sock.current;
    setStatus("connecting");
    const first = await fetchTicket();
    setMe(first.player);
    let fresh: string | null = first.ticket;
    const s = io(first.url, {
      transports: ["websocket", "polling"],
      // A ticket lasts 2 minutes, so reconnects fetch a new one.
      auth: (cb) => {
        if (fresh) { const t = fresh; fresh = null; cb({ ticket: t }); return; }
        fetchTicket().then((t) => cb({ ticket: t.ticket })).catch(() => cb({ ticket: "" }));
      },
    });
    sock.current = s;
    s.on("connect", () => {
      setStatus("online");
      setError(null);
      if (codeRef.current) s.emit("room:join", { code: codeRef.current }, () => {});
    });
    s.on("disconnect", () => setStatus("offline"));
    s.on("connect_error", () => { setStatus("offline"); setError("Can't reach the game server. Retrying…"); });
    s.on("room:state", (st: RoomState) => { setRoom(st); if (st.phase !== "PLAYING") setSnap(null); });
    s.on("game:state", (g: unknown) => setSnap(g));
    s.on("chat", (c: ChatLine) => setChat((prev) => [...prev.slice(-60), c]));
    await new Promise<void>((resolve) => { if (s.connected) resolve(); else s.once("connect", () => resolve()); setTimeout(resolve, 6000); });
    return s;
  }, []);

  useEffect(() => () => { sock.current?.emit("room:leave"); sock.current?.disconnect(); sock.current = null; }, []);

  const call = useCallback(async (event: string, data: unknown) => {
    const s = await connect();
    return new Promise<{ ok: boolean; error?: string; code?: string; slug?: string }>((resolve) => {
      const t = setTimeout(() => resolve({ ok: false, error: "The game server didn't answer." }), 8000);
      s.emit(event, data, (r: { ok: boolean; error?: string; code?: string }) => { clearTimeout(t); resolve(r); });
    });
  }, [connect]);

  const create = useCallback(async () => {
    setError(null);
    try {
      const r = await call("room:create", { slug });
      if (!r.ok) setError(r.error ?? "Couldn't create a room.");
      else codeRef.current = r.code ?? null;
      return r;
    } catch (e) { setError((e as Error).message); return { ok: false }; }
  }, [call, slug]);

  const join = useCallback(async (code: string) => {
    setError(null);
    try {
      const r = await call("room:join", { code, slug });
      if (!r.ok) setError(r.error ?? "Couldn't join.");
      else codeRef.current = r.code ?? null;
      return r;
    } catch (e) { setError((e as Error).message); return { ok: false }; }
  }, [call, slug]);

  const start = useCallback(async () => {
    const r = await call("room:start", {});
    if (!r.ok) setError(r.error ?? "Couldn't start.");
  }, [call]);

  const leave = useCallback(() => {
    sock.current?.emit("room:leave");
    codeRef.current = null;
    setRoom(null);
    setSnap(null);
    setChat([]);
  }, []);

  const lookup = useCallback(async (code: string) => {
    setError(null);
    try {
      const r = await call("room:lookup", { code });
      if (!r.ok) setError(r.error ?? "No room with that code.");
      return r;
    } catch (e) { setError((e as Error).message); return { ok: false as const }; }
  }, [call]);

  const ready = useCallback((v: boolean) => sock.current?.emit("room:ready", { ready: v }), []);
  const send = useCallback((input: unknown) => sock.current?.emit("game:input", input), []);
  const say = useCallback((text: string) => sock.current?.emit("chat", { text }), []);

  return { me, status, room, snap, chat, error, setError, create, join, lookup, start, leave, ready, send, say };
}
