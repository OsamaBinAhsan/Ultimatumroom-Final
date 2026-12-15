import type { GameLoadoutSlot } from "@/lib/types/arcade";

export type NetworkingModel = "SOCKET_SERVER" | "PEER_P2P" | "LOCAL_SOLO";

export interface GameMeta {
  id: string;
  slug: string;
  title: string;
  tier: "MULTIPLAYER" | "SOLO";
  networkingModel: NetworkingModel;
  minPlayers: number;
  maxPlayers: number;
  aspectRatio: "16:9" | "4:3" | "1:1";
  tagline: string;
  description: string;
  genre: string[];
  supportedSlots: GameLoadoutSlot[];
  /** Server-side sanity ceiling (doc §10.2) on score per second of play. */
  maxScorePerSecond: number;
  /** Converts a server-computed score into base coins (before daily cap). */
  coinsForScore: (score: number) => number;
  /** GAME_GEAR modifier keys this title reads (others are ignored). */
  gearKeys: string[];
  controls: { action: string; keys: string; touch: string }[];
  accent: string;
  status: "LIVE" | "IN_DEVELOPMENT";
}

const allSlots: GameLoadoutSlot[] = ["VISUAL_SKIN", "ACTION_JUICE", "GAME_GEAR", "AUDIO_THEME"];
const cap = (n: number, max: number) => Math.max(0, Math.min(max, Math.floor(n)));

/**
 * All multiplayer titles run on the authoritative Socket.io server. The doc's
 * PeerJS host-authority model is not used: a host's browser could decide who
 * wins and mint coins that are redeemable for real vouchers.
 */
