import { v4 as uuid } from "uuid";
import type { PlayerData, PlayerRole, PlayerClass, ItemStack, RoomId, ServerMessage } from "../common/types.js";
import type { EventBus } from "../game/event-bus.js";
import type { WorldGrid } from "../world/world-grid.js";
import { Entity } from "./entity.js";
import { getDb } from "../db/connection.js";
import type WebSocket from "ws";

export class Player extends Entity {
  googleId: string;
  email: string;
  role: PlayerRole;
  gc: number;
  propertyCurrency: number;
  class?: PlayerClass;
  inventory: ItemStack[];
  ws: WebSocket | null = null;

  constructor(data: PlayerData, eventBus: EventBus, worldGrid: WorldGrid) {
    super({ ...data, type: "player" }, eventBus, worldGrid);
    this.googleId = data.googleId;
    this.email = data.email;
    this.role = data.role;
    this.gc = data.gc;
    this.propertyCurrency = data.propertyCurrency;
    this.class = data.class;
    this.inventory = data.inventory;
  }

  send(message: ServerMessage): void {
    if (this.ws && this.ws.readyState === 1) {
      this.ws.send(JSON.stringify(message));
    }
  }

  sendText(text: string): void {
    this.send({ type: "output", text });
  }

  sendEvent(text: string): void {
    this.send({ type: "event", text });
  }

  sendError(text: string): void {
    this.send({ type: "error", text });
  }

  sendSystem(text: string): void {
    this.send({ type: "system", text });
  }

  save(): void {
    const db = getDb();
    db.prepare(`
      UPDATE users SET
        display_name = ?, role = ?, gc = ?, property_currency = ?,
        class = ?, current_room = ?, last_login = datetime('now')
      WHERE id = ?
    `).run(this.name, this.role, this.gc, this.propertyCurrency, this.class ?? null, this.roomId, this.id);
  }

  isOwner(): boolean {
    return this.role === "owner";
  }

  toPlayerData(): PlayerData {
    return {
      ...this.toData(),
      type: "player",
      googleId: this.googleId,
      email: this.email,
      role: this.role,
      gc: this.gc,
      propertyCurrency: this.propertyCurrency,
      class: this.class,
      inventory: this.inventory,
    };
  }

  static loadOrCreate(
    googleId: string,
    email: string,
    displayName: string,
    role: PlayerRole,
    eventBus: EventBus,
    worldGrid: WorldGrid,
  ): Player {
    const db = getDb();
    let row = db.prepare("SELECT * FROM users WHERE google_id = ?").get(googleId) as any | undefined;

    if (!row) {
      const id = uuid();
      db.prepare(`
        INSERT INTO users (id, google_id, email, display_name, role, gc, property_currency, current_room)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `).run(id, googleId, email, displayName, role, role === "owner" ? 99999 : 100, role === "owner" ? 99999 : 0, "world:0,0");
      row = db.prepare("SELECT * FROM users WHERE id = ?").get(id);
    }

    // Load inventory
    const items = db.prepare("SELECT * FROM items WHERE owner_id = ?").all(row.id) as any[];
    const inventory: ItemStack[] = items.map(i => ({
      templateId: i.template_id,
      quantity: i.quantity,
      metadata: i.metadata ? JSON.parse(i.metadata) : undefined,
    }));

    return new Player(
      {
        id: row.id,
        type: "player",
        name: row.display_name,
        roomId: row.current_room,
        description: `A ${row.role} named ${row.display_name}.`,
        googleId: row.google_id,
        email: row.email,
        role: row.role as PlayerRole,
        gc: row.gc,
        propertyCurrency: row.property_currency,
        class: row.class as PlayerClass | undefined,
        inventory,
      },
      eventBus,
      worldGrid,
    );
  }
}
