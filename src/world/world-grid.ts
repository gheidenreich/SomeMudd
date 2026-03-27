import type { RoomData, WorldCoord, RoomId, EntityId } from "../common/types.js";
import { coordToRoomId, roomIdToCoord } from "../common/types.js";
import { Direction, DIRECTION_VECTORS, applyDirection } from "../common/directions.js";
import { getTerrainAt, TERRAIN_INFO } from "./terrain.js";
import { getDb } from "../db/connection.js";

// Town square and nearby landmark names
const LANDMARK_NAMES: Record<string, string> = {
  "0,0": "Town Square",
  "1,0": "East Market Road",
  "-1,0": "West Market Road",
  "0,1": "North Gate Road",
  "0,-1": "South Gate Road",
  "1,1": "Northeast Corner",
  "-1,1": "Northwest Corner",
  "1,-1": "Southeast Corner",
  "-1,-1": "Southwest Corner",
};

const TOWN_DESCRIPTIONS: Record<string, string> = {
  "0,0": "The heart of the settlement. A weathered stone fountain sits at the center of a broad cobblestone plaza. Market stalls line the edges, and the hum of conversation drifts from every direction. Roads branch out to the north, south, east, and west.",
  "1,0": "A bustling road lined with merchant carts and the smell of fresh bread. The town square lies to the west.",
  "-1,0": "A quieter stretch of road with a blacksmith's anvil ringing in the distance. The town square lies to the east.",
  "0,1": "A wide road leads north toward open fields. The wooden town gate stands here, though it hasn't been closed in years. The square is to the south.",
  "0,-1": "The southern road slopes gently downhill. A notice board stands near the path, covered in faded postings. The square is to the north.",
};

export class WorldGrid {
  private roomCache = new Map<RoomId, RoomData>();
  private roomEntities = new Map<RoomId, Set<EntityId>>();

  getRoom(coord: WorldCoord): RoomData {
    const id = coordToRoomId(coord);
    const cached = this.roomCache.get(id);
    if (cached) return cached;

    const room = this.generateRoom(coord);
    this.roomCache.set(id, room);
    return room;
  }

  getRoomById(roomId: RoomId): RoomData | null {
    // Check cache first
    const cached = this.roomCache.get(roomId);
    if (cached) return cached;

    // World tile?
    const coord = roomIdToCoord(roomId);
    if (coord) return this.getRoom(coord);

    // Interior room - look up in DB
    if (roomId.startsWith("building:")) {
      return this.loadInteriorRoom(roomId);
    }

    return null;
  }

  private generateRoom(coord: WorldCoord): RoomData {
    const key = `${coord.x},${coord.y}`;
    const terrain = this.getEffectiveTerrain(coord) as import("../common/types.js").TerrainType;
    const info = TERRAIN_INFO[terrain];

    // Check DB for overrides
    const db = getDb();
    const override = db.prepare("SELECT * FROM world_tiles WHERE x = ? AND y = ?")
      .get(coord.x, coord.y) as any | undefined;

    const name = LANDMARK_NAMES[key] ?? info.name;
    const description = TOWN_DESCRIPTIONS[key]
      ?? override?.description_override
      ?? info.shortDesc + ".";

    // Build exits - world tiles always connect to adjacent tiles in cardinal directions
    const exits: Partial<Record<Direction, RoomId>> = {};
    for (const dir of [Direction.North, Direction.East, Direction.South, Direction.West]) {
      const neighbor = applyDirection(coord, dir);
      if (neighbor) {
        exits[dir] = coordToRoomId(neighbor);
      }
    }

    // Check for buildings with entry points
    const buildings = db.prepare(
      "SELECT id, entry_side FROM buildings WHERE tile_x = ? AND tile_y = ?"
    ).all(coord.x, coord.y) as any[];

    for (const building of buildings) {
      // Building entry is accessible from the opposite direction
      // e.g., entry_side "north" means you enter by going "north" from this tile
      const entryRoom = db.prepare(
        "SELECT id FROM building_rooms WHERE building_id = ? AND slug = 'entrance'"
      ).get(building.id) as any | undefined;

      if (entryRoom) {
        // Add as a special "enter" direction or override the directional exit
        // For now, buildings are entered with "enter" command, not directional
      }
    }

    return {
      id: coordToRoomId(coord),
      type: "world",
      name,
      description,
      terrain,
      coord,
      exits,
      ownerId: override?.owner_id,
    };
  }

  private getEffectiveTerrain(coord: WorldCoord) {
    const db = getDb();
    const override = db.prepare(
      "SELECT terrain_override FROM world_tiles WHERE x = ? AND y = ?"
    ).get(coord.x, coord.y) as any | undefined;

    if (override?.terrain_override) {
      return override.terrain_override;
    }
    return getTerrainAt(coord);
  }

  private loadInteriorRoom(roomId: RoomId): RoomData | null {
    const db = getDb();
    const row = db.prepare("SELECT * FROM building_rooms WHERE id = ?").get(roomId) as any | undefined;
    if (!row) return null;

    const exits = JSON.parse(row.exits) as Partial<Record<Direction, RoomId>>;
    return {
      id: row.id,
      type: "interior",
      name: row.name,
      description: row.description,
      buildingId: row.building_id,
      exits,
    };
  }

  // Entity tracking per room
  addEntityToRoom(roomId: RoomId, entityId: EntityId): void {
    if (!this.roomEntities.has(roomId)) {
      this.roomEntities.set(roomId, new Set());
    }
    this.roomEntities.get(roomId)!.add(entityId);
  }

  removeEntityFromRoom(roomId: RoomId, entityId: EntityId): void {
    this.roomEntities.get(roomId)?.delete(entityId);
  }

  getEntitiesInRoom(roomId: RoomId): Set<EntityId> {
    return this.roomEntities.get(roomId) ?? new Set();
  }

  // Invalidate cache for a specific room (after owner changes, building placement, etc.)
  invalidateRoom(coord: WorldCoord): void {
    this.roomCache.delete(coordToRoomId(coord));
  }
}
