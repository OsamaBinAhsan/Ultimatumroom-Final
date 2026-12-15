import type { SoloSimulation } from "./common";
import { asteroidsSim } from "./asteroids";
import { dungeonSim } from "./dungeon";
import { slicerSim } from "./slicer";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const SOLO_SIMS: Record<string, SoloSimulation<any>> = {
  [asteroidsSim.slug]: asteroidsSim,
  [dungeonSim.slug]: dungeonSim,
  [slicerSim.slug]: slicerSim,
};
