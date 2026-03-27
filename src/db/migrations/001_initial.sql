-- Auth whitelist
CREATE TABLE IF NOT EXISTS auth_whitelist (
  email         TEXT PRIMARY KEY,
  added_by      TEXT NOT NULL,
  added_at      TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Users
CREATE TABLE IF NOT EXISTS users (
  id            TEXT PRIMARY KEY,
  google_id     TEXT UNIQUE NOT NULL,
  email         TEXT UNIQUE NOT NULL,
  display_name  TEXT NOT NULL,
  role          TEXT NOT NULL DEFAULT 'visitor',
  gc            INTEGER NOT NULL DEFAULT 100,
  property_currency INTEGER NOT NULL DEFAULT 0,
  class         TEXT,
  current_room  TEXT NOT NULL DEFAULT 'world:0,0',
  created_at    TEXT NOT NULL DEFAULT (datetime('now')),
  last_login    TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Persistent world tile overrides (sparse -- most tiles are procedural)
CREATE TABLE IF NOT EXISTS world_tiles (
  x             INTEGER NOT NULL,
  y             INTEGER NOT NULL,
  owner_id      TEXT REFERENCES users(id),
  terrain_override TEXT,
  description_override TEXT,
  built_structures TEXT, -- JSON array of structure references
  PRIMARY KEY (x, y)
);

-- Buildings placed on tiles
CREATE TABLE IF NOT EXISTS buildings (
  id            TEXT PRIMARY KEY,
  tile_x        INTEGER NOT NULL,
  tile_y        INTEGER NOT NULL,
  owner_id      TEXT NOT NULL REFERENCES users(id),
  name          TEXT NOT NULL,
  entry_side    TEXT NOT NULL,
  blueprint     TEXT NOT NULL DEFAULT '{}',
  created_at    TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Interior rooms within buildings
CREATE TABLE IF NOT EXISTS building_rooms (
  id            TEXT PRIMARY KEY,
  building_id   TEXT NOT NULL REFERENCES buildings(id),
  slug          TEXT NOT NULL,
  name          TEXT NOT NULL,
  description   TEXT NOT NULL,
  exits         TEXT NOT NULL DEFAULT '{}',
  UNIQUE (building_id, slug)
);

-- Items in player inventories
CREATE TABLE IF NOT EXISTS items (
  id            TEXT PRIMARY KEY,
  owner_id      TEXT NOT NULL REFERENCES users(id),
  template_id   TEXT NOT NULL,
  quantity      INTEGER NOT NULL DEFAULT 1,
  metadata      TEXT
);

-- Weather blobs (persisted across restarts)
CREATE TABLE IF NOT EXISTS weather_blobs (
  id            TEXT PRIMARY KEY,
  center_x      REAL NOT NULL,
  center_y      REAL NOT NULL,
  radius        REAL NOT NULL,
  type          TEXT NOT NULL,
  wind_dx       REAL NOT NULL,
  wind_dy       REAL NOT NULL,
  intensity     REAL NOT NULL,
  created_at    TEXT NOT NULL DEFAULT (datetime('now'))
);

-- NPCs
CREATE TABLE IF NOT EXISTS npcs (
  id            TEXT PRIMARY KEY,
  name          TEXT NOT NULL,
  description   TEXT NOT NULL DEFAULT '',
  home_room     TEXT NOT NULL,
  current_room  TEXT NOT NULL,
  wander_radius INTEGER NOT NULL DEFAULT 3,
  dialogue      TEXT NOT NULL DEFAULT '[]',
  species       TEXT
);

-- Animals
CREATE TABLE IF NOT EXISTS animals (
  id            TEXT PRIMARY KEY,
  name          TEXT NOT NULL,
  description   TEXT NOT NULL DEFAULT '',
  species       TEXT NOT NULL,
  home_room     TEXT NOT NULL,
  current_room  TEXT NOT NULL,
  wander_radius INTEGER NOT NULL DEFAULT 5
);
