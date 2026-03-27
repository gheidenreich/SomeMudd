import type { Player } from "../entity/player.js";
import type { GameContext } from "./parser.js";

export type CommandHandler = (player: Player, args: string[], ctx: GameContext) => void | Promise<void>;

export interface CommandDef {
  name: string;
  aliases: string[];
  description: string;
  usage: string;
  adminOnly?: boolean;
  handler: CommandHandler;
}

export class CommandRegistry {
  private commands = new Map<string, CommandDef>();
  private aliases = new Map<string, string>();

  register(def: CommandDef): void {
    this.commands.set(def.name, def);
    for (const alias of def.aliases) {
      this.aliases.set(alias, def.name);
    }
  }

  resolve(input: string): CommandDef | null {
    const name = input.toLowerCase();
    const resolved = this.aliases.get(name) ?? name;
    return this.commands.get(resolved) ?? null;
  }

  getAll(): CommandDef[] {
    return Array.from(this.commands.values());
  }
}
