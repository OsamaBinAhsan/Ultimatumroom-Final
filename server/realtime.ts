/**
 * UltimatumRoom realtime server (Socket.io, authoritative, 20 Hz).
 *
 * Every multiplayer title runs here. Browsers only send inputs; the server
 * owns the game state, decides results and pays coins via the same
 * settleScore() the web app uses. The doc's PeerJS host-authority model is
 * intentionally not used (a host browser could fake results that turn into
 * real sponsor vouchers).
 *
 * Run: npm run realtime   (reads .env.local; listens on REALTIME_PORT, default 4001)
 */
import { createServer } from "node:http";
import { Server, type Socket } from "socket.io";
import type { Transaction } from "mssql";
import { verifyTicket, type TicketClaims } from "../lib/realtime/ticket";
import { getGame, type GameMeta } from "../lib/games/registry";
import { startRun, settleScore, gearMods, weeklyRank } from "../lib/arcade";
import { queryOne } from "../lib/db";
import { flag } from "../lib/platform";
import type { GameFactory, RoomGame, RoomPlayer } from "./types";
import { createChess } from "./games/chess";
import { createKitchen } from "./games/kitchen";
import { createArchitect } from "./games/architect";
import { createSabotage } from "./games/sabotage";

const PORT = Number(process.env.REALTIME_PORT || 4001);
const ORIGINS = (process.env.REALTIME_ALLOWED_ORIGINS || process.env.SITE_URL || "http://localhost:3000").split(",").map((s) => s.trim());
const TICK = 1 / 20;
const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // no 0/O/1/I
const RECONNECT_GRACE_MS = 30_000;
const MP_REWARDED_PER_DAY = Number(process.env.MP_REWARDED_PER_DAY || 12);
const SAME_OPPONENT_PER_DAY = 3;

const FACTORIES: Record<string, GameFactory> = {
  "hyper-chess": createChess,
  "pixel-kitchen-rush": createKitchen,
  "the-architect-and-the-rat": createArchitect,
  "sabotage-circuit": createSabotage,
};

interface Member { id: string; username: string; isGuest: boolean; ready: boolean; sockets: Set<string>; goneAt: number | null }
interface ResultRow { userId: string; username: string; score: number; line: string; won: boolean; coins: number; rank: number | null; newBest: boolean; note?: string }
interface Room {
  code: string;
  game: GameMeta;
  hostId: string;
  phase: "LOBBY" | "PLAYING" | "RESULTS";
  members: Map<string, Member>;
  instance: RoomGame | null;
  runs: Map<string, string>;
  startedAt: number;
  timer: NodeJS.Timeout | null;
  results: { rows: ResultRow[]; summary: unknown } | null;
  emptySince: number | null;
}

const rooms = new Map<string, Room>();
const userRoom = new Map<string, string>();
const buckets = new Map<string, { n: number; reset: number }>();

function limited(key: string, n: number, windowMs: number) {
  const now = Date.now();
  const b = buckets.get(key);
  if (!b || b.reset < now) { buckets.set(key, { n: 1, reset: now + windowMs }); return false; }
  b.n++;
  return b.n > n;
}

function newCode() {
  for (;;) {
    let c = "";
    for (let i = 0; i < 4; i++) c += CODE_ALPHABET[Math.floor(Math.random() * CODE_ALPHABET.length)];
    if (!rooms.has(c)) return c;
  }
}

const http = createServer((req, res) => {
  if (req.url === "/health") { res.writeHead(200, { "content-type": "application/json" }); res.end(JSON.stringify({ ok: true, rooms: rooms.size })); return; }
  res.writeHead(404); res.end();
});
const io = new Server(http, { cors: { origin: ORIGINS, credentials: false }, maxHttpBufferSize: 16_000, pingInterval: 10_000, pingTimeout: 8_000 });

io.use(async (socket, next) => {
  const ticket = typeof socket.handshake.auth?.ticket === "string" ? socket.handshake.auth.ticket : "";
  const claims = await verifyTicket(ticket);
  if (!claims) return next(new Error("unauthorized"));
  socket.data.user = claims;
  next();
});

