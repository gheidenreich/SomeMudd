import { Direction } from "./directions.js";

// ── Identifiers ──────────────────────────────────────────────────────
export type RoomId = string; // "world:3,-2" or "building:<uuid>:<slug>"
export type EntityId = string;
export type ItemTemplateId = string;

// ── Coordinates ──────────────────────────────────────────────────────
export interface WorldCoord {
  x: number;
  y: number;
}

export function coordToRoomId(coord: WorldCoord): RoomId {
  return `world:${coord.x},${coord.y}`;
}

export function roomIdToCoord(roomId: RoomId): WorldCoord | null {
  const match = roomId.match(/^world:(-?\d+),(-?\d+)$/);
  if (!match) return null;
  return { x: parseInt(match[1], 10), y: parseInt(match[2], 10) };
}

// ── Terrain ──────────────────────────────────────────────────────────
export type TerrainType =
  | "cobblestone"
  | "grassland"
  | "farmland"
  | "forest"
  | "dense_forest"
  | "hills"
  | "river"
  | "mountain"
  | "swamp"
  | "desert"
  | "coast";

// ── Weather ──────────────────────────────────────────────────────────
export type WeatherType =
  | "clear"
  | "cloudy"
  | "rain"
  | "heavy_rain"
  | "fog"
  | "storm"
  | "snow"
  | "wind";

export interface WeatherBlob {
  id: string;
  centerX: number;
  centerY: number;
  radius: number;
  type: WeatherType;
  windDx: number;
  windDy: number;
  intensity: number;
}

// ── Rooms ────────────────────────────────────────────────────────────
export interface RoomExits {
  [key: string]: RoomId | undefined;
}

export interface RoomData {
  id: RoomId;
  type: "world" | "interior";
  name: string;
  description: string;
  terrain?: TerrainType;
  coord?: WorldCoord;
  buildingId?: string;
  exits: Partial<Record<Direction, RoomId>>;
  ownerId?: string;
}

// ── Entities ─────────────────────────────────────────────────────────
export type EntityType = "player" | "npc" | "animal";
export type PlayerRole = "visitor" | "player" | "owner";
export type PlayerClass = "explorer" | "merchant" | "builder" | "ranger";

export interface EntityData {
  id: EntityId;
  type: EntityType;
  name: string;
  roomId: RoomId;
  description: string;
}

export interface ItemStack {
  templateId: ItemTemplateId;
  quantity: number;
  metadata?: Record<string, unknown>;
}

export interface PlayerData extends EntityData {
  type: "player";
  googleId: string;
  email: string;
  role: PlayerRole;
  gc: number;
  propertyCurrency: number;
  class?: PlayerClass;
  inventory: ItemStack[];
}

export interface NpcData extends EntityData {
  type: "npc";
  homeRoomId: RoomId;
  wanderRadius: number;
  dialogue?: string[];
}

export interface AnimalData extends EntityData {
  type: "animal";
  species: string;
  homeRoomId: RoomId;
  wanderRadius: number;
}

// ── Game Events ──────────────────────────────────────────────────────
export type GameEvent =
  | { type: "entity:enter-room"; entityId: EntityId; roomId: RoomId; from?: Direction }
  | { type: "entity:leave-room"; entityId: EntityId; roomId: RoomId; direction?: Direction }
  | { type: "entity:say"; entityId: EntityId; roomId: RoomId; message: string }
  | { type: "entity:shout"; entityId: EntityId; roomId: RoomId; message: string }
  | { type: "entity:whisper"; entityId: EntityId; targetId: EntityId; message: string }
  | { type: "weather:update"; blobId: string }
  | { type: "weather:enter"; roomId: RoomId; weatherType: WeatherType }
  | { type: "weather:leave"; roomId: RoomId; weatherType: WeatherType }
  | { type: "room:description"; roomId: RoomId; text: string }
  | { type: "tick"; tickNumber: number }
  | { type: "player:connected"; entityId: EntityId }
  | { type: "player:disconnected"; entityId: EntityId };

// ── WebSocket Protocol ───────────────────────────────────────────────
export type ClientMessage =
  | { type: "command"; input: string };

export type ServerMessage =
  | { type: "output"; text: string }
  | { type: "event"; text: string }
  | { type: "room"; data: RoomData }
  | { type: "error"; text: string }
  | { type: "system"; text: string };
