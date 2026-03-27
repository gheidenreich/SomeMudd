import type { NpcData, RoomId } from "../common/types.js";
import { roomIdToCoord, coordToRoomId } from "../common/types.js";
import { Direction, DIRECTION_VECTORS } from "../common/directions.js";
import type { EventBus } from "../game/event-bus.js";
import type { WorldGrid } from "../world/world-grid.js";
import { Entity } from "./entity.js";

export class Npc extends Entity {
  homeRoomId: RoomId;
  wanderRadius: number;
  dialogue: string[];
  private ticksSinceMove = 0;

  constructor(data: NpcData, eventBus: EventBus, worldGrid: WorldGrid) {
    super({ ...data, type: "npc" }, eventBus, worldGrid);
    this.homeRoomId = data.homeRoomId;
    this.wanderRadius = data.wanderRadius;
    this.dialogue = data.dialogue ?? [];
  }

  tick(): void {
    this.ticksSinceMove++;

    // NPCs wander every 15-45 seconds
    const wanderInterval = 15 + Math.floor(Math.random() * 30);
    if (this.ticksSinceMove < wanderInterval) return;
    this.ticksSinceMove = 0;

    // Decide whether to wander or head home
    const currentCoord = roomIdToCoord(this.roomId);
    const homeCoord = roomIdToCoord(this.homeRoomId);
    if (!currentCoord || !homeCoord) return;

    const distFromHome = Math.sqrt(
      (currentCoord.x - homeCoord.x) ** 2 + (currentCoord.y - homeCoord.y) ** 2
    );

    // If far from home, bias toward home
    const shouldHeadHome = distFromHome > this.wanderRadius * 0.7;

    const cardinalDirs = [Direction.North, Direction.East, Direction.South, Direction.West];
    let chosenDir: Direction;

    if (shouldHeadHome) {
      // Pick direction that moves toward home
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

    // Don't wander too far
    if (newDist > this.wanderRadius) return;

    this.moveTo(coordToRoomId(newCoord), chosenDir);
  }

  getDialogue(): string | null {
    if (this.dialogue.length === 0) return null;
    return this.dialogue[Math.floor(Math.random() * this.dialogue.length)];
  }
}