function lobbyState(room: Room) {
  return {
    code: room.code, slug: room.game.slug, title: room.game.title, hostId: room.hostId, phase: room.phase,
    minPlayers: room.game.minPlayers, maxPlayers: room.game.maxPlayers,
    players: [...room.members.values()].map((m) => ({ id: m.id, username: m.username, ready: m.ready, connected: m.sockets.size > 0, isGuest: m.isGuest })),
    results: room.results,
  };
}
function pushLobby(room: Room) { io.to(room.code).emit("room:state", lobbyState(room)); }

function leaveRoom(socket: Socket, userId: string, hard: boolean) {
  const code = userRoom.get(userId);
  const room = code ? rooms.get(code) : null;
  if (!room) return;
  const m = room.members.get(userId);
  socket.leave(room.code);
  if (!m) return;
  m.sockets.delete(socket.id);
  if (!hard && m.sockets.size > 0) return;
  if (room.phase === "PLAYING") {
    if (hard) { room.instance?.playerLeft(userId); m.goneAt = 0; } else m.goneAt = Date.now();
  } else {
    room.members.delete(userId);
    userRoom.delete(userId);
  }
  if (hard) userRoom.delete(userId);
  if (room.hostId === userId) {
    const next = [...room.members.values()].find((x) => x.sockets.size > 0 && x.id !== userId);
    if (next) room.hostId = next.id;
  }
  pushLobby(room);
}

function joinRoom(socket: Socket, room: Room, u: TicketClaims) {
  const prev = userRoom.get(u.userId);
  if (prev && prev !== room.code) leaveRoom(socket, u.userId, true);
  let m = room.members.get(u.userId);
  if (!m) {
    if (room.phase !== "LOBBY") return "That match has already started. Ask the host for the next one.";
    if (room.members.size >= room.game.maxPlayers) return "That room is full.";
    m = { id: u.userId, username: u.username, isGuest: u.isGuest, ready: false, sockets: new Set(), goneAt: null };
    room.members.set(u.userId, m);
  }
  m.sockets.add(socket.id);
  m.goneAt = null;
  userRoom.set(u.userId, room.code);
  socket.join(room.code);
  room.emptySince = null;
  pushLobby(room);
  return null;
}

async function startMatch(room: Room) {
  const present = [...room.members.values()].filter((m) => m.sockets.size > 0);
  room.phase = "PLAYING";
  room.results = null;
  const players: RoomPlayer[] = [];
  for (const m of present) {
    const run = await startRun(m.id, room.game, room.code);
    room.runs.set(m.id, run.runId);
    players.push({ id: m.id, username: m.username, gear: gearMods(run.loadout, room.game), connected: true });
  }
  // members who were not connected sit this one out
  for (const m of [...room.members.values()]) if (!present.includes(m)) { room.members.delete(m.id); userRoom.delete(m.id); }
  room.instance = FACTORIES[room.game.slug](players, Math.random);
  room.startedAt = Date.now();
  pushLobby(room);
  room.timer = setInterval(() => tickRoom(room), TICK * 1000);
}

function tickRoom(room: Room) {
  const g = room.instance;
  if (!g) return;
  const now = Date.now();
  for (const m of room.members.values()) {
    if (m.goneAt && now - m.goneAt > RECONNECT_GRACE_MS) { g.playerLeft(m.id); m.goneAt = 0; }
  }
  try { g.tick(TICK); } catch (e) { console.error("[tick]", room.code, e); }
  for (const m of room.members.values()) {
    if (!m.sockets.size) continue;
    const snap = g.snapshot(m.id);
    for (const sid of m.sockets) io.to(sid).emit("game:state", snap);
  }
  if (g.over()) void finishMatch(room);
}

/**
 * Multiplayer-only coin limits. Called by settleScore as its rewardGate, inside the
 * settle transaction after the player's wallet row is locked, so two matches that
 * finish at the same moment for one player are counted one after the other.
 */
