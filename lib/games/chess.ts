/**
 * Hyper-Chess rules, shared by the realtime server (authoritative) and the
 * browser (move highlighting only). Standard chess (castling, en passant,
 * auto-queen promotion, check, mate, stalemate) plus three abilities:
 *
 *  - Phantom Pierce (4 mana): this turn, one bishop/rook/queen may slide
 *    through a single blocking piece.
 *  - Gravity Well (3 mana): freeze one enemy non-king piece; it can't move on
 *    its owner's next turn.
 *  - Royal Aegis (5 mana): one of your non-king pieces can't be captured during
 *    the opponent's next turn.
 *
 * Mana: +1 at the start of each of your turns, +1 more if you occupy more of
 * the Center Core (d4 e4 d5 e5) than your opponent. Max 10.
 */

export type Color = "w" | "b";
export type PieceType = "p" | "n" | "b" | "r" | "q" | "k";
export interface Piece { t: PieceType; c: Color; id: number }
export type Ability = "PHANTOM_PIERCE" | "GRAVITY_WELL" | "ROYAL_AEGIS";

export const ABILITIES: Record<Ability, { name: string; cost: number; text: string }> = {
  PHANTOM_PIERCE: { name: "Phantom Pierce", cost: 4, text: "This turn, one bishop, rook or queen can slide through a single blocking piece." },
  GRAVITY_WELL: { name: "Gravity Well", cost: 3, text: "Freeze an enemy piece (not the king). It can't move on their next turn." },
  ROYAL_AEGIS: { name: "Royal Aegis", cost: 5, text: "Shield one of your pieces (not the king). It can't be captured on their next turn." },
};
export const DECK: Ability[] = ["PHANTOM_PIERCE", "GRAVITY_WELL", "ROYAL_AEGIS"];
export const CENTER = [27, 28, 35, 36];
export const MAX_MANA = 10;

export interface ChessState {
  board: (Piece | null)[];
  turn: Color;
  castle: { wK: boolean; wQ: boolean; bK: boolean; bQ: boolean };
  ep: number; // en-passant target square or -1
  mana: Record<Color, number>;
  hand: Record<Color, Ability[]>;
  deckPos: Record<Color, number>;
  frozen: { id: number; until: Color } | null; // piece can't move while `turn === until`
  aegis: { id: number; until: Color } | null; // piece can't be captured while `turn === until`
  pierce: boolean; // current mover has Phantom Pierce active
  halfmove: number;
  result: null | { winner: Color | null; reason: string };
  lastMove: { from: number; to: number } | null;
  moveCount: number;
  log: string[];
}

export const sq = (file: number, rank: number) => rank * 8 + file;
export const fileOf = (s: number) => s % 8;
export const rankOf = (s: number) => (s / 8) | 0;
export const sqName = (s: number) => "abcdefgh"[fileOf(s)] + (rankOf(s) + 1);
const opp = (c: Color): Color => (c === "w" ? "b" : "w");

export function newGame(): ChessState {
  const board: (Piece | null)[] = Array(64).fill(null);
  const back: PieceType[] = ["r", "n", "b", "q", "k", "b", "n", "r"];
  let id = 1;
  for (let f = 0; f < 8; f++) {
    board[sq(f, 0)] = { t: back[f], c: "w", id: id++ };
    board[sq(f, 1)] = { t: "p", c: "w", id: id++ };
    board[sq(f, 6)] = { t: "p", c: "b", id: id++ };
    board[sq(f, 7)] = { t: back[f], c: "b", id: id++ };
  }
  return {
    board, turn: "w", castle: { wK: true, wQ: true, bK: true, bQ: true }, ep: -1,
    mana: { w: 1, b: 0 }, hand: { w: [DECK[0], DECK[1]], b: [DECK[0], DECK[1]] }, deckPos: { w: 2, b: 2 },
    frozen: null, aegis: null, pierce: false, halfmove: 0, result: null, lastMove: null, moveCount: 0, log: [],
  };
}

const KNIGHT = [[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]];
const KING = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
const ROOK_D = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const BISHOP_D = [[1, 1], [1, -1], [-1, 1], [-1, -1]];

function step(s: number, df: number, dr: number) {
  const f = fileOf(s) + df, r = rankOf(s) + dr;
  return f < 0 || f > 7 || r < 0 || r > 7 ? -1 : sq(f, r);
}

