import dotenv from "dotenv";
import path from "path";

dotenv.config();

export const config = {
  google: {
    clientId: process.env.GOOGLE_CLIENT_ID ?? "",
    clientSecret: process.env.GOOGLE_CLIENT_SECRET ?? "",
    callbackUrl: process.env.GOOGLE_CALLBACK_URL ?? "http://localhost:3000/auth/google/callback",
  },
  session: {
    secret: process.env.SESSION_SECRET ?? "dev-secret-change-me",
  },
  ownerEmail: process.env.OWNER_EMAIL ?? "",
  port: parseInt(process.env.PORT ?? "3000", 10),
  host: process.env.HOST ?? "0.0.0.0",
  worldSeed: process.env.WORLD_SEED ?? "somemudd42",
  dbPath: process.env.DB_PATH ?? path.join(process.cwd(), "data", "somemudd.db"),
  tickIntervalMs: parseInt(process.env.TICK_INTERVAL_MS ?? "1000", 10),
};
