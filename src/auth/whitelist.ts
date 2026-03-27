import { getDb } from "../db/connection.js";
import { config } from "../config.js";
import type { PlayerRole } from "../common/types.js";

export function isWhitelisted(email: string): boolean {
  // Owner is always whitelisted
  if (email.toLowerCase() === config.ownerEmail.toLowerCase()) return true;

  const db = getDb();
  const row = db.prepare("SELECT email FROM auth_whitelist WHERE email = ?")
    .get(email.toLowerCase());
  return !!row;
}

export function getRoleForEmail(email: string): PlayerRole {
  if (email.toLowerCase() === config.ownerEmail.toLowerCase()) return "owner";
  return "visitor";
}
