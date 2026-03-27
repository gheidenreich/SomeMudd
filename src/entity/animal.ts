import type { AnimalData, RoomId } from "../common/types.js";
import { roomIdToCoord, coordToRoomId } from "../common/types.js";
import { Direction, DIRECTION_VECTORS } from "../common/directions.js";
import type { EventBus } from "../game/event-bus.js";
import type { WorldGrid } from "../world/world-grid.js";
import { Entity } from "./entity.js";

export class Animal extends Entity {
  species: string;
  homeRoomId: RoomId;
  wanderRadius: number;
  private ticksSinceMove = 0;

  constructor(data: AnimalData, eventBus: EventBus, worldGrid: WorldGrid) {
    super({ ...data, type: "animal" }, eventBus, worldGrid);
    this.species = data.species;
    this.homeRoomId = data.homeRoomId;
    this.wanderRadius = data.wanderRadius;
  }

  tick(): void {
    this.ticksSinceMove++;

    // Animals move more frequently than NPCs (every 8-20 seconds)
    const wanderInterval = 8 + Math.floor(Math.random() * 12);
    if (this.ticksSinceMove < wanderInterval) return;
    this.ticksSinceMove = 0;

    const currentCoord = roomIdToCoord(this.roomId);
    const homeCoord = roomIdToCoord(this.homeRoomId);
    if (!currentCoord || !homeCoord) return;

    const distFromHome = Math.sqrt(
      (currentCoord.x - homeCoord.x) ** 2 + (currentCoord.y - homeCoord.y) ** 2
    );

    const cardinalDirs = [Direction.North, Direction.East, Direction.South, Direction.West];
    let chosenDir: Direction;

    if (distFromHome > this.wanderRadius * 0.8) {
      const dx = homeCoord.x - currentCoord.x;
      const dy = homeCoord.y - currentCoord.y;
      if (Math.abs(dx) > Math.abs(dy)) {
        chosenDir = dx > 0 ? Direction.East : Direction.West;
      } else {
        chosenDir = dy > 0 ? Direction.North : Direction.South;
      }
    } else {
      chosenDir = cardinalDirs[Math.floor(Math.random() * cardinalDirs.length)];
    }

    const vec = DIRECTION_VECTORS[chosenDir];
    if (!vec) return;

    const newCoord = { x: currentCoord.x + vec[0], y: currentCoord.y + vec[1] };
    const newDist = Math.sqrt(
      (newCoord.x - homeCoord.x) ** 2 + (newCoord.y - homeCoord.y) ** 2
    );

    if (newDist > this.wanderRadius) return;

    this.moveTo(coordToRoomId(newCoord), chosenDir);
  }
}
