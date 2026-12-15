/**
 * Creates the database (if missing), applies db/schema.sql, and seeds the game
 * registry, shop catalogue and (optionally) sample editorial content.
 *
 *   npm run db:setup              # schema + games + shop catalogue
 *   npm run db:setup -- --samples # also sample posts (replace before launch)
 *
 * Reads the same MSSQL_* / DATABASE_URL variables as the app (.env.local).
 */
import { readFileSync, existsSync } from "node:fs";
import path from "node:path";
import sql from "mssql";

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
  const dbName = process.env.MSSQL_DATABASE || "UltimatumRoom";
  if (!process.env.DATABASE_URL) {
    // Create the database on a local/self-hosted server if it doesn't exist (Azure SQL: create it in the portal).
    const master = await new sql.ConnectionPool({
      server: process.env.MSSQL_HOST || "localhost", port: Number(process.env.MSSQL_PORT || 1433),
      user: process.env.MSSQL_USER || "sa", password: process.env.MSSQL_PASSWORD || "", database: "master",
      options: { encrypt: process.env.MSSQL_ENCRYPT !== "false", trustServerCertificate: process.env.MSSQL_TRUST_SERVER_CERTIFICATE === "true" },
    }).connect();
    if (!/^[A-Za-z0-9_]+$/.test(dbName)) throw new Error("MSSQL_DATABASE may only contain letters, numbers and _");
    await master.request().query(`IF DB_ID('${dbName}') IS NULL CREATE DATABASE [${dbName}]`);
    await master.close();
  }

  const { getSqlPool } = await import("../lib/db");
  const pool = await getSqlPool();
  const schema = readFileSync(path.join(process.cwd(), "db", "schema.sql"), "utf8");
  const batches = schema.split(/^\s*GO\s*$/m).map((b) => b.trim()).filter(Boolean);
  for (const b of batches) await pool.request().query(b);
  console.log(`✓ schema applied (${batches.length} batches)`);

  const { seedCore, seedSamples } = await import("../db/seed");
  await seedCore();
  console.log("✓ games, shop catalogue and settings seeded");
  if (process.argv.includes("--samples")) {
    await seedSamples();
    console.log("✓ sample editorial posts seeded");
  }
  await pool.close();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
