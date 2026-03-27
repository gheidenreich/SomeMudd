import type { WorldCoord, WeatherType, EntityData, RoomData } from "../common/types.js";
import { Direction } from "../common/directions.js";
import { TERRAIN_INFO } from "./terrain.js";

const WEATHER_DESCRIPTIONS: Record<WeatherType, string[]> = {
  clear: [],
  cloudy: [
    "Grey clouds hang overhead.",
    "A blanket of clouds covers the sky.",
  ],
  rain: [
    "A steady rain falls, pattering against the ground.",
    "Rain drizzles down, dampening everything around you.",
  ],
  heavy_rain: [
    "Heavy rain pounds the ground, turning paths to mud.",
    "Sheets of rain obscure the distance.",
  ],
  fog: [
    "A thick fog rolls through, limiting visibility.",
    "Wisps of fog curl around your feet.",
  ],
  storm: [
    "Thunder rumbles overhead as lightning flickers in the distance.",
    "A fierce storm lashes the area with wind and rain.",
  ],
  snow: [
    "Snowflakes drift lazily from the sky.",
    "A light dusting of snow coats the ground.",
  ],
  wind: [
    "A brisk wind whips through the area.",
    "Gusts of wind tug at your clothes.",
  ],
};

const DIRECTION_LABELS: Record<Direction, string> = {
  [Direction.North]: "North",
  [Direction.East]: "East",
  [Direction.South]: "South",
  [Direction.West]: "West",
  [Direction.Up]: "Up",
  [Direction.Down]: "Down",
};

function pickRandom<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

export function buildRoomDescription(
  room: RoomData,
  weather: { type: WeatherType; intensity: number }[],
  entities: EntityData[],
): string {
  const lines: string[] = [];

  // Room name
  lines.push(`\x1b[1;33m${room.name}\x1b[0m`);
  lines.push("");

  // Main description
  if (room.description) {
    lines.push(room.description);
  } else if (room.terrain) {
    const info = TERRAIN_INFO[room.terrain];
    lines.push(info.shortDesc + ".");
  }

  // Weather
  for (const w of weather) {
    if (w.type === "clear") continue;
    const descs = WEATHER_DESCRIPTIONS[w.type];
    if (descs.length > 0) {
      lines.push(pickRandom(descs));
    }
  }

  // Entities present
  const others = entities.filter(e => e.type !== "player" || e.id !== "__self__");
  if (others.length > 0) {
    lines.push("");
    for (const entity of others) {
      if (entity.type === "player") {
        lines.push(`\x1b[1;36m${entity.name}\x1b[0m is here.`);
      } else if (entity.type === "npc") {
        lines.push(`\x1b[1;32m${entity.name}\x1b[0m is here.`);
      } else if (entity.type === "animal") {
        lines.push(`A \x1b[33m${entity.name}\x1b[0m is nearby.`);
      }
    }
  }

  // Exits
  const exitDirs = Object.keys(room.exits) as Direction[];
  if (exitDirs.length > 0) {
    const exitList = exitDirs.map(d => DIRECTION_LABELS[d]).join(", ");
    lines.push("");
    lines.push(`\x1b[0;90m[Exits: ${exitList}]\x1b[0m`);
  }

  // Coordinates for world tiles
  if (room.coord) {
    lines.push(`\x1b[0;90m(${room.coord.x}, ${room.coord.y})\x1b[0m`);
  }

  return lines.join("\n");
}

export function describeMovement(direction: Direction, terrain?: string): string {
  const dirName = DIRECTION_LABELS[direction].toLowerCase();
  const terrainSuffix = terrain ? ` into the ${terrain}` : "";
  return `You head ${dirName}${terrainSuffix}.`;
}

export function describeEntityArrival(name: string, from?: Direction): string {
  if (from) {
    return `${name} arrives from the ${DIRECTION_LABELS[from].toLowerCase()}.`;
  }
  return `${name} arrives.`;
}

export function describeEntityDeparture(name: string, direction?: Direction): string {
  if (direction) {
    return `${name} heads ${DIRECTION_LABELS[direction].toLowerCase()}.`;
  }
  return `${name} leaves.`;
}
