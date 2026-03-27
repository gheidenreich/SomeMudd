import type { CommandDef } from "./registry.js";
import { Direction, directionFromString } from "../common/directions.js";
import { roomIdToCoord } from "../common/types.js";
import { TERRAIN_INFO } from "../world/terrain.js";
import { describeMovement } from "../world/description.js";
import { buildRoomDescription } from "../world/description.js";
import type { Player } from "../entity/player.js";
import type { GameContext } from "./parser.js";

function movePlayer(player: Player, direction: Direction, ctx: GameContext): void {
  const room = ctx.worldGrid.getRoomById(player.roomId);
  if (!room) {
    player.sendError("You seem to be nowhere. This shouldn't happen.");
    return;
  }

  const targetRoomId = room.exits[direction];
  if (!targetRoomId) {
    player.sendError(`You can't go ${direction} from here.`);
    return;
  }

  const targetRoom = ctx.worldGrid.getRoomById(targetRoomId);
  if (!targetRoom) {
    player.sendError("Something blocks your path.");
    return;
  }

  // Move
  const terrainName = targetRoom.terrain ? TERRAIN_INFO[targetRoom.terrain].name.toLowerCase() : undefined;
  player.sendText(describeMovement(direction, terrainName));
  player.moveTo(targetRoomId, direction);

  // Show new room
  showRoom(player, ctx);

  // Save position
  player.save();
}

export function showRoom(player: Player, ctx: GameContext): void {
  const room = ctx.worldGrid.getRoomById(player.roomId);
  if (!room) return;

  const weather = room.coord ? ctx.weather.getWeatherAt(room.coord) : [];

  // Get entities in the room (excluding self)
  const entityIds = ctx.worldGrid.getEntitiesInRoom(player.roomId);
  const entities = [];
  for (const eid of entityIds) {
    if (eid === player.id) continue;
    const otherPlayer = ctx.players.get(eid);
    if (otherPlayer) {
      entities.push(otherPlayer.toData());
    }
    // TODO: look up NPCs and animals from entity registry
  }

  const desc = buildRoomDescription(room, weather, entities);
  player.sendText(desc);
  player.send({ type: "room", data: room });
}

function makeDirectionCommand(dir: Direction, aliases: string[]): CommandDef {
  return {
    name: dir,
    aliases,
    description: `Move ${dir}`,
    usage: dir,
    handler: (player, _args, ctx) => movePlayer(player, dir, ctx),
  };
}

export const movementCommands: CommandDef[] = [
  makeDirectionCommand(Direction.North, ["n"]),
  makeDirectionCommand(Direction.East, ["e"]),
  makeDirectionCommand(Direction.South, ["s"]),
  makeDirectionCommand(Direction.West, ["w"]),
  makeDirectionCommand(Direction.Up, ["u"]),
  makeDirectionCommand(Direction.Down, ["d"]),
];
