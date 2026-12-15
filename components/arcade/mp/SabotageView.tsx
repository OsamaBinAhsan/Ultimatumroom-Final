"use client";
import { useEffect, useRef, useState } from "react";
import type { MpViewProps } from "./types";

interface Snap {
  you: string; phase: "PLAY" | "VOTE" | "DONE"; stability: number; timeLeft: number; role: "CREW" | "SABOTEUR" | "SPECTATOR"; alive: boolean;
  canCallVote: boolean; surgeIn: number | null; partners: string[];
  panels: { n: number; status: "ok" | "fault"; lastEvent: string; code: string | null }[];
  players: { id: string; name: string; alive: boolean; voted: boolean; saboteur?: boolean }[];
  vote: { caller: string; timer: number; mine: string | null } | null; feed: string[]; winner: string | null; reason: string;
}

export default function SabotageView({ snap, send, fx }: MpViewProps) {
  const s = snap as Snap;
  const [open, setOpen] = useState<number | null>(null);
  const [code, setCode] = useState("");
  const prevFeed = useRef(s.feed.length);
  const sab = s.role === "SABOTEUR";

  useEffect(() => {
    if (s.feed.length === prevFeed.current) return;
    const last = s.feed[s.feed.length - 1] ?? "";
    if (/surge|wrong/i.test(last)) { fx.sound("miss"); fx.shake(5); } else if (/stabilised/.test(last)) fx.sound("coin"); else fx.sound("tick");
    prevFeed.current = s.feed.length;
  }, [s.feed, fx]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key.toLowerCase() === "v" && (e.target as HTMLElement)?.tagName !== "INPUT" && s.canCallVote && s.phase === "PLAY") send({ kind: "callVote" }); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [s.canCallVote, s.phase, send]);

  const enter = (e: React.FormEvent) => {
    e.preventDefault();
    if (open === null || !/^\d{3}$/.test(code)) return;
    send({ kind: "enter", panel: open, code });
    setCode("");
    setOpen(null);
  };

  return (
    <div className="sab">
      <header className="sab-top">
        <div>
          <p className="kicker" style={{ color: sab ? "#ff3b5c" : "var(--accent)" }}>{s.alive ? (sab ? "You are a Saboteur" : "You are Crew") : "You were ejected (spectating)"}</p>
          {sab && s.partners.length > 0 && <p className="hud dim">Fellow saboteur: {s.partners.join(", ")}</p>}
        </div>
        <div className="sab-reactor" aria-label={`Reactor stability ${s.stability}%`}>
          <span className="hud">Reactor</span>
          <div className="sab-meter"><i style={{ width: `${s.stability}%`, background: s.stability < 30 ? "#ff3b5c" : s.stability < 60 ? "#eab308" : "var(--accent)" }} /></div>
          <span className="tabnum hud">{s.stability}% · {Math.floor(s.timeLeft / 60)}:{String(s.timeLeft % 60).padStart(2, "0")}</span>
        </div>
      </header>

      <div className="sab-main">
        <div className="sab-panels">
          {s.panels.map((p, i) => (
            <button key={p.n} type="button" className={`sab-panel ${p.status}${open === i ? " on" : ""}`} disabled={!s.alive || s.phase !== "PLAY"} onClick={() => { setOpen(open === i ? null : i); setCode(""); }}>
              <span className="hud">Panel {p.n}</span>
              <b className="tabnum">{p.code ?? "• • •"}</b>
              <small>{p.code ? "Only you can see this code" : p.status === "fault" ? `Fault: ${p.lastEvent}` : "Ask the crew for the code"}</small>
            </button>
          ))}
        </div>
        <aside className="sab-side">
          {open !== null && s.phase === "PLAY" && (
            <form className="sab-keypad" onSubmit={enter}>
              <label className="hud" htmlFor="sab-code">Override code for panel {open + 1}</label>
              <input id="sab-code" className="input code-input" inputMode="numeric" autoFocus maxLength={3} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))} />
              <div className="row" style={{ gap: 6 }}>
                <button className="btn btn-solid btn-sm" type="submit" disabled={code.length !== 3}>Enter</button>
                {sab && <button className="btn btn-sm" type="button" disabled={(s.surgeIn ?? 1) > 0} onClick={() => { send({ kind: "surge", panel: open }); setOpen(null); }}>{(s.surgeIn ?? 0) > 0 ? `Surge in ${s.surgeIn}s` : "Secret surge"}</button>}
              </div>
            </form>
          )}
          {s.vote ? (
            <div className="sab-vote">
              <p className="kicker">{s.vote.caller} called a vote · {s.vote.timer}s</p>
              {s.players.filter((p) => p.alive).map((p) => (
                <button key={p.id} type="button" className={`pill${s.vote!.mine === p.id ? " on" : ""}`} disabled={!s.alive} onClick={() => send({ kind: "vote", target: p.id })}>{p.name}{p.voted ? " ✓" : ""}</button>
              ))}
              <button type="button" className={`pill${s.vote.mine === "skip" ? " on" : ""}`} disabled={!s.alive} onClick={() => send({ kind: "vote", target: "skip" })}>Skip</button>
            </div>
          ) : (
            <button className="btn btn-sm" disabled={!s.canCallVote || s.phase !== "PLAY"} onClick={() => send({ kind: "callVote" })}>{s.canCallVote ? "Call a vote (V)" : "Vote used"}</button>
          )}
          <ul className="sab-feed" aria-live="polite">{s.feed.slice().reverse().map((f, i) => <li key={i}>{f}</li>)}</ul>
          <ul className="sab-roster">{s.players.map((p) => <li key={p.id} className={p.alive ? "" : "dim"}>{p.name}{p.saboteur === true ? " · saboteur" : p.saboteur === false ? " · crew" : ""}</li>)}</ul>
        </aside>
      </div>
      <p className="hud dim sab-tip">Use the room chat below to share codes. Saboteurs can lie. The full telemetry log is shown after the match.</p>
    </div>
  );
}
