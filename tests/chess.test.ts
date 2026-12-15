import { test } from "node:test";
import assert from "node:assert/strict";
import { newGame, legalMoves, playMove, castAbility, type ChessState } from "../lib/games/chess";

const S = (n: string) => "abcdefgh".indexOf(n[0]) + (Number(n[1]) - 1) * 8;
const clone = (s: ChessState): ChessState => JSON.parse(JSON.stringify(s));
function perft(s: ChessState, d: number): number {
  if (d === 0) return 1;
  let n = 0;
  for (let f = 0; f < 64; f++) for (const t of legalMoves(s, f)) { const c = clone(s); playMove(c, f, t); n += perft(c, d - 1); }
  return n;
}

test("move generation matches standard perft from the start position", () => {
  assert.deepEqual([1, 2, 3].map((d) => perft(newGame(), d)), [20, 400, 8902]);
});

test("fool's mate is checkmate", () => {
  const g = newGame();
  for (const [a, b] of [["f2", "f3"], ["e7", "e5"], ["g2", "g4"], ["d8", "h4"]]) assert.equal(playMove(g, S(a), S(b)), null);
  assert.deepEqual(g.result, { winner: "b", reason: "checkmate" });
});

test("illegal moves and out-of-turn moves are refused", () => {
  const g = newGame();
  assert.notEqual(playMove(g, S("e2"), S("e5")), null);
  assert.notEqual(playMove(g, S("e7"), S("e5")), null);
});

test("Gravity Well freezes a piece for one turn and costs mana", () => {
  const g = newGame();
  g.mana.w = 5;
  assert.equal(castAbility(g, "GRAVITY_WELL", S("g8")), null);
  assert.equal(g.mana.w, 2);
  playMove(g, S("e2"), S("e4"));
  assert.deepEqual(legalMoves(g, S("g8")), []);
  playMove(g, S("e7"), S("e5"));
  playMove(g, S("d2"), S("d4"));
  assert.ok(legalMoves(g, S("g8")).length > 0);
});

test("abilities need enough mana and can't target the king", () => {
  const g = newGame();
  g.mana.w = 2;
  assert.notEqual(castAbility(g, "GRAVITY_WELL", S("g8")), null);
  g.mana.w = 10;
  assert.notEqual(castAbility(g, "GRAVITY_WELL", S("e8")), null);
});

test("Phantom Pierce lets a rook slide through one blocker", () => {
  const g = newGame();
  g.mana.w = 4;
  assert.equal(legalMoves(g, S("a1")).length, 0);
  assert.equal(castAbility(g, "PHANTOM_PIERCE", 0), null);
  assert.ok(legalMoves(g, S("a1")).includes(S("a3")));
});