/** Is `target` attacked by any piece of colour `by`? (plain chess attacks) */
export function attacked(board: (Piece | null)[], target: number, by: Color) {
  const pawnDir = by === "w" ? -1 : 1; // look backwards from target toward attacking pawns
  for (const df of [-1, 1]) {
    const s = step(target, df, pawnDir);
    const p = s >= 0 ? board[s] : null;
    if (p && p.c === by && p.t === "p") return true;
  }
  for (const [df, dr] of KNIGHT) {
    const s = step(target, df, dr);
    const p = s >= 0 ? board[s] : null;
    if (p && p.c === by && p.t === "n") return true;
  }
  for (const [df, dr] of KING) {
    const s = step(target, df, dr);
    const p = s >= 0 ? board[s] : null;
    if (p && p.c === by && p.t === "k") return true;
  }
  for (const [dirs, types] of [[ROOK_D, ["r", "q"]], [BISHOP_D, ["b", "q"]]] as const) {
    for (const [df, dr] of dirs) {
      let s = step(target, df, dr);
      while (s >= 0) {
        const p = board[s];
        if (p) { if (p.c === by && (types as readonly string[]).includes(p.t)) return true; break; }
        s = step(s, df, dr);
      }
    }
  }
  return false;
}

function kingSquare(board: (Piece | null)[], c: Color) {
  return board.findIndex((p) => p?.t === "k" && p.c === c);
}

export function inCheck(st: ChessState, c: Color) {
  return attacked(st.board, kingSquare(st.board, c), opp(c));
}

function canCapture(st: ChessState, target: Piece) {
  return !(st.aegis && st.aegis.id === target.id && st.turn === st.aegis.until);
}

function pseudo(st: ChessState, from: number): number[] {
  const p = st.board[from];
  if (!p) return [];
  const out: number[] = [];
  const b = st.board;
  const add = (to: number) => {
    const t = b[to];
    if (!t) out.push(to);
    else if (t.c !== p.c && t.t !== "k" && canCapture(st, t)) out.push(to);
  };
  if (p.t === "p") {
    const dir = p.c === "w" ? 1 : -1;
    const one = step(from, 0, dir);
    if (one >= 0 && !b[one]) {
      out.push(one);
      const startRank = p.c === "w" ? 1 : 6;
      const two = step(from, 0, 2 * dir);
      if (rankOf(from) === startRank && two >= 0 && !b[two]) out.push(two);
    }
    for (const df of [-1, 1]) {
      const s = step(from, df, dir);
      if (s < 0) continue;
      const t = b[s];
      if (t && t.c !== p.c && t.t !== "k" && canCapture(st, t)) out.push(s);
      else if (s === st.ep) out.push(s);
    }
  } else if (p.t === "n" || p.t === "k") {
    for (const [df, dr] of p.t === "n" ? KNIGHT : KING) {
      const s = step(from, df, dr);
      if (s >= 0) add(s);
    }
    if (p.t === "k") {
      const r = p.c === "w" ? 0 : 7;
      const enemy = opp(p.c);
      if (from === sq(4, r) && !attacked(b, from, enemy)) {
        const k = p.c === "w" ? st.castle.wK : st.castle.bK;
        const q = p.c === "w" ? st.castle.wQ : st.castle.bQ;
        if (k && !b[sq(5, r)] && !b[sq(6, r)] && b[sq(7, r)]?.t === "r" && !attacked(b, sq(5, r), enemy) && !attacked(b, sq(6, r), enemy)) out.push(sq(6, r));
        if (q && !b[sq(3, r)] && !b[sq(2, r)] && !b[sq(1, r)] && b[sq(0, r)]?.t === "r" && !attacked(b, sq(3, r), enemy) && !attacked(b, sq(2, r), enemy)) out.push(sq(2, r));
      }
    }
  } else {
    const dirs = p.t === "r" ? ROOK_D : p.t === "b" ? BISHOP_D : [...ROOK_D, ...BISHOP_D];
    for (const [df, dr] of dirs) {
      let s = step(from, df, dr);
      let pierced = !st.pierce;
      while (s >= 0) {
        const t = b[s];
        if (!t) out.push(s);
        else {
          if (t.c !== p.c && t.t !== "k" && canCapture(st, t)) out.push(s);
          if (pierced) break;
          pierced = true; // Phantom Pierce: skip exactly one blocker
        }
        s = step(s, df, dr);
      }
    }
  }
  return out;
}

function applyRaw(st: ChessState, from: number, to: number) {
  const b = st.board.slice();
  const p = b[from]!;
  let captured = b[to];
  if (p.t === "p" && to === st.ep && !captured) {
    const capSq = step(to, 0, p.c === "w" ? -1 : 1);
    captured = b[capSq];
    b[capSq] = null;
  }
  b[to] = p.t === "p" && (rankOf(to) === 7 || rankOf(to) === 0) ? { ...p, t: "q" } : p;
  b[from] = null;
  if (p.t === "k" && Math.abs(fileOf(to) - fileOf(from)) === 2) {
    const r = rankOf(from);
    if (fileOf(to) === 6) { b[sq(5, r)] = b[sq(7, r)]; b[sq(7, r)] = null; }
    else { b[sq(3, r)] = b[sq(0, r)]; b[sq(0, r)] = null; }
  }
  return { board: b, captured };
}

