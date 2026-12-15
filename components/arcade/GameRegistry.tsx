"use client";
import dynamic from "next/dynamic";
import type { ComponentType } from "react";
import type { UltimatumGameConfig } from "@/lib/types/arcade";
import type { MpViewProps } from "./mp/types";

const Loading = () => <div className="game-loading hud">Loading game…</div>;

/** Canvas games are client-only and code-split: nothing loads until you press Play. */
export const SOLO_GAMES: Record<string, ComponentType<UltimatumGameConfig>> = {
  "neon-asteroid-blitz": dynamic(() => import("./games/NeonAsteroidBlitz"), { ssr: false, loading: Loading }),
  "dungeon-loot-dash": dynamic(() => import("./games/DungeonLootDash"), { ssr: false, loading: Loading }),
  "cyber-slicer-2099": dynamic(() => import("./games/CyberSlicer2099"), { ssr: false, loading: Loading }),
};

export const MP_GAMES: Record<string, ComponentType<MpViewProps>> = {
  "hyper-chess": dynamic(() => import("./mp/HyperChessView"), { ssr: false, loading: Loading }),
  "pixel-kitchen-rush": dynamic(() => import("./mp/KitchenView"), { ssr: false, loading: Loading }),
  "the-architect-and-the-rat": dynamic(() => import("./mp/ArchitectView"), { ssr: false, loading: Loading }),
  "sabotage-circuit": dynamic(() => import("./mp/SabotageView"), { ssr: false, loading: Loading }),
};
