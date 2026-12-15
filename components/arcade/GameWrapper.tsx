"use client";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import type { EquippedLoadout, GameFx, ScoreSubmissionResponse, TouchInput } from "@/lib/types/arcade";
import { sfx, setMuted, isMuted } from "@/lib/audio";
import { refreshWallet } from "@/components/layout/WalletHud";
import { SOLO_GAMES, MP_GAMES } from "./GameRegistry";
import TouchControls from "./TouchControls";
import { useRoom } from "./useRoom";
import MpLobby from "./mp/MpLobby";

export interface WrapperGame {
  id: string; slug: string; title: string; tier: "SOLO" | "MULTIPLAYER"; aspectRatio: "16:9" | "4:3" | "1:1";
  minPlayers: number; maxPlayers: number; accent: string; controls: { action: string; keys: string; touch: string }[];
}
export interface BoardRow { rank: number; username: string; score: number }
export interface SlotChoice { slot: string; label: string; equipped: string | null; owned: { id: string; name: string }[] }

type Phase = "READY" | "STARTING" | "COUNTDOWN" | "PLAYING" | "SUBMITTING" | "RESULTS" | "ERROR";

const RATIO: Record<WrapperGame["aspectRatio"], string> = { "16:9": "16 / 9", "4:3": "4 / 3", "1:1": "1 / 1" };

