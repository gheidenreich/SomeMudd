import type { GameEvent } from "../common/types.js";

type EventHandler<T extends GameEvent["type"] = GameEvent["type"]> = (
  event: Extract<GameEvent, { type: T }>
) => void;

export class EventBus {
  private handlers = new Map<string, Set<EventHandler<any>>>();

  on<T extends GameEvent["type"]>(type: T, handler: EventHandler<T>): () => void {
    if (!this.handlers.has(type)) {
      this.handlers.set(type, new Set());
    }
    this.handlers.get(type)!.add(handler);

    // Return unsubscribe function
    return () => {
      this.handlers.get(type)?.delete(handler);
    };
  }

  emit(event: GameEvent): void {
    const handlers = this.handlers.get(event.type);
    if (!handlers) return;
    for (const handler of handlers) {
      try {
        handler(event);
      } catch (err) {
        console.error(`[event-bus] Error in handler for ${event.type}:`, err);
      }
    }
  }

  removeAllListeners(): void {
    this.handlers.clear();
  }
}
