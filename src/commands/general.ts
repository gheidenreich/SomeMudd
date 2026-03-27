import type { CommandDef } from "./registry.js";
import type { GameContext } from "./parser.js";

export const generalCommands: CommandDef[] = [
  {
    name: "help",
    aliases: ["?", "commands"],
    description: "Show available commands",
    usage: "help [command]",
    handler: (player, args, ctx) => {
      if (args.length > 0) {
        const cmd = ctx.registry.resolve(args[0]);
        if (cmd) {
          player.sendText([
            `\x1b[1;33m${cmd.name}\x1b[0m`,
            cmd.description,
            `Usage: ${cmd.usage}`,
            cmd.aliases.length > 0 ? `Aliases: ${cmd.aliases.join(", ")}` : "",
            cmd.adminOnly ? "(Admin only)" : "",
          ].filter(Boolean).join("\n"));
        } else {
          player.sendError(`Unknown command: "${args[0]}"`);
        }
        return;
      }

      const commands = ctx.registry.getAll()
        .filter(c => !c.adminOnly || player.isOwner());

      const lines = ["\x1b[1;33mAvailable Commands:\x1b[0m", ""];

      // Group commands
      const movement = commands.filter(c => ["north", "east", "south", "west", "up", "down"].includes(c.name));
      const comm = commands.filter(c => ["say", "shout", "whisper", "who"].includes(c.name));
      const info = commands.filter(c => ["look", "help", "inventory", "stats"].includes(c.name));
      const admin = commands.filter(c => c.adminOnly);
      const other = commands.filter(c =>
        !movement.includes(c) && !comm.includes(c) && !info.includes(c) && !admin.includes(c)
      );

      if (movement.length > 0) {
        lines.push("\x1b[1mMovement:\x1b[0m  n, s, e, w, u, d");
      }
      if (info.length > 0) {
        lines.push("\x1b[1mInfo:\x1b[0m      " + info.map(c => c.name).join(", "));
      }
      if (comm.length > 0) {
        lines.push("\x1b[1mChat:\x1b[0m      " + comm.map(c => c.name).join(", "));
      }
      if (other.length > 0) {
        lines.push("\x1b[1mOther:\x1b[0m     " + other.map(c => c.name).join(", "));
      }
      if (admin.length > 0 && player.isOwner()) {
        lines.push("\x1b[1mAdmin:\x1b[0m     " + admin.map(c => c.name).join(", "));
      }

      lines.push("");
      lines.push('Type "help <command>" for details.');

      player.sendText(lines.join("\n"));
    },
  },
  {
    name: "inventory",
    aliases: ["inv", "i"],
    description: "Show your inventory",
    usage: "inventory",
    handler: (player, _args, _ctx) => {
      const lines = ["\x1b[1;33mInventory:\x1b[0m", ""];

      if (player.inventory.length === 0) {
        lines.push("  Your pockets are empty.");
      } else {
        for (const item of player.inventory) {
          const qty = item.quantity > 1 ? ` (x${item.quantity})` : "";
          lines.push(`  ${item.templateId}${qty}`);
        }
      }

      lines.push("");
      lines.push(`\x1b[1mGold:\x1b[0m ${player.gc} GC`);
      lines.push(`\x1b[1mProperty Currency:\x1b[0m ${player.propertyCurrency} PC`);

      player.sendText(lines.join("\n"));
    },
  },
  {
    name: "stats",
    aliases: ["stat", "score"],
    description: "Show your character stats",
    usage: "stats",
    handler: (player, _args, _ctx) => {
      const lines = [
        `\x1b[1;33m${player.name}\x1b[0m`,
        "",
        `  Role: ${player.role}`,
        `  Class: ${player.class ?? "none (use 'class' to choose)"}`,
        `  Gold: ${player.gc} GC`,
        `  Property Currency: ${player.propertyCurrency} PC`,
        `  Items: ${player.inventory.length}`,
      ];
      player.sendText(lines.join("\n"));
    },
  },
  {
    name: "class",
    aliases: ["chooseclass"],
    description: "Choose or view your class",
    usage: "class [explorer|merchant|builder|ranger]",
    handler: (player, args, _ctx) => {
      const classes = ["explorer", "merchant", "builder", "ranger"] as const;
      const classDescriptions: Record<string, string> = {
        explorer: "Bonus to discovery range and movement speed. Finds hidden paths.",
        merchant: "Better shop prices and bonus starting gold. Can appraise items.",
        builder: "Reduced building costs and faster construction. Blueprint bonuses.",
        ranger: "Befriend animals, track NPCs, and survive harsh terrain.",
      };

      if (args.length === 0) {
        if (player.class) {
          player.sendText(`Your class is \x1b[1m${player.class}\x1b[0m.\n${classDescriptions[player.class]}`);
        } else {
          const lines = ["\x1b[1;33mChoose a Class:\x1b[0m", ""];
          for (const c of classes) {
            lines.push(`  \x1b[1m${c}\x1b[0m - ${classDescriptions[c]}`);
          }
          lines.push("");
          lines.push('Type "class <name>" to choose.');
          player.sendText(lines.join("\n"));
        }
        return;
      }

      const choice = args[0].toLowerCase();
      if (!classes.includes(choice as any)) {
        player.sendError(`Invalid class. Choose from: ${classes.join(", ")}`);
        return;
      }

      if (player.class) {
        player.sendError(`You are already a ${player.class}. Class changes are not yet available.`);
        return;
      }

      player.class = choice as typeof classes[number];
      player.save();
      player.sendSystem(`You are now a \x1b[1m${player.class}\x1b[0m! ${classDescriptions[player.class]}`);
    },
  },
];
