import { WebSocketServer, WebSocket } from "ws";
import type { Server } from "http";
import type { GameContext } from "../commands/parser.js";
import { parseAndExecute } from "../commands/parser.js";
import { showRoom } from "../commands/movement.js";
import { Player } from "../entity/player.js";
import { getRoleForEmail } from "../auth/whitelist.js";
import type { ClientMessage } from "../common/types.js";
import type { IncomingMessage } from "http";

// Parse session cookie from upgrade request
function parseSessionUser(req: IncomingMessage): any {
  // The session is attached by express-session middleware during HTTP upgrade
  // We access it from the request object that was processed by the express app
  return (req as any).session?.passport?.user;
}

export function createWebSocketServer(server: Server, ctx: GameContext): WebSocketServer {
  const wss = new WebSocketServer({ noServer: true });

  // Handle upgrade
  server.on("upgrade", (req, socket, head) => {
    // Only accept /ws path
    if (req.url !== "/ws") {
      socket.destroy();
      return;
    }

    wss.handleUpgrade(req, socket, head, (ws) => {
      wss.emit("connection", ws, req);
    });
  });

  wss.on("connection", (ws: WebSocket, req: IncomingMessage) => {
    const user = parseSessionUser(req);

    if (!user) {
      // Allow dev mode connection without auth
      handleDevConnection(ws, ctx);
      return;
    }

    handleAuthenticatedConnection(ws, user, ctx);
  });

  return wss;
}

function handleAuthenticatedConnection(ws: WebSocket, user: any, ctx: GameContext): void {
  const role = getRoleForEmail(user.email);
  const player = Player.loadOrCreate(
    user.googleId,
    user.email,
    user.displayName,
    role,
    ctx.eventBus,
    ctx.worldGrid,
  );

  setupPlayerConnection(ws, player, ctx);
}

function handleDevConnection(ws: WebSocket, ctx: GameContext): void {
  // Dev mode: create a temporary player
  const player = Player.loadOrCreate(
    "dev-" + Date.now(),
    "dev@localhost",
    "Wanderer",
    "visitor",
    ctx.eventBus,
    ctx.worldGrid,
  );

  setupPlayerConnection(ws, player, ctx);
}

function setupPlayerConnection(ws: WebSocket, player: Player, ctx: GameContext): void {
  player.ws = ws;
  ctx.players.set(player.id, player);

  // Announce arrival
  ctx.eventBus.emit({
    type: "player:connected",
    entityId: player.id,
  });

  // Welcome message
  player.sendSystem(`Welcome to SomeMudd, ${player.name}!`);
  player.sendSystem('Type "help" for available commands.');
  player.sendText("");

  // Show current room
  showRoom(player, ctx);

  // Notify others in the room
  const entityIds = ctx.worldGrid.getEntitiesInRoom(player.roomId);
  for (const eid of entityIds) {
    if (eid === player.id) continue;
    const other = ctx.players.get(eid);
    other?.sendEvent(`${player.name} has connected.`);
  }

  // Handle messages
  ws.on("message", (data) => {
    try {
      const msg = JSON.parse(data.toString()) as ClientMessage;
      if (msg.type === "command") {
        parseAndExecute(msg.input, player, ctx);
      }
    } catch (err) {
      console.error("[ws] Error processing message:", err);
    }
  });

  // Handle disconnect
  ws.on("close", () => {
    // Notify others
    const entityIds = ctx.worldGrid.getEntitiesInRoom(player.roomId);
    for (const eid of entityIds) {
      if (eid === player.id) continue;
      const other = ctx.players.get(eid);
      other?.sendEvent(`${player.name} has disconnected.`);
    }

    ctx.eventBus.emit({
      type: "player:disconnected",
      entityId: player.id,
    });

    player.ws = null;
    player.save();
    ctx.worldGrid.removeEntityFromRoom(player.roomId, player.id);
    ctx.players.delete(player.id);
  });
}
