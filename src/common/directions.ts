import type { WorldCoord } from "./types.js";

export enum Direction {
  North = "north",
  East = "east",
  South = "south",
  West = "west",
  Up = "up",
  Down = "down",
}

export const DIRECTION_VECTORS: Partial<Record<Direction, [number, number]>> = {
  [Direction.North]: [0, 1],
  [Direction.South]: [0, -1],
  [Direction.East]: [1, 0],
  [Direction.West]: [-1, 0],
};

export const OPPOSITE_DIRECTION: Record<Direction, Direction> = {
  [Direction.North]: Direction.South,
  [Direction.South]: Direction.North,
  [Direction.East]: Direction.West,
  [Direction.West]: Direction.East,
  [Direction.Up]: Direction.Down,
  [Direction.Down]: Direction.Up,
};

export const DIRECTION_ALIASES: Record<string, Direction> = {
  n: Direction.North,
  north: Direction.North,
  e: Direction.East,
  east: Direction.East,
  s: Direction.South,
  south: Direction.South,
  w: Direction.West,
  west: Direction.West,
  u: Direction.Up,
  up: Direction.Up,
  d: Direction.Down,
  down: Direction.Down,
};

export function applyDirection(coord: WorldCoord, direction: Direction): WorldCoord | null {
  const vec = DIRECTION_VECTORS[direction];
  if (!vec) return null; // Up/Down don't move on world grid
  return { x: coord.x + vec[0], y: coord.y + vec[1] };
}

export function directionFromString(input: string): Direction | null {
  return DIRECTION_ALIASES[input.toLowerCase()] ?? null;
}