async function rewardBlock(tx: Transaction, room: Room, userId: string, seconds: number, minSeconds: number, meta?: Record<string, unknown>): Promise<string | null> {
  if (seconds < minSeconds) return "Match was too short to pay coins.";
  const today = await queryOne<{ n: number }>(
    `SELECT COUNT(*) AS n FROM dbo.game_runs WHERE user_id = @u AND game_id = @g AND room_code IS NOT NULL AND status = 'SCORED'
        AND coins_awarded > 0 AND finished_at >= CAST(GETUTCDATE() AS DATE)`,
    { u: userId, g: room.game.id },
    tx,
  );
  if ((today?.n ?? 0) >= MP_REWARDED_PER_DAY) return "Daily coin limit for this game reached. Scores still count.";
  const opponent = typeof meta?.opponent === "string" ? meta.opponent : null;
  if (opponent) {
    const pair = await queryOne<{ n: number }>(
      `SELECT COUNT(*) AS n FROM dbo.leaderboards l JOIN dbo.game_runs r ON r.id = l.run_id
        WHERE l.user_id = @u AND l.game_id = @g AND JSON_VALUE(l.metadata_json, '$.opponent') = @o
          AND r.coins_awarded > 0 AND l.submitted_at >= CAST(GETUTCDATE() AS DATE)`,
      { u: userId, g: room.game.id, o: opponent },
      tx,
    );
    if ((pair?.n ?? 0) >= SAME_OPPONENT_PER_DAY) return `Coins vs the same opponent are limited to ${SAME_OPPONENT_PER_DAY} games a day.`;
  }
  return null;
}

async function finishMatch(room: Room) {
  if (room.phase !== "PLAYING" || !room.instance) return;
  if (room.timer) clearInterval(room.timer);
  room.timer = null;
  const g = room.instance;
  room.phase = "RESULTS";
  const seconds = (Date.now() - room.startedAt) / 1000;
  const minSeconds = g.minRewardSeconds ?? 60;
  const rows: ResultRow[] = [];
  for (const r of g.results()) {
    const runId = room.runs.get(r.playerId);
    const member = room.members.get(r.playerId);
    const row: ResultRow = { userId: r.playerId, username: member?.username ?? "player", score: r.score, line: r.line, won: !!r.won, coins: 0, rank: null, newBest: false };
    if (runId) {
      try {
        const res = await settleScore({
          runId,
          userId: r.playerId,
          game: room.game,
          score: Math.max(0, Math.round(r.score)),
          metadata: { ...r.meta, room: room.code, seconds: Math.round(seconds) },
          rewardGate: (tx) => rewardBlock(tx, room, r.playerId, seconds, minSeconds, r.meta),
        });
        Object.assign(row, { coins: res.coinsAwarded, rank: res.rankPosition, newBest: res.isNewPersonalBest, note: res.blockedReason ?? (res.capped ? "Daily coin cap reached." : undefined) });
      } catch (e) {
        console.error("[settle]", room.code, e);
        row.note = "Couldn't save this result.";
      }
    }
    rows.push(row);
  }
  // Ranks are read after everyone is saved so they agree with each other.
  for (const row of rows) if (row.rank !== null) row.rank = await weeklyRank(room.game.id, row.userId).catch(() => row.rank);
  room.results = { rows: rows.sort((a, b) => b.score - a.score), summary: g.summary() };
  room.runs.clear();
  for (const m of room.members.values()) m.ready = false;
  // drop players who left for good
  for (const m of [...room.members.values()]) if (m.goneAt === 0 || m.sockets.size === 0) { room.members.delete(m.id); userRoom.delete(m.id); }
  io.to(room.code).emit("game:results", room.results);
  room.instance = null;
  pushLobby(room);
}

