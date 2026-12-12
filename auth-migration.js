
import { getMigrations } from "better-auth/db/migration";
import { createAuth } from "./auth.js";

export async function runAuthMigrations(env) {
  const auth = createAuth(env);

  const {
    toBeCreated,
    toBeAdded,
    runMigrations
  } = await getMigrations(auth.options);

  if (toBeCreated.length === 0 && toBeAdded.length === 0) {
    return {
      success: true,
      message: "Authentication database is already up to date.",
      created: [],
      updated: []
    };
  }

  await runMigrations();

  return {
    success: true,
    message: "Authentication database migration completed.",
    created: toBeCreated.map(item => item.table),
    updated: toBeAdded.map(item => item.table)
  };
}
