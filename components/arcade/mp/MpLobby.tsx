"use client";
import { useState } from "react";
import type { useRoom } from "../useRoom";
import type { WrapperGame } from "../GameWrapper";

type Api = ReturnType<typeof useRoom>;

export default function MpLobby({ game, api }: { game: WrapperGame; api: Api }) {
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const room = api.room;
  const me = api.me;

  if (!room) {
    return (
      <div className="gw-card lobby">
        <p className="kicker">{game.minPlayers === game.maxPlayers ? `${game.maxPlayers} players` : `${game.minPlayers}–${game.maxPlayers} players`}</p>
        <h2 className="display display-m">{game.title}</h2>
        <button className="btn btn-solid" disabled={busy} onClick={async () => { setBusy(true); await api.create(); setBusy(false); }}>Create a room</button>
        <form className="lobby-join" onSubmit={async (e) => { e.preventDefault(); if (code.length !== 4) return; setBusy(true); await api.join(code); setBusy(false); }}>
          <label className="sr-only" htmlFor="room-code">Room code</label>
          <input id="room-code" className="input code-input" value={code} maxLength={4} placeholder="CODE" autoComplete="off" spellCheck={false}
            onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-HJ-NP-Z2-9]/g, ""))} />
          <button className="btn" disabled={busy || code.length !== 4} type="submit">Join</button>
        </form>
        {api.error && <p className="form-error">{api.error}</p>}
        <p className="hud dim">Room codes are 4 characters and never use 0, O, 1 or I.</p>
      </div>
    );
  }

  const isHost = me?.id === room.hostId;
  const mine = room.players.find((p) => p.id === me?.id);
  const present = room.players.filter((p) => p.connected);
  const everyoneReady = present.every((p) => p.id === room.hostId || p.ready);
  const enough = present.length >= room.minPlayers;
  const link = typeof window !== "undefined" ? `${window.location.origin}/arcade/${room.slug}?room=${room.code}` : "";

  return (
    <div className="gw-card lobby lobby-room">
      <div className="lobby-head">
        <div>
          <p className="kicker">Room code</p>
          <p className="lobby-code tabnum" aria-label={`Room code ${room.code.split("").join(" ")}`}>{room.code}</p>
        </div>
        <button className="btn btn-sm" onClick={async () => { try { await navigator.clipboard.writeText(link); setCopied(true); setTimeout(() => setCopied(false), 1500); } catch { /* ignore */ } }}>{copied ? "Link copied" : "Copy invite link"}</button>
      </div>

      {room.results && <ResultsTable results={room.results} meId={me?.id} />}

      <ul className="lobby-players">
        {room.players.map((p) => (
          <li key={p.id} className={p.connected ? "" : "dim"}>
            <span>{p.username}{p.id === room.hostId ? " · host" : ""}{p.id === me?.id ? " (you)" : ""}</span>
            <span className="hud" style={{ color: p.ready || p.id === room.hostId ? "var(--accent)" : undefined }}>{!p.connected ? "reconnecting" : p.id === room.hostId ? "host" : p.ready ? "ready" : "not ready"}</span>
          </li>
        ))}
        {Array.from({ length: Math.max(0, room.minPlayers - room.players.length) }).map((_, i) => <li key={`empty-${i}`} className="dim"><span>Waiting for a player…</span></li>)}
      </ul>

      <div className="row" style={{ gap: 8, justifyContent: "center", flexWrap: "wrap" }}>
        {!isHost && mine && <button className="btn btn-solid" onClick={() => api.ready(!mine.ready)}>{mine.ready ? "Not ready" : "Ready up"}</button>}
        {isHost && <button className="btn btn-solid" disabled={!enough || !everyoneReady} onClick={() => api.start()}>{room.results ? "Rematch" : "Start match"}</button>}
        <button className="btn" onClick={api.leave}>Leave</button>
      </div>
      <p className="hud dim">
        {!enough ? `Need ${room.minPlayers - present.length} more player${room.minPlayers - present.length === 1 ? "" : "s"}.` : !everyoneReady ? "Waiting for everyone to ready up." : isHost ? "Everyone's ready." : "Waiting for the host to start."}
        {api.status === "offline" ? " · Reconnecting…" : ""}
      </p>
      {api.error && <p className="form-error">{api.error}</p>}
    </div>
  );
}

function ResultsTable({ results, meId }: { results: NonNullable<Api["room"]>["results"] & object; meId?: string }) {
  const summary = results.summary as { log?: string[]; telemetry?: { t: number; who: string; panel: number; action: string; ok: boolean }[]; reason?: string; winner?: string } | null;
  return (
    <div className="lobby-results">
      <p className="kicker">Last match{summary?.reason ? ` · ${summary.reason}` : ""}</p>
      <table className="table">
        <thead><tr><th>Player</th><th>Result</th><th className="num">Score</th><th className="num">Coins</th><th className="num">Rank</th></tr></thead>
        <tbody>
          {results.rows.map((r) => (
            <tr key={r.userId} className={r.userId === meId ? "me" : undefined}>
              <td>{r.username}{r.newBest ? " ★" : ""}</td><td>{r.line}{r.note ? <span className="hud dim" style={{ display: "block" }}>{r.note}</span> : null}</td>
              <td className="num tabnum">{r.score.toLocaleString("en-US")}</td><td className="num tabnum">◎ {r.coins}</td><td className="num tabnum">{r.rank ? `#${r.rank}` : "–"}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {summary?.telemetry && summary.telemetry.length > 0 && (
        <details className="lobby-log"><summary className="hud">Telemetry log ({summary.telemetry.length} entries)</summary>
          <ol>{summary.telemetry.map((t, i) => <li key={i} className={t.ok ? "" : "bad"}><span className="tabnum">{String(Math.floor(t.t / 60))}:{String(t.t % 60).padStart(2, "0")}</span> {t.who} · panel {t.panel} · {t.action}{t.ok ? " ✓" : " ✗"}</li>)}</ol>
        </details>
      )}
      {summary?.log && summary.log.length > 0 && (
        <details className="lobby-log"><summary className="hud">Match log</summary><ol>{summary.log.map((l, i) => <li key={i}>{l}</li>)}</ol></details>
      )}
    </div>
  );
}
