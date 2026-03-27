import type { CommandDef } from "./registry.js";
import { getDb } from "../db/connection.js";
import { roomIdToCoord, coordToRoomId } from "../common/types.js";

export const adminCommands: CommandDef[] = [
  {
    name: "whitelist",
    aliases: ["wl"],
    description: "Add or remove an email from the whitelist",
    usage: "whitelist add|remove <email>",
    adminOnly: true,
    handler: (player, args, _ctx) => {
      if (args.length < 2) {
        player.sendError("Usage: whitelist add|remove <email>");
        return;
      }

      const action = args[0].toLowerCase();
      const email = args[1].toLowerCase();
      const db = getDb();

      if (action === "add") {
        db.prepare("INSERT OR IGNORE INTO auth_whitelist (email, added_by) VALUES (?, ?)")
          .run(email, player.id);
        player.sendSystem(`Added ${email} to whitelist.`);
      } else if (action === "remove") {
        db.prepare("DELETE FROM auth_whitelist WHERE email = ?").run(email);
        player.sendSystem(`Removed ${email} from whitelist.`);
      } else {
        player.sendError("Usage: whitelist add|remove <email>");
      }
    },
  },
  {
    name: "setdesc",
    aliases: [],
    description: "Set the description of the current world tile",
    usage: "setdesc <description>",
    adminOnly: true,
    handler: (player, args, ctx) => {
      const desc = args.join(" ");
      if (!desc) {
        player.sendError("Usage: setdesc <description>");
        return;
      }

      const coord = roomIdToCoord(player.roomId);
      if (!coord) {
        player.sendError("You can only set descriptions for world tiles.");
        return;
      }

      const db = getDb();
      db.prepare(`
        INSERT INTO world_tiles (x, y, description_override)
        VALUES (?, ?, ?)
        ON CONFLICT(x, y) DO UPDATE SET description_override = excluded.description_override
      `).run(coord.x, coord.y, desc);

      ctx.worldGrid.invalidateRoom(coord);
      player.sendSystem("Room description updated.");
    },
  },
  {
    name: "setname",
    aliases: [],
    description: "Set the name/title of the current world tile",
    usage: "setname <name>",
    adminOnly: true,
    handler: (player, args, ctx) => {
      const name = args.join(" ");
      if (!name) {
        player.sendError("Usage: setname <name>");
        return;
      }

      // For now, names are stored via description overrides
      // This would need a name column added to world_tiles
      player.sendSystem(`Tile naming is coming soon. Use setdesc for now.`);
    },
  },
  {
    name: "teleport",
    aliases: ["tp"],
    description: "Teleport to coordinates",
    usage: "teleport <x> <y>",
    adminOnly: true,
    handler: async (player, args, ctx) => {
      if (args.length < 2) {
        player.sendError("Usage: teleport <x> <y>");
        return;
      }

      const x = parseInt(args[0], 10);
      const y = parseInt(args[1], 10);
      if (isNaN(x) || isNaN(y)) {
        player.sendError("Coordinates must be numbers.");
        return;
      }

      const roomId = coordToRoomId({ x, y });
      player.moveTo(roomId);
      player.save();

      // Inline room display to avoid circular dep with movement.ts
      const room = ctx.worldGrid.getRoomById(player.roomId);
      if (room) {
        const weather = room.coord ? ctx.weather.getWeatherAt(room.coord) : [];
        const { buildRoomDescription } = await import("../world/description.js");
        const entityIds = ctx.worldGrid.getEntitiesInRoom(player.roomId);
        const entities = [];
        for (const eid of entityIds) {
          if (eid === player.id) continue;
          const other = ctx.players.get(eid);
          if (other) entities.push(other.toData());
        }
        player.sendText(buildRoomDescription(room, weather, entities));
        player.send({ type: "room", data: room });
      }
      player.sendSystem(`Teleported to (${x}, ${y}).`);
    },
  },
  {
    name: "grant",
    aliases: [],
    description: "Grant GC or property currency to a player",
    usage: "grant <player> gc|pc <amount>",
    adminOnly: true,
    handler: (player, args, ctx) => {
      if (args.length < 3) {
        player.sendError("Usage: grant <player> gc|pc <amount>");
        return;
      }

      const targetName = args[0].toLowerCase();
      const currency = args[1].toLowerCase();
      const amount = parseInt(args[2], 10);

      if (isNaN(amount) || amount <= 0) {
        player.sendError("Amount must be a positive number.");
        return;
      }

      let target = null;
      for (const p of ctx.players.values()) {
        if (p.name.toLowerCase() === targetName) {
          target = p;
          break;
        }
      }

      if (!target) {
        player.sendError(`Player "${args[0]}" not found online.`);
        return;
      }

      if (currency === "gc") {
        target.gc += amount;
        target.save();
        player.sendSystem(`Granted ${amount} GC to ${target.name}.`);
        target.sendSystem(`You received ${amount} GC from ${player.name}.`);
      } else if (currency === "pc") {
        target.propertyCurrency += amount;
        target.save();
        player.sendSystem(`Granted ${amount} PC to ${target.name}.`);
        target.sendSystem(`You received ${amount} Property Currency from ${player.name}.`);
      } else {
        player.sendError('Currency must be "gc" or "pc".');
      }
    },
  },
];
