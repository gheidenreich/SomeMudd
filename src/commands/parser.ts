import type { Player } from "../entity/player.js";
import type { CommandRegistry } from "./registry.js";
import type { WorldGrid } from "../world/world-grid.js";
import type { EventBus } from "../game/event-bus.js";
import type { WeatherSystem } from "../world/weather.js";

export interface GameContext {
  worldGrid: WorldGrid;
  eventBus: EventBus;
  weather: WeatherSystem;
  players: Map<string, Player>;
  registry: CommandRegistry;
}

export async function parseAndExecute(input: string, player: Player, ctx: GameContext): Promise<void> {
  const trimmed = input.trim();
  if (!trimmed) return;

  const parts = trimmed.split(/\s+/);
  const commandName = parts[0].toLowerCase();
  const args = parts.slice(1);

  const command = ctx.registry.resolve(commandName);
  if (!command) {
    player.sendError(`Unknown command: "${commandName}". Type "help" for available commands.`);
    return;
  }

  if (command.adminOnly && !player.isOwner()) {
    player.sendError("You don't have permission to use that command.");
    return;
  }

  try {
    await command.handler(player, args, ctx);
  } catch (err) {
    console.error(`[command] Error executing "${commandName}":`, err);
    player.sendError("Something went wrong executing that command.");
  }
}
