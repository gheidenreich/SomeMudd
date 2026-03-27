import http from "http";
import { config } from "./config.js";
import { runMigrations } from "./db/migrate.js";
import { EventBus } from "./game/event-bus.js";
import { WorldGrid } from "./world/world-grid.js";
import { WeatherSystem } from "./world/weather.js";
import { GameLoop } from "./game/game-loop.js";
import { CommandRegistry } from "./commands/registry.js";
import { movementCommands } from "./commands/movement.js";
import { lookCommand } from "./commands/look.js";
import { chatCommands } from "./commands/chat.js";
import { generalCommands } from "./commands/general.js";
import { adminCommands } from "./commands/admin.js";
import { createHttpServer } from "./server/http.js";
import { createWebSocketServer } from "./server/websocket.js";
import { seedWorld } from "./game/seed.js";
import type { Player } from "./entity/player.js";
import type { GameContext } from "./commands/parser.js";
import { describeEntityArrival, describeEntityDeparture } from "./world/description.js";

// ── Initialize ───────────────────────────────────────────────────────

console.log("[init] Starting SomeMudd...");

// Database
runMigrations();

// Core systems
const eventBus = new EventBus();
const worldGrid = new WorldGrid();
const weather = new WeatherSystem(eventBus);
const gameLoop = new GameLoop(eventBus, weather);

// Command registry
const registry = new CommandRegistry();
for (const cmd of [...movementCommands, lookCommand, ...chatCommands, ...generalCommands, ...adminCommands]) {
  registry.register(cmd);
}

// Game context shared across systems
const players = new Map<string, Player>();
const ctx: GameContext = {
  worldGrid,
  eventBus,
  weather,
  players,
  registry,
};

// ── Event Handlers ───────────────────────────────────────────────────

// Notify players when entities enter/leave rooms
eventBus.on("entity:enter-room", (event) => {
  const entityIds = worldGrid.getEntitiesInRoom(event.roomId);
  for (const eid of entityIds) {
    if (eid === event.entityId) continue;
    const player = players.get(eid);
    if (player) {
      // Find the name of the entity that entered
      const enteringPlayer = players.get(event.entityId);
      const name = enteringPlayer?.name ?? "Something";
      player.sendEvent(describeEntityArrival(name, event.from));
    }
  }
});

eventBus.on("entity:leave-room", (event) => {
  const entityIds = worldGrid.getEntitiesInRoom(event.roomId);
  for (const eid of entityIds) {
    if (eid === event.entityId) continue;
    const player = players.get(eid);
    if (player) {
      const leavingPlayer = players.get(event.entityId);
      const name = leavingPlayer?.name ?? "Something";
      player.sendEvent(describeEntityDeparture(name, event.direction));
    }
  }
});

// ── Seed World ───────────────────────────────────────────────────────

seedWorld(eventBus, worldGrid, gameLoop);

// ── HTTP + WebSocket Server ──────────────────────────────────────────

const app = createHttpServer();
const server = http.createServer(app);
createWebSocketServer(server, ctx);

// ── Start ────────────────────────────────────────────────────────────

gameLoop.start();

server.listen(config.port, config.host, () => {
  console.log(`[server] SomeMudd running on http://${config.host}:${config.port}`);
  console.log(`[server] WebSocket available at ws://${config.host}:${config.port}/ws`);
  if (!config.google.clientId) {
    console.log("[server] Google OAuth not configured - running in dev mode");
    console.log("[server] Connect via WebSocket directly (no auth required)");
  }
});

// Graceful shutdown
process.on("SIGINT", () => {
  console.log("\n[server] Shutting down...");
  gameLoop.stop();
  server.close();
  process.exit(0);
});

process.on("SIGTERM", () => {
  console.log("[server] Shutting down...");
  gameLoop.stop();
  server.close();
  process.exit(0);
});
