/**
 * Creates the database (if missing), applies db/schema.sql, and seeds the game
 * registry, shop catalogue and (optionally) sample editorial content.
 *
 *   npm run db:setup              # schema + games + shop catalogue
 *   npm run db:setup -- --samples # also sample posts (replace before launch)
 *
 * Reads the same DATABASE_URL / MYSQL_* variables as the app (.env.local).
 */
import { readFileSync, existsSync } from "node:fs";
import path from "node:path";
import mysql from "mysql2/promise";
import { splitStatements } from "../lib/sql-split";

function loadEnv() {
  for (const f of [".env.local", ".env"]) {
    const p = path.join(process.cwd(), f);
    if (!existsSync(p)) continue;
    for (const line of readFileSync(p, "utf8").split(/\r?\n/)) {
      const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
      if (m && process.env[m[1]] === undefined) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
    }
  }
}

async function main() {
  loadEnv();
  if (!process.env.DATABASE_URL) {
    // Create the database on a local/self-hosted server if it doesn't exist (hosted MySQL: it already has one).
    const dbName = process.env.MYSQL_DATABASE || "ultimatumroom";
    if (!/^[A-Za-z0-9_]+$/.test(dbName)) throw new Error("MYSQL_DATABASE may only contain letters, numbers and _");
    const server = await mysql.createConnection({
      host: process.env.MYSQL_HOST || "localhost", port: Number(process.env.MYSQL_PORT || 3306),
      user: process.env.MYSQL_USER || "root", password: process.env.MYSQL_PASSWORD || "",
      ...(process.env.MYSQL_SSL === "true" ? { ssl: { rejectUnauthorized: true } } : {}),
    });
    await server.query(`CREATE DATABASE IF NOT EXISTS \`${dbName}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci`);
    await server.end();
  }

  const { getPool } = await import("../lib/db");
  const pool = getPool();
  const statements = splitStatements(readFileSync(path.join(process.cwd(), "db", "schema.sql"), "utf8"));
  for (const s of statements) await pool.query(s);
  console.log(`✓ schema applied (${statements.length} statements)`);

  const { seedCore, seedSamples } = await import("../db/seed");
  await seedCore();
  console.log("✓ games, shop catalogue and settings seeded");
  if (process.argv.includes("--samples")) {
    await seedSamples();
    console.log("✓ sample editorial posts seeded");
  }
  await pool.end();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
