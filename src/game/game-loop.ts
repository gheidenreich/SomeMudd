import type { EventBus } from "./event-bus.js";
import type { WeatherSystem } from "../world/weather.js";
import type { Npc } from "../entity/npc.js";
import type { Animal } from "../entity/animal.js";
import { config } from "../config.js";

export class GameLoop {
  private intervalId: ReturnType<typeof setInterval> | null = null;
  private tickNumber = 0;
  private eventBus: EventBus;
  private weather: WeatherSystem;
  private npcs: Npc[] = [];
  private animals: Animal[] = [];

  constructor(eventBus: EventBus, weather: WeatherSystem) {
    this.eventBus = eventBus;
    this.weather = weather;
  }

  addNpc(npc: Npc): void {
    this.npcs.push(npc);
  }

  addAnimal(animal: Animal): void {
    this.animals.push(animal);
  }

  start(): void {
    if (this.intervalId) return;

    console.log(`[game] Starting game loop (${config.tickIntervalMs}ms tick)`);

    this.intervalId = setInterval(() => {
      this.tick();
    }, config.tickIntervalMs);
  }

  stop(): void {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
      console.log("[game] Game loop stopped");
    }
  }

  private tick(): void {
    this.tickNumber++;

    this.eventBus.emit({ type: "tick", tickNumber: this.tickNumber });

    // Update weather
    this.weather.tick();

    // Update NPCs
    for (const npc of this.npcs) {
      npc.tick();
    }

    // Update animals
    for (const animal of this.animals) {
      animal.tick();
    }
  }

  getTickNumber(): number {
    return this.tickNumber;
  }
}