/** Legal destinations for the piece on `from` for the side to move. */
export function legalMoves(st: ChessState, from: number): number[] {
  const p = st.board[from];
  if (!p || p.c !== st.turn || st.result) return [];
  if (st.frozen && st.frozen.id === p.id && st.turn === st.frozen.until) return [];
  return pseudo(st, from).filter((to) => {
    const { board } = applyRaw(st, from, to);
    return !attacked(board, kingSquare(board, p.c), opp(p.c));
  });
}

function hasAnyMove(st: ChessState) {
  for (let s = 0; s < 64; s++) if (st.board[s]?.c === st.turn && legalMoves(st, s).length) return true;
  return false;
}

function centerCount(board: (Piece | null)[], c: Color) {
  return CENTER.filter((s) => board[s]?.c === c).length;
}

/** Plays a move. Returns an error string, or null on success. Mutates `st`. */
export function playMove(st: ChessState, from: number, to: number): string | null {
  if (st.result) return "The game is over.";
  if (!legalMoves(st, from).includes(to)) return "Illegal move.";
  const p = st.board[from]!;
  const { board, captured } = applyRaw(st, from, to);
  st.board = board;
  st.ep = p.t === "p" && Math.abs(rankOf(to) - rankOf(from)) === 2 ? step(from, 0, p.c === "w" ? 1 : -1) : -1;
  if (p.t === "k") { if (p.c === "w") { st.castle.wK = st.castle.wQ = false; } else { st.castle.bK = st.castle.bQ = false; } }
  for (const s of [from, to]) {
    if (s === 0) st.castle.wQ = false; if (s === 7) st.castle.wK = false;
    if (s === 56) st.castle.bQ = false; if (s === 63) st.castle.bK = false;
  }
  st.halfmove = p.t === "p" || captured ? 0 : st.halfmove + 1;
  st.log.push(`${p.c === "w" ? "White" : "Black"} ${p.t.toUpperCase()} ${sqName(from)}→${sqName(to)}${captured ? " ×" + captured.t.toUpperCase() : ""}${st.pierce ? " (pierce)" : ""}`);
  st.lastMove = { from, to };
  st.moveCount++;
  st.pierce = false;
  endTurn(st);
  return null;
}

function endTurn(st: ChessState) {
  const mover = st.turn;
  st.turn = opp(mover);
  // effects that applied during the opponent's turn expire once it ends
  if (st.frozen && st.frozen.until === mover) st.frozen = null;
  if (st.aegis && st.aegis.until === mover) st.aegis = null;
  const bonus = centerCount(st.board, st.turn) > centerCount(st.board, mover) ? 1 : 0;
  st.mana[st.turn] = Math.min(MAX_MANA, st.mana[st.turn] + 1 + bonus);

  if (!hasAnyMove(st)) {
    st.result = inCheck(st, st.turn) ? { winner: mover, reason: "checkmate" } : { winner: null, reason: "stalemate" };
  } else if (st.halfmove >= 100) {
    st.result = { winner: null, reason: "50-move rule" };
  } else if (onlyKings(st.board)) {
    st.result = { winner: null, reason: "insufficient material" };
  }
}

function onlyKings(board: (Piece | null)[]) {
  return board.every((p) => !p || p.t === "k");
}

/** Casts an ability for the side to move. Mutates `st`. */
export function castAbility(st: ChessState, ability: Ability, target: number): string | null {
  if (st.result) return "The game is over.";
  const c = st.turn;
  if (!st.hand[c].includes(ability)) return "That card isn't in your hand.";
  const cost = ABILITIES[ability].cost;
  if (st.mana[c] < cost) return "Not enough mana.";
  const t = st.board[target];
  if (ability === "PHANTOM_PIERCE") {
    if (st.pierce) return "Pierce is already active.";
    st.pierce = true;
  } else if (ability === "GRAVITY_WELL") {
    if (!t || t.c === c || t.t === "k") return "Pick an enemy piece that isn't the king.";
    st.frozen = { id: t.id, until: opp(c) };
  } else {
    if (!t || t.c !== c || t.t === "k") return "Pick one of your own pieces that isn't the king.";
    st.aegis = { id: t.id, until: opp(c) };
  }
  st.mana[c] -= cost;
  st.hand[c] = st.hand[c].filter((a) => a !== ability);
  const next = DECK[st.deckPos[c] % DECK.length];
  st.deckPos[c]++;
  st.hand[c].push(next);
  st.log.push(`${c === "w" ? "White" : "Black"} cast ${ABILITIES[ability].name}${ability === "PHANTOM_PIERCE" ? "" : " on " + sqName(target)}`);
  // A freeze can leave the opponent with no legal moves: that's stalemate-by-ability, not a loss.
  return null;
}

export function resign(st: ChessState, c: Color, reason = "resignation") {
  if (!st.result) st.result = { winner: opp(c), reason };
}

const VALUE: Record<PieceType, number> = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };
export function material(board: (Piece | null)[], c: Color) {
  return board.reduce((s, p) => s + (p && p.c === c ? VALUE[p.t] : 0), 0);
}
