import type { EntityData, EntityId, RoomId } from "../common/types.js";
import type { Direction } from "../common/directions.js";
import { OPPOSITE_DIRECTION } from "../common/directions.js";
import type { EventBus } from "../game/event-bus.js";
import type { WorldGrid } from "../world/world-grid.js";

export class Entity {
  readonly id: EntityId;
  name: string;
  type: EntityData["type"];
  roomId: RoomId;
  description: string;

  protected eventBus: EventBus;
  protected worldGrid: WorldGrid;

  constructor(data: EntityData, eventBus: EventBus, worldGrid: WorldGrid) {
    this.id = data.id;
    this.name = data.name;
    this.type = data.type;
    this.roomId = data.roomId;
    this.description = data.description;
    this.eventBus = eventBus;
    this.worldGrid = worldGrid;

    // Register in initial room
    this.worldGrid.addEntityToRoom(this.roomId, this.id);
  }

  moveTo(newRoomId: RoomId, direction?: Direction): boolean {
    const newRoom = this.worldGrid.getRoomById(newRoomId);
    if (!newRoom) return false;

    const oldRoomId = this.roomId;

    // Leave old room
    this.worldGrid.removeEntityFromRoom(oldRoomId, this.id);
    this.eventBus.emit({
      type: "entity:leave-room",
      entityId: this.id,
      roomId: oldRoomId,
      direction,
    });

    // Enter new room
    this.roomId = newRoomId;
    this.worldGrid.addEntityToRoom(newRoomId, this.id);
    this.eventBus.emit({
      type: "entity:enter-room",
      entityId: this.id,
      roomId: newRoomId,
      from: direction ? OPPOSITE_DIRECTION[direction] : undefined,
    });

    return true;
  }

  toData(): EntityData {
    return {
      id: this.id,
      type: this.type,
      name: this.name,
      roomId: this.roomId,
      description: this.description,
    };
  }
}
