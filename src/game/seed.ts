import { v4 as uuid } from "uuid";
import { getDb } from "../db/connection.js";
import type { EventBus } from "./event-bus.js";
import type { WorldGrid } from "../world/world-grid.js";
import type { GameLoop } from "./game-loop.js";
import { Npc } from "../entity/npc.js";
import { Animal } from "../entity/animal.js";

export function seedWorld(eventBus: EventBus, worldGrid: WorldGrid, gameLoop: GameLoop): void {
  const db = getDb();

  // Check if already seeded
  const npcCount = (db.prepare("SELECT COUNT(*) as count FROM npcs").get() as any).count;
  if (npcCount > 0) {
    // Load existing NPCs and animals
    loadExistingEntities(eventBus, worldGrid, gameLoop);
    return;
  }

  console.log("[seed] Seeding world with NPCs and animals...");

  // Create NPCs
  const npcsToSeed = [
    {
      name: "Old Thom",
      description: "A weathered old man with kind eyes and a pipe perpetually in hand. He seems to know everyone's business.",
      homeRoom: "world:0,0",
      wanderRadius: 2,
      dialogue: [
        "Welcome to town, traveler. The square's been here longer than any of us.",
        "Watch the weather coming from the east. Storms have been fierce lately.",
        "If you're looking to settle, there's good land to the north. Fertile ground.",
        "The merchant's been complaining about the roads again. Some things never change.",
      ],
    },
    {
      name: "Mira the Merchant",
      description: "A sharp-eyed woman in practical clothes, always with a ledger tucked under her arm.",
      homeRoom: "world:1,0",
      wanderRadius: 3,
      dialogue: [
        "Looking to buy? I've got the best prices east of the river.",
        "Business has been steady. New faces every week.",
        "If you find anything interesting out there, bring it to me first.",
        "The hills north of here are full of good stone for building.",
      ],
    },
    {
      name: "Guard Brennan",
      description: "A tall, broad-shouldered guard in worn leather armor. He watches the road with practiced vigilance.",
      homeRoom: "world:0,1",
      wanderRadius: 2,
      dialogue: [
        "All's quiet on the north road. For now.",
        "Keep your wits about you if you venture into the deep forest.",
        "We don't get much trouble here. I aim to keep it that way.",
      ],
    },
  ];

  for (const npcData of npcsToSeed) {
    const id = uuid();
    db.prepare(`
      INSERT INTO npcs (id, name, description, home_room, current_room, wander_radius, dialogue)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(id, npcData.name, npcData.description, npcData.homeRoom, npcData.homeRoom, npcData.wanderRadius, JSON.stringify(npcData.dialogue));

    const npc = new Npc(
      {
        id,
        type: "npc",
        name: npcData.name,
        description: npcData.description,
        roomId: npcData.homeRoom,
        homeRoomId: npcData.homeRoom,
        wanderRadius: npcData.wanderRadius,
        dialogue: npcData.dialogue,
      },
      eventBus,
      worldGrid,
    );
    gameLoop.addNpc(npc);
  }

  // Create animals
  const animalsToSeed = [
    { name: "squirrel", species: "squirrel", description: "A bushy-tailed grey squirrel, darting about nervously.", homeRoom: "world:0,0", wanderRadius: 4 },
    { name: "tabby cat", species: "cat", description: "A plump tabby cat with an air of supreme indifference.", homeRoom: "world:1,0", wanderRadius: 3 },
    { name: "crow", species: "crow", description: "A glossy black crow, watching everything with intelligent eyes.", homeRoom: "world:0,1", wanderRadius: 6 },
    { name: "stray dog", species: "dog", description: "A friendly mutt with a wagging tail and hopeful eyes.", homeRoom: "world:-1,0", wanderRadius: 4 },
    { name: "rabbit", species: "rabbit", description: "A small brown rabbit, nose twitching.", homeRoom: "world:0,-1", wanderRadius: 5 },
  ];

  for (const animalData of animalsToSeed) {
    const id = uuid();
    db.prepare(`
      INSERT INTO animals (id, name, description, species, home_room, current_room, wander_radius)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(id, animalData.name, animalData.description, animalData.species, animalData.homeRoom, animalData.homeRoom, animalData.wanderRadius);

    const animal = new Animal(
      {
        id,
        type: "animal",
        name: animalData.name,
        description: animalData.description,
        roomId: animalData.homeRoom,
        species: animalData.species,
        homeRoomId: animalData.homeRoom,
        wanderRadius: animalData.wanderRadius,
      },
      eventBus,
      worldGrid,
    );
    gameLoop.addAnimal(animal);
  }

  console.log(`[seed] Created ${npcsToSeed.length} NPCs and ${animalsToSeed.length} animals`);
}

function loadExistingEntities(eventBus: EventBus, worldGrid: WorldGrid, gameLoop: GameLoop): void {
  const db = getDb();

  const npcs = db.prepare("SELECT * FROM npcs").all() as any[];
  for (const row of npcs) {
    const npc = new Npc(
      {
        id: row.id,
        type: "npc",
        name: row.name,
        description: row.description,
        roomId: row.current_room,
        homeRoomId: row.home_room,
        wanderRadius: row.wander_radius,
        dialogue: JSON.parse(row.dialogue),
      },
      eventBus,
      worldGrid,
    );
    gameLoop.addNpc(npc);
  }

  const animals = db.prepare("SELECT * FROM animals").all() as any[];
  for (const row of animals) {
    const animal = new Animal(
      {
        id: row.id,
        type: "animal",
        name: row.name,
        description: row.description,
        roomId: row.current_room,
        species: row.species,
        homeRoomId: row.home_room,
        wanderRadius: row.wander_radius,
      },
      eventBus,
      worldGrid,
    );
    gameLoop.addAnimal(animal);
  }

  console.log(`[seed] Loaded ${npcs.length} NPCs and ${animals.length} animals`);
}
