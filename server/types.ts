import type { GearMods } from "../lib/games/sim/common";

export interface RoomPlayer {
  id: string;
  username: string;
  gear: GearMods;
  connected: boolean;
}

export interface PlayerResult {
  playerId: string;
  score: number;
  /** Short line shown on the results screen, e.g. "Won by checkmate". */
  line: string;
  won?: boolean;
  /** Extra data saved with the leaderboard row (e.g. opponent id). */
  meta?: Record<string, unknown>;
}

/** Server-side game running inside a room. Everything the players see comes from snapshot(). */
export interface RoomGame {
  /** Seconds between ticks is fixed at 1/20. */
  tick(dt: number): void;
  input(playerId: string, data: unknown): void;
  /** Per-player view (lets games hide information, e.g. fog or secret roles). */
  snapshot(playerId: string): unknown;
  over(): boolean;
  results(): PlayerResult[];
  /** Summary for the results screen (e.g. telemetry log). */
  summary(): unknown;
  /** Called when a player drops for good (left or timed out). */
  playerLeft(playerId: string): void;
  /** Minimum real seconds a match must last to pay coins (anti-farming). */
  minRewardSeconds: number;
}

export type GameFactory = (players: RoomPlayer[], rng: () => number) => RoomGame;