export const GAMES: GameMeta[] = [
  {
    id: "g_pixel_kitchen_rush", slug: "pixel-kitchen-rush", title: "Pixel Kitchen Rush", tier: "MULTIPLAYER",
    networkingModel: "SOCKET_SERVER", minPlayers: 1, maxPlayers: 4, aspectRatio: "16:9",
    tagline: "1–4P co-op · 3-minute restaurant shifts",
    description: "Chop, cook, plate and put out fires with up to three friends. Every shift ends with customer reviews that decide your coin payout.",
    genre: ["Co-op", "Cooking", "Arcade"], supportedSlots: allSlots, maxScorePerSecond: 60,
    coinsForScore: (s) => cap(s / 40, 80), gearKeys: ["cook_speed_multiplier"],
    controls: [
      { action: "Move", keys: "WASD / Arrow keys", touch: "Left joystick" },
      { action: "Pick up / put down", keys: "Space", touch: "A button" },
      { action: "Chop / use station", keys: "E", touch: "B button" },
    ],
    accent: "#ff0077", status: "LIVE",
  },
  {
    id: "g_architect_and_the_rat", slug: "the-architect-and-the-rat", title: "The Architect & The Rat", tier: "MULTIPLAYER",
    networkingModel: "SOCKET_SERVER", minPlayers: 2, maxPlayers: 5, aspectRatio: "16:9",
    tagline: "1v4 asymmetric heist · build, then escape",
    description: "One Architect spends a $1,500 budget on walls, spikes, decoy exits and mines. Up to four Rats then race through fog to the Gold Exit. Escape and you wear the crown next round.",
    genre: ["Asymmetric", "Strategy", "Party"], supportedSlots: allSlots, maxScorePerSecond: 40,
    coinsForScore: (s) => cap(s / 25, 60), gearKeys: [],
    controls: [
      { action: "Place selected trap (Architect)", keys: "Click", touch: "Tap" },
      { action: "Cycle trap type", keys: "1–5", touch: "Trap bar" },
      { action: "Move (Rat)", keys: "WASD / Arrow keys", touch: "Left joystick" },
    ],
    accent: "#eab308", status: "LIVE",
  },
  {
    id: "g_sabotage_circuit", slug: "sabotage-circuit", title: "Sabotage Circuit", tier: "MULTIPLAYER",
    networkingModel: "SOCKET_SERVER", minPlayers: 3, maxPlayers: 8, aspectRatio: "16:9",
    tagline: "3–8P social deception · keep the reactor alive",
    description: "Six reactor panels, asymmetric override codes, and hidden Saboteurs who lie about what they see. Talk it out, vote them off, and read the telemetry log afterwards.",
    genre: ["Social deduction", "Party"], supportedSlots: ["VISUAL_SKIN", "ACTION_JUICE", "AUDIO_THEME"], maxScorePerSecond: 30,
    coinsForScore: (s) => cap(s / 20, 60), gearKeys: [],
    controls: [
      { action: "Operate a panel", keys: "Click", touch: "Tap" },
      { action: "Call a vote", keys: "V", touch: "Vote button" },
    ],
    accent: "#00f0ff", status: "LIVE",
  },
  {
    id: "g_hyper_chess", slug: "hyper-chess", title: "Hyper-Chess", tier: "MULTIPLAYER",
    networkingModel: "SOCKET_SERVER", minPlayers: 2, maxPlayers: 2, aspectRatio: "1:1",
    tagline: "1v1 · chess with mana and abilities",
    description: "Classic chess rules plus a Center Core that generates mana every turn and a rotating two-card ability deck: Phantom Pierce, Gravity Well and Royal Aegis.",
    genre: ["Strategy", "Chess", "1v1"], supportedSlots: ["VISUAL_SKIN", "ACTION_JUICE", "AUDIO_THEME"], maxScorePerSecond: 20,
    coinsForScore: (s) => cap(s / 10, 60), gearKeys: [],
    controls: [
      { action: "Select and move a piece", keys: "Click, then click target", touch: "Tap, then tap target" },
      { action: "Cast an ability", keys: "Click card, then target", touch: "Tap card, then target" },
    ],
    accent: "#a78bfa", status: "LIVE",
  },
  {
    id: "g_neon_asteroid_blitz", slug: "neon-asteroid-blitz", title: "Neon Asteroid Blitz", tier: "SOLO",
    networkingModel: "LOCAL_SOLO", minPlayers: 1, maxPlayers: 1, aspectRatio: "16:9",
    tagline: "Inertia vector shooter · score chaser",
    description: "Drift, thrust and fire nose-mounted missiles through ever-denser asteroid waves. Reach wave 10 and the arena expands.",
    genre: ["Shooter", "Arcade"], supportedSlots: allSlots, maxScorePerSecond: 600,
    coinsForScore: (s) => cap(s / 250, 60), gearKeys: ["fire_rate_multiplier"],
    controls: [
      { action: "Rotate", keys: "A / D or ← / →", touch: "Joystick left/right" },
      { action: "Thrust", keys: "W or ↑", touch: "Joystick up" },
      { action: "Fire", keys: "Space", touch: "A button" },
    ],
    accent: "#00f0ff", status: "LIVE",
  },
  {
    id: "g_cyber_slicer_2099", slug: "cyber-slicer-2099", title: "Cyber Slicer 2099", tier: "SOLO",
    networkingModel: "LOCAL_SOLO", minPlayers: 1, maxPlayers: 1, aspectRatio: "16:9",
    tagline: "Pseudo-3D rhythm blade · combo streaks",
    description: "Notes race down a neon highway at 128 BPM. Slice them on the strike line, hold your combo, and the multiplier climbs to x4.",
    genre: ["Rhythm", "Arcade"], supportedSlots: allSlots, maxScorePerSecond: 5000,
    coinsForScore: (s) => cap(s / 2500, 60), gearKeys: ["energy_regen_multiplier"],
    controls: [
      { action: "Slice lanes 1–4", keys: "D F J K", touch: "Tap the four lane pads" },
    ],
    accent: "#ff0077", status: "LIVE",
  },
  {
    id: "g_dungeon_loot_dash", slug: "dungeon-loot-dash", title: "Dungeon Loot Dash", tier: "SOLO",
    networkingModel: "LOCAL_SOLO", minPlayers: 1, maxPlayers: 1, aspectRatio: "16:9",
    tagline: "Endless runner · speed scaling",
    description: "Sprint through a collapsing dungeon. Jump spikes and pits, slide under bats, and grab magnet and double-coin modifiers as the pace keeps climbing.",
    genre: ["Runner", "Platformer"], supportedSlots: allSlots, maxScorePerSecond: 250,
    coinsForScore: (s) => cap(s / 120, 60), gearKeys: ["magnet_duration_multiplier"],
    controls: [
      { action: "Jump (hold for higher)", keys: "Space / W / ↑", touch: "A button" },
      { action: "Slide", keys: "S / ↓", touch: "B button" },
    ],
    accent: "#2bd980", status: "LIVE",
  },
];

export function getGame(slug: string) {
  return GAMES.find((g) => g.slug === slug) ?? null;
}
export function getGameById(id: string) {
  return GAMES.find((g) => g.id === id) ?? null;
}
