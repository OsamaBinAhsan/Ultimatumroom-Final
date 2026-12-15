// Universal game-to-platform adapter contract (doc §8), with one deliberate change:
// games never report a score. Solo games return an input replay that the server
// re-simulates; multiplayer games are scored by the authoritative realtime server.

export type GameLoadoutSlot = "VISUAL_SKIN" | "ACTION_JUICE" | "GAME_GEAR" | "AUDIO_THEME";
export type AudioPreset = "RETRO_8BIT" | "HIGH_TECH_CHIP" | "SYNTHWAVE";

export interface EquippedLoadout {
  visualSkin?: { assetKey: string; primaryColor: string; accentColor: string };
  actionJuice?: { particleColor: string; trailEffect: boolean; shakeMultiplier: number };
  gameGear?: { modifierKey: string; numericValue: number };
  audioTheme?: { proceduralPreset: AudioPreset };
}

export interface ScoreSubmissionResponse {
  rankPosition: number | null;
  isNewPersonalBest: boolean;
  coinsAwarded: number;
  newCoinBalance: number;
  score: number;
  capped?: boolean;
  savedToLeaderboard: boolean;
}

export interface SoloRunResult {
  /** Run-length encoded per-tick input masks. */
  inputs: number[];
}

export interface UltimatumGameConfig {
  gameId: string;
  gameSlug: string;
  title: string;
  version: string;
  aspectRatio: "16:9" | "4:3" | "1:1";
  maxPlayers: number;
  networkingModel: "SOCKET_SERVER" | "PEER_P2P" | "LOCAL_SOLO";
  supportedSlots: GameLoadoutSlot[];
  loadout: EquippedLoadout;
  /** Server-issued seed for this run (solo games). */
  seed: number;
  /** Touch controls state written by the wrapper's on-screen joystick/buttons. */
  touch: TouchRef;
  /** Called once when a solo run ends. The wrapper submits it for server verification. */
  onRunComplete: (result: SoloRunResult) => void;
  /** Juice hooks owned by the wrapper (screen shake, sound). */
  fx: GameFx;
  /** Realtime room (multiplayer games). */
  room?: { code: string; socketUrl: string };
}

/** A ref the on-screen controls write into and the running game reads every tick. */
export interface TouchRef { current: TouchInput }

export interface TouchInput {
  x: number; // -1..1
  y: number; // -1..1
  a: boolean;
  b: boolean;
  lanes: [boolean, boolean, boolean, boolean];
}

export interface GameFx {
  shake: (strength: number) => void;
  sound: (name: "hit" | "boom" | "fire" | "coin" | "jump" | "miss" | "perfect" | "lose" | "tick" | "go" | "power" | "click", intensity?: number) => void;
}
