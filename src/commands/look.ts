import type { CommandDef } from "./registry.js";
import { showRoom } from "./movement.js";

export const lookCommand: CommandDef = {
  name: "look",
  aliases: ["l", "examine", "ex"],
  description: "Look around the current room or examine something",
  usage: "look [target]",
  handler: (player, args, ctx) => {
    if (args.length === 0) {
      showRoom(player, ctx);
      return;
    }

    const target = args.join(" ").toLowerCase();

    // Look at another player in the room
    const entityIds = ctx.worldGrid.getEntitiesInRoom(player.roomId);
    for (const eid of entityIds) {
      if (eid === player.id) continue;
      const otherPlayer = ctx.players.get(eid);
      if (otherPlayer && otherPlayer.name.toLowerCase().includes(target)) {
        player.sendText(`You see ${otherPlayer.name}. ${otherPlayer.description}`);
        return;
      }
    }

    player.sendError(`You don't see "${target}" here.`);
  },
};
