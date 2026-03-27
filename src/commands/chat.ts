import type { CommandDef } from "./registry.js";
import { roomIdToCoord, coordToRoomId } from "../common/types.js";
import { applyDirection, Direction } from "../common/directions.js";

export const chatCommands: CommandDef[] = [
  {
    name: "say",
    aliases: ["'"],
    description: "Say something to everyone in the room",
    usage: "say <message>",
    handler: (player, args, ctx) => {
      const message = args.join(" ");
      if (!message) {
        player.sendError("Say what?");
        return;
      }

      ctx.eventBus.emit({
        type: "entity:say",
        entityId: player.id,
        roomId: player.roomId,
        message,
      });

      player.sendText(`You say: "${message}"`);

      // Notify others in the room
      const entityIds = ctx.worldGrid.getEntitiesInRoom(player.roomId);
      for (const eid of entityIds) {
        if (eid === player.id) continue;
        const other = ctx.players.get(eid);
        other?.sendEvent(`${player.name} says: "${message}"`);
      }
    },
  },
  {
    name: "shout",
    aliases: ["yell"],
    description: "Shout something heard in adjacent rooms",
    usage: "shout <message>",
    handler: (player, args, ctx) => {
      const message = args.join(" ");
      if (!message) {
        player.sendError("Shout what?");
        return;
      }

      ctx.eventBus.emit({
        type: "entity:shout",
        entityId: player.id,
        roomId: player.roomId,
        message,
      });

      player.sendText(`You shout: "${message}"`);

      // Notify current room
      const entityIds = ctx.worldGrid.getEntitiesInRoom(player.roomId);
      for (const eid of entityIds) {
        if (eid === player.id) continue;
        const other = ctx.players.get(eid);
        other?.sendEvent(`${player.name} shouts: "${message}"`);
      }

      // Notify adjacent rooms
      const coord = roomIdToCoord(player.roomId);
      if (coord) {
        for (const dir of [Direction.North, Direction.East, Direction.South, Direction.West]) {
          const neighbor = applyDirection(coord, dir);
          if (!neighbor) continue;
          const neighborId = coordToRoomId(neighbor);
          const neighborEntities = ctx.worldGrid.getEntitiesInRoom(neighborId);
          for (const eid of neighborEntities) {
            const other = ctx.players.get(eid);
            other?.sendEvent(`You hear someone shout: "${message}"`);
          }
        }
      }
    },
  },
  {
    name: "whisper",
    aliases: ["tell", "msg"],
    description: "Whisper a private message to a player",
    usage: "whisper <player> <message>",
    handler: (player, args, ctx) => {
      if (args.length < 2) {
        player.sendError("Usage: whisper <player> <message>");
        return;
      }

      const targetName = args[0].toLowerCase();
      const message = args.slice(1).join(" ");

      // Find target player
      let target = null;
      for (const p of ctx.players.values()) {
        if (p.name.toLowerCase() === targetName || p.name.toLowerCase().startsWith(targetName)) {
          target = p;
          break;
        }
      }

      if (!target) {
        player.sendError(`Player "${args[0]}" not found.`);
        return;
      }

      ctx.eventBus.emit({
        type: "entity:whisper",
        entityId: player.id,
        targetId: target.id,
        message,
      });

      player.sendText(`You whisper to ${target.name}: "${message}"`);
      target.sendEvent(`${player.name} whispers to you: "${message}"`);
    },
  },
  {
    name: "who",
    aliases: ["online", "players"],
    description: "See who is online",
    usage: "who",
    handler: (player, _args, ctx) => {
      const lines = ["\x1b[1;33mPlayers Online:\x1b[0m", ""];
      for (const p of ctx.players.values()) {
        const coord = roomIdToCoord(p.roomId);
        const location = coord ? `(${coord.x}, ${coord.y})` : p.roomId;
        lines.push(`  \x1b[1;36m${p.name}\x1b[0m - ${p.role} - ${location}`);
      }
      if (ctx.players.size === 0) {
        lines.push("  No one is online.");
      }
      player.sendText(lines.join("\n"));
    },
  },
];
