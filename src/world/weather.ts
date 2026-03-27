import { v4 as uuid } from "uuid";
import type { WeatherBlob, WeatherType, WorldCoord } from "../common/types.js";
import { EventBus } from "../game/event-bus.js";
import { getDb } from "../db/connection.js";

const WEATHER_TYPES: WeatherType[] = ["cloudy", "rain", "heavy_rain", "fog", "storm", "snow", "wind"];

// Predominant wind directions (easterly, northerly, or westerly drift)
const WIND_PATTERNS: [number, number][] = [
  [-0.3, 0],    // easterly (blows west)
  [-0.2, 0.1],  // east-northeast
  [0.3, 0],     // westerly
  [0, 0.2],     // northerly
  [-0.15, -0.1], // east-southeast
];

export class WeatherSystem {
  private blobs: Map<string, WeatherBlob> = new Map();
  private eventBus: EventBus;

  constructor(eventBus: EventBus) {
    this.eventBus = eventBus;
    this.loadFromDb();
  }

  private loadFromDb(): void {
    const db = getDb();
    const rows = db.prepare("SELECT * FROM weather_blobs").all() as any[];
    for (const row of rows) {
      this.blobs.set(row.id, {
        id: row.id,
        centerX: row.center_x,
        centerY: row.center_y,
        radius: row.radius,
        type: row.type as WeatherType,
        windDx: row.wind_dx,
        windDy: row.wind_dy,
        intensity: row.intensity,
      });
    }
  }

  private saveBlob(blob: WeatherBlob): void {
    const db = getDb();
    db.prepare(`
      INSERT OR REPLACE INTO weather_blobs (id, center_x, center_y, radius, type, wind_dx, wind_dy, intensity)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(blob.id, blob.centerX, blob.centerY, blob.radius, blob.type, blob.windDx, blob.windDy, blob.intensity);
  }

  private removeBlob(id: string): void {
    this.blobs.delete(id);
    const db = getDb();
    db.prepare("DELETE FROM weather_blobs WHERE id = ?").run(id);
  }

  getWeatherAt(coord: WorldCoord): { type: WeatherType; intensity: number }[] {
    const results: { type: WeatherType; intensity: number }[] = [];
    for (const blob of this.blobs.values()) {
      const dx = coord.x - blob.centerX;
      const dy = coord.y - blob.centerY;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist <= blob.radius) {
        // Intensity fades toward edges
        const falloff = 1 - (dist / blob.radius);
        results.push({
          type: blob.type,
          intensity: blob.intensity * falloff,
        });
      }
    }
    return results;
  }

  tick(): void {
    const toRemove: string[] = [];

    for (const blob of this.blobs.values()) {
      blob.centerX += blob.windDx;
      blob.centerY += blob.windDy;

      // Slowly shrink blobs
      blob.radius -= 0.01;
      blob.intensity -= 0.002;

      if (blob.radius < 1 || blob.intensity < 0.1) {
        toRemove.push(blob.id);
      } else {
        this.saveBlob(blob);
      }
    }

    for (const id of toRemove) {
      this.removeBlob(id);
    }

    // Occasionally spawn new weather at world edges
    if (Math.random() < 0.05 && this.blobs.size < 20) {
      this.spawnBlob();
    }
  }

  private spawnBlob(): void {
    const wind = WIND_PATTERNS[Math.floor(Math.random() * WIND_PATTERNS.length)];
    const type = WEATHER_TYPES[Math.floor(Math.random() * WEATHER_TYPES.length)];

    // Spawn at a random edge position
    const angle = Math.random() * Math.PI * 2;
    const spawnDist = 25 + Math.random() * 15;

    const blob: WeatherBlob = {
      id: uuid(),
      centerX: Math.cos(angle) * spawnDist,
      centerY: Math.sin(angle) * spawnDist,
      radius: 3 + Math.random() * 8,
      type,
      windDx: wind[0] + (Math.random() - 0.5) * 0.1,
      windDy: wind[1] + (Math.random() - 0.5) * 0.1,
      intensity: 0.4 + Math.random() * 0.6,
    };

    this.blobs.set(blob.id, blob);
    this.saveBlob(blob);
    this.eventBus.emit({ type: "weather:update", blobId: blob.id });
  }

  getBlobs(): WeatherBlob[] {
    return Array.from(this.blobs.values());
  }
}