export default function GameWrapper({ game, board, slots, loggedIn, initialLoadout }: { game: WrapperGame; board: BoardRow[]; slots: SlotChoice[]; loggedIn: boolean; initialLoadout: EquippedLoadout }) {
  const [phase, setPhase] = useState<Phase>("READY");
  const [count, setCount] = useState(3);
  const [run, setRun] = useState<{ runId: string; seed: number; loadout: EquippedLoadout } | null>(null);
  const [result, setResult] = useState<(ScoreSubmissionResponse & { isGuest?: boolean }) | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [drawer, setDrawer] = useState<"loadout" | "board" | null>(null);
  const [muted, setMute] = useState(false);
  const [coarse, setCoarse] = useState(false);
  const [touchTick, setTouchTick] = useState(0);
  const touchRef = useRef<TouchInput>({ x: 0, y: 0, a: false, b: false, lanes: [false, false, false, false] });
  const stage = useRef<HTMLDivElement>(null);
  const shakeRef = useRef({ amount: 0, raf: 0 });
  const isSolo = game.tier === "SOLO";
  const loadout = run?.loadout ?? initialLoadout;
  const preset = loadout.audioTheme?.proceduralPreset ?? "RETRO_8BIT";
  const shakeMul = loadout.actionJuice?.shakeMultiplier ?? 1;
  const roomApi = useRoom(game.slug);
  const params = useSearchParams();

  useEffect(() => {
    const mq = window.matchMedia("(pointer: coarse)");
    const on = () => setCoarse(mq.matches);
    const first = setTimeout(() => { setMute(isMuted()); on(); }, 0);
    mq.addEventListener("change", on);
    return () => { clearTimeout(first); mq.removeEventListener("change", on); };
  }, []);

  // Join links: /arcade/<slug>?room=ABCD
  const autoJoined = useRef(false);
  useEffect(() => {
    const code = params.get("room");
    if (!isSolo && code && !autoJoined.current) { autoJoined.current = true; void roomApi.join(code); }
  }, [params, isSolo, roomApi]);

  const fx: GameFx = useMemo(() => ({
    shake: (strength: number) => {
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      const s = shakeRef.current;
      s.amount = Math.min(24, s.amount + strength * shakeMul);
      if (s.raf) return;
      const step = () => {
        s.amount *= 0.86;
        if (stage.current) stage.current.style.transform = s.amount > 0.4 ? `translate(${(Math.random() - 0.5) * s.amount}px, ${(Math.random() - 0.5) * s.amount}px)` : "";
        s.raf = s.amount > 0.4 ? requestAnimationFrame(step) : 0;
      };
      s.raf = requestAnimationFrame(step);
    },
    sound: (name, intensity = 1) => { sfx(name, preset, intensity); },
  }), [preset, shakeMul]);

  /* ---------------- solo flow ---------------- */
  async function play() {
    sfx("click");
    setError(null);
    setResult(null);
    setPhase("STARTING");
    try {
      const res = await fetch("/api/arcade/runs", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ slug: game.slug }) });
      const j = await res.json();
      if (!j.ok) throw new Error(j.error || "Couldn't start a run.");
      setRun({ runId: j.runId, seed: j.seed, loadout: j.loadout ?? {} });
      setCount(3);
      setPhase("COUNTDOWN");
    } catch (e) {
      setError((e as Error).message);
      setPhase("ERROR");
    }
  }

  useEffect(() => {
    if (phase !== "COUNTDOWN") return;
    sfx(count === 0 ? "go" : "tick", preset);
    const t = setTimeout(() => { if (count === 0) setPhase("PLAYING"); else setCount((c) => c - 1); }, count === 0 ? 350 : 700);
    return () => clearTimeout(t);
  }, [phase, count, preset]);

  const submit = useCallback(async (inputs: number[]) => {
    if (!run) return;
    setPhase("SUBMITTING");
    try {
      const res = await fetch("/api/arcade/score", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ runId: run.runId, inputs }) });
      const j = await res.json();
      if (!j.ok) throw new Error(j.error || "Score couldn't be saved.");
      setResult(j);
      refreshWallet({ coins: j.newCoinBalance });
      if (j.coinsAwarded > 0) sfx("coin", preset);
      setPhase("RESULTS");
    } catch (e) {
      setError((e as Error).message);
      setPhase("ERROR");
    }
  }, [run, preset]);

  const config = useMemo(() => run && ({
    gameId: game.id, gameSlug: game.slug, title: game.title, version: "1.0.0", aspectRatio: game.aspectRatio, maxPlayers: game.maxPlayers,
    networkingModel: "LOCAL_SOLO" as const, supportedSlots: [], loadout: run.loadout, seed: run.seed, touch: touchRef,
    onRunComplete: (r: { inputs: number[] }) => void submit(r.inputs), fx,
  }), [run, game, submit, fx]);

  // Space / Enter starts from the ready screen.
  useEffect(() => {
    if (!isSolo) return;
    const onKey = (e: KeyboardEvent) => {
      if ((phase === "READY" || phase === "RESULTS" || phase === "ERROR") && (e.code === "Enter") && document.activeElement?.tagName !== "INPUT") { e.preventDefault(); void play(); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  async function fullscreen() {
    const el = stage.current?.parentElement;
    if (!el) return;
    if (document.fullscreenElement) await document.exitFullscreen();
    else await el.requestFullscreen?.().catch(() => {});
  }

  const Solo = SOLO_GAMES[game.slug];
  const Mp = MP_GAMES[game.slug];
  const mpPlaying = !isSolo && roomApi.room?.phase === "PLAYING" && roomApi.snap != null;
  const showTouch = coarse && (isSolo ? phase === "PLAYING" : mpPlaying && game.slug !== "hyper-chess" && game.slug !== "sabotage-circuit");

  return (
    <div className="gw" style={{ ["--game-accent" as string]: game.accent }}>
      <div className="gw-bar">
        <div className="row" style={{ gap: 8 }}>
          <button className="btn btn-sm" onClick={() => setDrawer(drawer === "loadout" ? null : "loadout")} aria-expanded={drawer === "loadout"}>Loadout</button>
          <button className="btn btn-sm" onClick={() => setDrawer(drawer === "board" ? null : "board")} aria-expanded={drawer === "board"}>Top 10</button>
        </div>
        <div className="row" style={{ gap: 8 }}>
          <button className="btn btn-sm" onClick={() => { setMuted(!muted); setMute(!muted); }} aria-pressed={muted}>{muted ? "Sound off" : "Sound on"}</button>
          <button className="btn btn-sm" onClick={fullscreen}>Fullscreen</button>
        </div>
      </div>

      <div className="gw-frame" style={{ aspectRatio: RATIO[game.aspectRatio] }}>
        <div className="gw-stage" ref={stage}>
          {isSolo && phase === "PLAYING" && config && Solo && <Solo {...config} />}
          {mpPlaying && Mp && roomApi.me && (
            <Mp snap={roomApi.snap} send={roomApi.send} meId={roomApi.me.id} loadout={initialLoadout} fx={fx} touch={touchRef} touchTick={touchTick} />
          )}
        </div>

        {isSolo && phase !== "PLAYING" && (
          <div className="gw-overlay">
            {phase === "READY" && (
              <div className="gw-card">
                <p className="kicker">Ready up</p>
                <h2 className="display display-m">{game.title}</h2>
                <ul className="gw-keys">{game.controls.map((c) => <li key={c.action}><span>{c.action}</span><kbd className="kbd">{coarse ? c.touch : c.keys}</kbd></li>)}</ul>
                <button className="btn btn-solid" onClick={play} autoFocus>Play</button>
                {!loggedIn && <p className="hud dim">Playing as a guest. <Link href="/account?mode=signup">Sign up</Link> to keep your coins on any device.</p>}
              </div>
            )}
            {phase === "STARTING" && <div className="gw-card"><p className="hud">Getting a fresh seed from the server…</p></div>}
            {phase === "COUNTDOWN" && <div className="gw-count tabnum" key={count} aria-live="assertive">{count || "GO"}</div>}
            {phase === "SUBMITTING" && <div className="gw-card"><p className="hud">Verifying your run on the server…</p></div>}
            {phase === "RESULTS" && result && (
              <div className="gw-card">
                <p className="kicker">{result.isNewPersonalBest ? "New personal best" : "Run complete"}</p>
                <p className="display display-l tabnum">{result.score.toLocaleString("en-US")}</p>
                <dl className="gw-stats">
                  <div><dt>Weekly rank</dt><dd className="tabnum">{result.rankPosition ? `#${result.rankPosition}` : "–"}</dd></div>
                  <div><dt>Coins earned</dt><dd className="tabnum" style={{ color: "var(--gold)" }}>◎ {result.coinsAwarded}</dd></div>
                  <div><dt>Balance</dt><dd className="tabnum">◎ {result.newCoinBalance.toLocaleString("en-US")}</dd></div>
                </dl>
                {result.capped && <p className="hud dim">You&apos;ve hit today&apos;s coin cap. Scores still count for the board.</p>}
                {result.isGuest && <p className="hud dim">Guest coins live on this browser only. <Link href="/account?mode=signup">Create an account</Link> to keep them.</p>}
                <div className="row" style={{ gap: 8, justifyContent: "center" }}>
                  <button className="btn btn-solid" onClick={play} autoFocus>Play again</button>
                  <Link className="btn" href={`/leaderboards?game=${game.slug}`}>Full board</Link>
                </div>
              </div>
            )}
            {phase === "ERROR" && (
              <div className="gw-card">
                <p className="kicker" style={{ color: "#ff3b5c" }}>Something went wrong</p>
                <p>{error}</p>
                <button className="btn btn-solid" onClick={play}>Try again</button>
              </div>
            )}
          </div>
        )}

        {!isSolo && !mpPlaying && (
          <div className="gw-overlay gw-overlay-lobby">
            <MpLobby game={game} api={roomApi} />
          </div>
        )}

        {showTouch && (
          <TouchControls touchRef={touchRef} layout={game.slug === "cyber-slicer-2099" ? "lanes" : "stick"} onChange={() => setTouchTick((t) => t + 1)} />
        )}

        {drawer && (
          <aside className="gw-drawer" aria-label={drawer === "loadout" ? "Loadout" : "Top 10"}>
            <div className="row between"><span className="kicker">{drawer === "loadout" ? "Loadout · 4 slots" : "Top 10 this week"}</span><button className="btn btn-sm" onClick={() => setDrawer(null)}>Close</button></div>
            {drawer === "loadout" ? <LoadoutDrawer slots={slots} loggedIn={loggedIn} locked={phase === "PLAYING" || mpPlaying} /> : (
              board.length === 0 ? <p className="dim">No scores yet this week.</p> : (
                <ol className="gw-board">{board.map((b) => <li key={b.rank}><span className="tabnum">#{b.rank}</span><span>{b.username}</span><span className="tabnum">{b.score.toLocaleString("en-US")}</span></li>)}</ol>
              )
            )}
          </aside>
        )}
      </div>
      {!isSolo && roomApi.room && <MpChat api={roomApi} />}
    </div>
  );
}

function LoadoutDrawer({ slots, loggedIn, locked }: { slots: SlotChoice[]; loggedIn: boolean; locked: boolean }) {
  const [state, setState] = useState(() => Object.fromEntries(slots.map((s) => [s.slot, s.equipped ?? ""])));
  const [msg, setMsg] = useState<string | null>(null);
  async function equip(slot: string, itemId: string) {
    setState((s) => ({ ...s, [slot]: itemId }));
    const res = await fetch("/api/shop/equip", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ slot, itemId: itemId || null }) });
    const j = await res.json();
    setMsg(j.ok ? "Saved. Applies from your next run." : j.error);
  }
  return (
    <div className="gw-loadout">
      {slots.map((s) => (
        <label key={s.slot} className="loadout-slot">
          <span className="hud">{s.label}</span>
          <select className="select" value={state[s.slot]} disabled={!loggedIn || locked || s.owned.length === 0} onChange={(e) => equip(s.slot, e.target.value)}>
            <option value="">Default</option>
            {s.owned.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
          </select>
        </label>
      ))}
      <p className="hud dim">{msg ?? (loggedIn ? (locked ? "Loadout is locked during a match." : "Gear only works in the game it was made for.") : "Sign in to equip items.")} <Link href="/shop">Shop</Link></p>
    </div>
  );
}

function MpChat({ api }: { api: ReturnType<typeof useRoom> }) {
  const [text, setText] = useState("");
  const list = useRef<HTMLDivElement>(null);
  useEffect(() => { list.current?.scrollTo({ top: list.current.scrollHeight }); }, [api.chat]);
  return (
    <section className="gw-chat" aria-label="Room chat">
      <div className="gw-chat-list" ref={list} aria-live="polite">
        {api.chat.length === 0 ? <p className="hud dim">Room chat. Be kind; no personal info.</p> : api.chat.map((c) => (
          <p key={c.at + c.userId}><b>{c.from}</b> {c.text}</p>
        ))}
      </div>
      <form className="row" style={{ gap: 8 }} onSubmit={(e) => { e.preventDefault(); if (text.trim()) { api.say(text); setText(""); } }}>
        <input className="input" value={text} onChange={(e) => setText(e.target.value)} maxLength={200} placeholder="Say something to the room" aria-label="Chat message" />
        <button className="btn btn-sm" type="submit">Send</button>
      </form>
    </section>
  );
}
