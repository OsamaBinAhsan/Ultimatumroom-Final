import { newGame, playMove, castAbility, resign, material, legalMoves, inCheck, type Ability, type Color, type ChessState } from "../../lib/games/chess";
import type { GameFactory, RoomGame } from "../types";

const CLOCK_SECONDS = 5 * 60;

export const createChess: GameFactory = (players, rng) => {
  const flip = rng() < 0.5;
  const white = players[flip ? 1 : 0], black = players[flip ? 0 : 1];
  const colorOf = (id: string): Color | null => (id === white.id ? "w" : id === black.id ? "b" : null);
  const st: ChessState = newGame();
  const clock: Record<Color, number> = { w: CLOCK_SECONDS, b: CLOCK_SECONDS };
  let lastError: Record<string, string> = {};

  const game: RoomGame = {
    minRewardSeconds: 45,
    tick(dt) {
      if (st.result) return;
      clock[st.turn] -= dt;
      if (clock[st.turn] <= 0) {
        clock[st.turn] = 0;
        resign(st, st.turn, "time");
      }
    },
    input(playerId, data) {
      const c = colorOf(playerId);
      const d = data as { kind?: string; from?: number; to?: number; ability?: Ability; target?: number };
      if (!c || !d || typeof d !== "object") return;
      if (d.kind === "resign") { resign(st, c); return; }
      if (st.turn !== c) { lastError[playerId] = "It's not your turn."; return; }
      let err: string | null = null;
      if (d.kind === "move" && Number.isInteger(d.from) && Number.isInteger(d.to)) err = playMove(st, d.from!, d.to!);
      else if (d.kind === "cast" && typeof d.ability === "string" && Number.isInteger(d.target ?? 0)) err = castAbility(st, d.ability, d.target ?? 0);
      else err = "Unknown action.";
      lastError = err ? { [playerId]: err } : {};
    },
    snapshot(playerId) {
      const you = colorOf(playerId);
      // Legal moves for the side to move (only sent to that player).
      const moves: Record<number, number[]> = {};
      if (you && you === st.turn && !st.result) for (let s = 0; s < 64; s++) { const m = legalMoves(st, s); if (m.length) moves[s] = m; }
      return {
        you, board: st.board, turn: st.turn, mana: st.mana, hand: you ? st.hand[you] : [], pierce: st.pierce,
        frozen: st.frozen, aegis: st.aegis, lastMove: st.lastMove, check: !st.result && inCheck(st, st.turn),
        clock: { w: Math.ceil(clock.w), b: Math.ceil(clock.b) }, result: st.result, log: st.log.slice(-12), moves,
        names: { w: white.username, b: black.username }, error: lastError[playerId] ?? null,
      };
    },
    over: () => !!st.result,
    results() {
      return [white, black].map((p) => {
        const c = colorOf(p.id)!;
        const won = st.result?.winner === c;
        const draw = st.result?.winner === null;
        const score = won ? 1000 + material(st.board, c) * 10 + Math.round(clock[c]) : draw ? 400 : 100;
        const line = won ? `Won by ${st.result!.reason}` : draw ? `Draw (${st.result?.reason})` : `Lost by ${st.result?.reason}`;
        return { playerId: p.id, score, line, won, meta: { opponent: (p.id === white.id ? black : white).id, moves: st.moveCount } };
      });
    },
    summary: () => ({ reason: st.result?.reason ?? "", log: st.log }),
    playerLeft(playerId) {
      const c = colorOf(playerId);
      if (c) resign(st, c, "abandonment");
    },
  };
  return game;
};
