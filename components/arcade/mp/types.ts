import type { EquippedLoadout, GameFx, TouchRef } from "@/lib/types/arcade";

export interface MpViewProps {
  snap: unknown;
  send: (input: unknown) => void;
  meId: string;
  loadout: EquippedLoadout;
  fx: GameFx;
  touch: TouchRef;
  /** Bumped whenever on-screen touch controls change. */
  touchTick: number;
}
