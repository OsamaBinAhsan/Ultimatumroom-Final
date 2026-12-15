import sql from "mssql";

/**
 * SQL Server connection pool + small helpers.
 * Every query is parameterised; never build SQL from user input.
 */

type Executor = sql.ConnectionPool | sql.Transaction;
export type Params = Record<string, string | number | boolean | Date | null | undefined>;

const globalForDb = globalThis as unknown as { __urPool?: Promise<sql.ConnectionPool> };

function config(): sql.config | string {
  const url = process.env.DATABASE_URL;
  if (url) return url;
  return {
    server: process.env.MSSQL_HOST || "localhost",
    port: Number(process.env.MSSQL_PORT || 1433),
    user: process.env.MSSQL_USER || "sa",
    password: process.env.MSSQL_PASSWORD || "",
    database: process.env.MSSQL_DATABASE || "UltimatumRoom",
    pool: { max: 10, min: 0, idleTimeoutMillis: 30000 },
    options: {
      encrypt: process.env.MSSQL_ENCRYPT !== "false",
      trustServerCertificate: process.env.MSSQL_TRUST_SERVER_CERTIFICATE === "true",
    },
  };
}

export function getSqlPool(): Promise<sql.ConnectionPool> {
  if (!globalForDb.__urPool) {
    const cfg = config();
    const pool = typeof cfg === "string" ? new sql.ConnectionPool(cfg) : new sql.ConnectionPool(cfg);
    globalForDb.__urPool = pool.connect().catch((err) => {
      globalForDb.__urPool = undefined;
      throw err;
    });
  }
  return globalForDb.__urPool;
}

function bind(req: sql.Request, params: Params) {
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null) req.input(key, sql.NVarChar(sql.MAX), null);
    else if (typeof value === "string") req.input(key, sql.NVarChar(sql.MAX), value);
    else if (typeof value === "boolean") req.input(key, sql.Bit, value);
    else if (value instanceof Date) req.input(key, sql.DateTime2, value);
    else if (Number.isInteger(value) && Math.abs(value) <= 2147483647) req.input(key, sql.Int, value);
    else if (Number.isInteger(value)) req.input(key, sql.BigInt, value);
    else req.input(key, sql.Float, value);
  }
  return req;
}

export async function query<T = Record<string, unknown>>(text: string, params: Params = {}, exec?: Executor): Promise<T[]> {
  const target = exec ?? (await getSqlPool());
  const req = bind(new sql.Request(target as sql.ConnectionPool), params);
  const res = await req.query(text);
  return (res.recordset ?? []) as T[];
}

export async function queryOne<T = Record<string, unknown>>(text: string, params: Params = {}, exec?: Executor): Promise<T | null> {
  const rows = await query<T>(text, params, exec);
  return rows[0] ?? null;
}

/** Runs fn inside a transaction; commits on success, rolls back on any throw. */
export async function withTx<T>(
  fn: (tx: sql.Transaction) => Promise<T>,
  isolation: sql.IIsolationLevel = sql.ISOLATION_LEVEL.READ_COMMITTED,
): Promise<T> {
  const pool = await getSqlPool();
  const tx = new sql.Transaction(pool);
  await tx.begin(isolation);
  try {
    const out = await fn(tx);
    await tx.commit();
    return out;
  } catch (err) {
    try {
      await tx.rollback();
    } catch {
      /* already rolled back by SQL Server (e.g. XACT_ABORT) */
    }
    throw err;
  }
}

export const ISOLATION = sql.ISOLATION_LEVEL;

/** Error with a safe, user-facing message and HTTP status. */
export class AppError extends Error {
  constructor(message: string, public status = 400) {
    super(message);
  }
}

export function isUniqueViolation(err: unknown) {
  const n = (err as { number?: number })?.number;
  return n === 2627 || n === 2601;
}