io.on("connection", (socket) => {
  const u = socket.data.user as TicketClaims;

  socket.on("room:create", async (data: { slug?: string }, ack?: (r: unknown) => void) => {
    const reply = typeof ack === "function" ? ack : () => {};
    try {
      if (limited(`create:${u.userId}`, 8, 60_000)) return reply({ ok: false, error: "Slow down a little." });
      if (await flag("MAINTENANCE_MODE")) return reply({ ok: false, error: "The arcade is in maintenance mode." });
      const game = getGame(String(data?.slug ?? ""));
      if (!game || !FACTORIES[game.slug] || game.status !== "LIVE") return reply({ ok: false, error: "Unknown game." });
      const room: Room = { code: newCode(), game, hostId: u.userId, phase: "LOBBY", members: new Map(), instance: null, runs: new Map(), startedAt: 0, timer: null, results: null, emptySince: null };
      rooms.set(room.code, room);
      const err = joinRoom(socket, room, u);
      reply(err ? { ok: false, error: err } : { ok: true, code: room.code });
    } catch (e) { console.error(e); reply({ ok: false, error: "Couldn't create a room." }); }
  });

  socket.on("room:join", (data: { code?: string; slug?: string }, ack?: (r: unknown) => void) => {
    const reply = typeof ack === "function" ? ack : () => {};
    if (limited(`join:${u.userId}`, 20, 60_000)) return reply({ ok: false, error: "Slow down a little." });
    const code = String(data?.code ?? "").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 4);
    const room = rooms.get(code);
    if (!room) return reply({ ok: false, error: "No room with that code." });
    if (data?.slug && room.game.slug !== data.slug) return reply({ ok: false, error: `That code is for ${room.game.title}.`, slug: room.game.slug });
    const err = joinRoom(socket, room, u);
    reply(err ? { ok: false, error: err } : { ok: true, code: room.code, slug: room.game.slug });
    if (!err && room.phase === "PLAYING" && room.instance) socket.emit("game:state", room.instance.snapshot(u.userId));
  });

  socket.on("room:lookup", (data: { code?: string }, ack?: (r: unknown) => void) => {
    const reply = typeof ack === "function" ? ack : () => {};
    if (limited(`join:${u.userId}`, 20, 60_000)) return reply({ ok: false, error: "Slow down a little." });
    const room = rooms.get(String(data?.code ?? "").toUpperCase().slice(0, 4));
    reply(room ? { ok: true, code: room.code, slug: room.game.slug } : { ok: false, error: "No room with that code." });
  });

  socket.on("room:ready", (data: { ready?: boolean }) => {
    const room = rooms.get(userRoom.get(u.userId) ?? "");
    const m = room?.members.get(u.userId);
    if (!room || !m || room.phase === "PLAYING") return;
    m.ready = !!data?.ready;
    pushLobby(room);
  });

  socket.on("room:start", async (_d: unknown, ack?: (r: unknown) => void) => {
    const reply = typeof ack === "function" ? ack : () => {};
    const room = rooms.get(userRoom.get(u.userId) ?? "");
    if (!room || room.hostId !== u.userId) return reply({ ok: false, error: "Only the host can start." });
    if (room.phase === "PLAYING") return reply({ ok: false, error: "Already playing." });
    const present = [...room.members.values()].filter((m) => m.sockets.size > 0);
    if (present.length < room.game.minPlayers) return reply({ ok: false, error: `${room.game.title} needs at least ${room.game.minPlayers} players.` });
    if (present.some((m) => m.id !== room.hostId && !m.ready)) return reply({ ok: false, error: "Waiting for everyone to ready up." });
    try { await startMatch(room); reply({ ok: true }); }
    catch (e) { console.error(e); room.phase = "LOBBY"; pushLobby(room); reply({ ok: false, error: "Couldn't start the match." }); }
  });

  socket.on("room:leave", () => leaveRoom(socket, u.userId, true));

  socket.on("game:input", (data: unknown) => {
    if (limited(`in:${socket.id}`, 90, 1000)) return;
    const room = rooms.get(userRoom.get(u.userId) ?? "");
    if (!room || room.phase !== "PLAYING" || !room.instance || !room.members.has(u.userId)) return;
    try { room.instance.input(u.userId, data); } catch (e) { console.error("[input]", e); }
  });

  socket.on("chat", (data: { text?: string }) => {
    const room = rooms.get(userRoom.get(u.userId) ?? "");
    if (!room || !room.members.has(u.userId)) return;
    if (limited(`chat:${u.userId}`, 6, 5000)) return;
    const text = String(data?.text ?? "").replace(/[\u0000-\u001f\u007f]/g, "").trim().slice(0, 200);
    if (!text) return;
    io.to(room.code).emit("chat", { from: u.username, userId: u.userId, text, at: Date.now() });
  });

  socket.on("disconnect", () => leaveRoom(socket, u.userId, false));
});

// Housekeeping: remove empty rooms and stale rate-limit buckets.
setInterval(() => {
  const now = Date.now();
  for (const [code, room] of rooms) {
    const anyone = [...room.members.values()].some((m) => m.sockets.size > 0);
    if (anyone) { room.emptySince = null; continue; }
    room.emptySince ??= now;
    if (now - room.emptySince > 60_000) {
      if (room.timer) clearInterval(room.timer);
      for (const id of room.members.keys()) if (userRoom.get(id) === code) userRoom.delete(id);
      rooms.delete(code);
    }
  }
  for (const [k, b] of buckets) if (b.reset < now) buckets.delete(k);
}, 15_000);

http.listen(PORT, () => console.log(`[realtime] listening on :${PORT} (origins: ${ORIGINS.join(", ")})`));
