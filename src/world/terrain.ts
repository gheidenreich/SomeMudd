import type { TerrainType, WorldCoord } from "../common/types.js";
import { config } from "../config.js";

// Deterministic hash for a coordinate - produces consistent terrain
function seedHash(x: number, y: number, seed: string): number {
  let h = 0;
  const str = `${seed}:${x}:${y}`;
  for (let i = 0; i < str.length; i++) {
    h = ((h << 5) - h + str.charCodeAt(i)) | 0;
  }
  return Math.abs(h);
}

// Simple deterministic noise in [0,1]
function noise(x: number, y: number, seed: string): number {
  return (seedHash(x, y, seed) % 10000) / 10000;
}

// Smooth noise by averaging neighbors
function smoothNoise(x: number, y: number, seed: string): number {
  const corners = (noise(x - 1, y - 1, seed) + noise(x + 1, y - 1, seed) +
    noise(x - 1, y + 1, seed) + noise(x + 1, y + 1, seed)) / 16;
  const sides = (noise(x - 1, y, seed) + noise(x + 1, y, seed) +
    noise(x, y - 1, seed) + noise(x, y + 1, seed)) / 8;
  const center = noise(x, y, seed) / 4;
  return corners + sides + center;
}

export function getTerrainAt(coord: WorldCoord): TerrainType {
  if (coord.x === 0 && coord.y === 0) return "cobblestone";

  const dist = Math.sqrt(coord.x * coord.x + coord.y * coord.y);
  const n = smoothNoise(coord.x, coord.y, config.worldSeed);

  // Check for river using a sine-wave pattern
  const riverNoise = Math.sin(coord.x * 0.3 + coord.y * 0.15) * 0.5 + 0.5;
  if (dist > 3 && riverNoise > 0.85 && n > 0.4) return "river";

  // Zone-based terrain with noise variation
  if (dist <= 1) return "cobblestone";
  if (dist <= 3) return n > 0.7 ? "farmland" : "grassland";
  if (dist <= 8) {
    if (n > 0.75) return "hills";
    if (n > 0.4) return "forest";
    return "grassland";
  }
  if (dist <= 15) {
    if (n > 0.8) return "mountain";
    if (n > 0.6) return "dense_forest";
    if (n > 0.35) return "hills";
    if (n > 0.2) return "forest";
    return "swamp";
  }
  // Far reaches
  if (n > 0.8) return "mountain";
  if (n > 0.6) return "dense_forest";
  if (n > 0.4) return "desert";
  if (n > 0.25) return "swamp";
  return "mountain";
}

export interface TerrainInfo {
  type: TerrainType;
  name: string;
  shortDesc: string;
  moveCost: number; // 1 = normal, higher = slower
  color: string;    // for future UI
}

export const TERRAIN_INFO: Record<TerrainType, TerrainInfo> = {
  cobblestone: {
    type: "cobblestone",
    name: "Cobblestone",
    shortDesc: "Worn cobblestones pave the ground",
    moveCost: 1,
    color: "#888",
  },
  grassland: {
    type: "grassland",
    name: "Grassland",
    shortDesc: "Tall grass sways gently in the breeze",
    moveCost: 1,
    color: "#5a5",
  },
  farmland: {
    type: "farmland",
    name: "Farmland",
    shortDesc: "Tilled earth stretches in neat rows",
    moveCost: 1,
    color: "#a85",
  },
  forest: {
    type: "forest",
    name: "Forest",
    shortDesc: "Trees form a loose canopy overhead",
    moveCost: 1.2,
    color: "#384",
  },
  dense_forest: {
    type: "dense_forest",
    name: "Dense Forest",
    shortDesc: "Thick undergrowth and towering trees block much of the light",
    moveCost: 1.5,
    color: "#263",
  },
  hills: {
    type: "hills",
    name: "Hills",
    shortDesc: "Rolling hills rise and fall in gentle waves",
    moveCost: 1.3,
    color: "#8a6",
  },
  river: {
    type: "river",
    name: "Riverbank",
    shortDesc: "Water rushes past over smooth stones",
    moveCost: 2,
    color: "#48c",
  },
  mountain: {
    type: "mountain",
    name: "Mountain",
    shortDesc: "Rocky crags jut upward against the sky",
    moveCost: 2,
    color: "#777",
  },
  swamp: {
    type: "swamp",
    name: "Swamp",
    shortDesc: "Murky water pools between gnarled roots",
    moveCost: 1.8,
    color: "#585",
  },
  desert: {
    type: "desert",
    name: "Desert",
    shortDesc: "Dry sand stretches endlessly under a harsh sun",
    moveCost: 1.5,
    color: "#da8",
  },
  coast: {
    type: "coast",
    name: "Coast",
    shortDesc: "Waves lap against a sandy shore",
    moveCost: 1.2,
    color: "#cc9",
  },
};
