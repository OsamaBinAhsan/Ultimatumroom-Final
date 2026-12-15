"use client";
import { useEffect, useRef, useState } from "react";
import { ABILITIES, CENTER, MAX_MANA, type Ability, type Color, type Piece } from "@/lib/games/chess";
import type { MpViewProps } from "./types";

interface Snap {
  you: Color | null; board: (Piece | null)[]; turn: Color; mana: Record<Color, number>; hand: Ability[]; pierce: boolean;
  frozen: { id: number } | null; aegis: { id: number } | null; lastMove: { from: number; to: number } | null; check: boolean;
  clock: Record<Color, number>; result: { winner: Color | null; reason: string } | null; log: string[]; moves: Record<number, number[]>;
  names: Record<Color, string>; error: string | null;
}

const GLYPH: Record<string, string> = { k: "♚", q: "♛", r: "♜", b: "♝", n: "♞", p: "♟" };
const clock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

export default function HyperChessView({ snap, send, loadout, fx }: MpViewProps) {
  const s = snap as Snap;
  const [sel, setSel] = useState<number | null>(null);
  const [targeting, setTargeting] = useState<Ability | null>(null);
  const prevLog = useRef(0);
  const you = s.you ?? "w";
  const myTurn = s.turn === s.you && !s.result;
  const mine = loadout.visualSkin?.primaryColor ?? "#e8ecf4";
  const theirs = loadout.visualSkin?.accentColor ?? "#ff0077";

  useEffect(() => {
    if (s.log.length !== prevLog.current) {
      const last = s.log[s.log.length - 1] ?? "";
      if (last.includes("×")) { fx.sound("boom", 0.5); fx.shake(4); } else if (last.includes("cast")) fx.sound("power"); else fx.sound("hit", 0.3);
      prevLog.current = s.log.length;
    }
  }, [s.log, fx]);

  // White at the bottom for White, Black at the bottom for Black.
  const order: number[] = [];
  for (let r = 7; r >= 0; r--) for (let f = 0; f < 8; f++) order.push(you === "w" ? r * 8 + f : (7 - r) * 8 + (7 - f));
  const targets = sel !== null ? s.moves[sel] ?? [] : [];

  function click(i: number) {
    if (!myTurn) return;
    const p = s.board[i];
    if (targeting) {
      send({ kind: "cast", ability: targeting, target: i });
      setTargeting(null);
      return;
    }
    if (sel !== null && targets.includes(i)) { send({ kind: "move", from: sel, to: i }); setSel(null); return; }
    setSel(p && p.c === s.you ? i : null);
  }

  function playCard(a: Ability) {
    if (!myTurn || s.mana[you] < ABILITIES[a].cost) return;
    if (a === "PHANTOM_PIERCE") send({ kind: "cast", ability: a, target: 0 });
    else setTargeting(targeting === a ? null : a);
  }

  const status = s.result
    ? s.result.winner === null ? `Draw · ${s.result.reason}` : `${s.result.winner === s.you ? "You win" : "You lose"} · ${s.result.reason}`
    : targeting ? `Pick a target for ${ABILITIES[targeting].name}`
    : myTurn ? (s.check ? "Check! Your move" : "Your move") : `${s.names[s.turn]} is thinking…`;

  return (
    <div className="chess">
      <div className="chess-side">
        <Player name={s.names[you === "w" ? "b" : "w"]} time={s.clock[you === "w" ? "b" : "w"]} mana={s.mana[you === "w" ? "b" : "w"]} active={s.turn !== you && !s.result} />
        <div className="chess-status hud" aria-live="polite">{status}</div>
        {s.error && <p className="form-error">{s.error}</p>}
        <div className="chess-hand">
          {s.hand.map((a) => (
            <button key={a} type="button" className={`chess-card${targeting === a ? " on" : ""}`} disabled={!myTurn || s.mana[you] < ABILITIES[a].cost || (a === "PHANTOM_PIERCE" && s.pierce)} onClick={() => playCard(a)}>
              <span className="hud">◆ {ABILITIES[a].cost}</span>
              <b>{ABILITIES[a].name}</b>
              <small>{ABILITIES[a].text}</small>
            </button>
          ))}
        </div>
        {s.pierce && <p className="hud accent">Phantom Pierce active this turn</p>}
        <Player name={`${s.names[you]} (you)`} time={s.clock[you]} mana={s.mana[you]} active={myTurn} />
        {!s.result && <button className="btn btn-sm" onClick={() => send({ kind: "resign" })}>Resign</button>}
      </div>
      <div className="chess-board" role="grid" aria-label="Chess board">
        {order.map((i) => {
          const p = s.board[i];
          const dark = ((i % 8) + Math.floor(i / 8)) % 2 === 0;
          const cls = ["sq", dark ? "dark" : "light", CENTER.includes(i) ? "core" : "", sel === i ? "sel" : "", targets.includes(i) ? (p ? "cap" : "dot") : "",
            s.lastMove && (s.lastMove.from === i || s.lastMove.to === i) ? "last" : "", targeting ? "aim" : ""].join(" ");
          return (
            <button key={i} type="button" className={cls} onClick={() => click(i)} aria-label={`${"abcdefgh"[i % 8]}${Math.floor(i / 8) + 1}${p ? ` ${p.c === "w" ? "white" : "black"} ${p.t}` : ""}`}>
              {p && (
                <span className="pc" style={{ color: p.c === s.you ? mine : theirs }}>
                  {GLYPH[p.t]}
                  {s.frozen?.id === p.id && <i className="pc-tag">❄</i>}
                  {s.aegis?.id === p.id && <i className="pc-tag">⛨</i>}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function Player({ name, time, mana, active }: { name: string; time: number; mana: number; active: boolean }) {
  return (
    <div className={`chess-player${active ? " on" : ""}`}>
      <span>{name}</span>
      <span className="tabnum hud">{clock(time)}</span>
      <div className="mana" aria-label={`${mana} mana`}>{Array.from({ length: MAX_MANA }).map((_, i) => <i key={i} className={i < mana ? "f" : ""} />)}</div>
    </div>
  );
}
