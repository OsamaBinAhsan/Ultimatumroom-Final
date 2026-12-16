import mysql from "mysql2/promise";
import type { Pool, PoolConnection, ResultSetHeader, RowDataPacket } from "mysql2/promise";

/**
 * MySQL 8 connection pool + small helpers.
 * Every query is parameterised; never build SQL from user input.
 *
 * Queries keep the `@name` parameter style: `bind()` turns each `@name` outside a
 * quoted string into a `?` placeholder and passes the values separately, so
 * mysql2 escapes them. A missing parameter is an error, never an empty string.
 * Sessions run in UTC, and TINYINT(1) columns come back as booleans.
 */

/** A pool, or the connection of an open transaction (see withTx). */
export type Executor = Pool | PoolConnection;
/** The connection a transaction runs on. */
export type Tx = PoolConnection;
export type Params = Record<string, string | number | boolean | Date | null | undefined>;

const globalForDb = globalThis as unknown as { __urPool?: Pool };

function config(): mysql.PoolOptions {
  const shared: mysql.PoolOptions = {
    connectionLimit: Number(process.env.MYSQL_POOL_SIZE || 10),
    waitForConnections: true,
    timezone: "Z",
    dateStrings: false,
    supportBigNumbers: true,
    bigNumberStrings: false,
    decimalNumbers: true,
    multipleStatements: false,
    charset: "utf8mb4",
    // BIT-style flags (TINYINT(1)) read as booleans, as they did on SQL Server
    typeCast(field, next) {
      if (field.type === "TINY" && field.length === 1) {
        const v = field.string();
        return v === null ? null : v === "1";
      }
      return next();
    },
  };
  const ssl = sslOption();
  const url = process.env.DATABASE_URL;
  if (url) return { ...shared, uri: url, ...(ssl ? { ssl } : {}) };
  return {
    ...shared,
    host: process.env.MYSQL_HOST || "localhost",
    port: Number(process.env.MYSQL_PORT || 3306),
    user: process.env.MYSQL_USER || "root",
    password: process.env.MYSQL_PASSWORD || "",
    database: process.env.MYSQL_DATABASE || "ultimatumroom",
    ...(ssl ? { ssl } : {}),
  };
}

/**
 * MYSQL_SSL=true for hosted MySQL (Aiven, TiDB Cloud); MYSQL_SSL_CA may hold the CA certificate (PEM).
 * TiDB Cloud refuses plain connections, so its hosts always get TLS even if MYSQL_SSL is missing.
 */
function sslOption(): mysql.SslOptions | undefined {
  const flag = process.env.MYSQL_SSL?.trim().toLowerCase();
  const host = process.env.DATABASE_URL?.match(/@([^:/?]+)/)?.[1] ?? process.env.MYSQL_HOST ?? "";
  const wantsSsl = flag === "true" || (flag !== "false" && /\.tidbcloud\.com$/i.test(host));
  if (!wantsSsl) return undefined;
  const ca = process.env.MYSQL_SSL_CA?.replace(/\\n/g, "\n");
  return { rejectUnauthorized: true, minVersion: "TLSv1.2", ...(ca ? { ca } : {}) };
}

export function getPool(): Pool {
  if (!globalForDb.__urPool) {
    const pool = mysql.createPool(config());
    // every connection works in UTC, so CURRENT_TIMESTAMP and UTC_TIMESTAMP agree
    pool.pool.on("connection", (conn) => {
      conn.query("SET time_zone = '+00:00'");
    });
    globalForDb.__urPool = pool;
  }
  return globalForDb.__urPool;
}

/** Turns `@name` parameters into `?` placeholders, skipping quoted strings and identifiers. */
export function bind(text: string, params: Params): { sql: string; values: unknown[] } {
  const values: unknown[] = [];
  let out = "";
  let i = 0;
  while (i < text.length) {
    const ch = text[i];
    if (ch === "'" || ch === '"' || ch === "`") {
      // copy a quoted run as-is (a doubled quote stays inside it)
      let j = i + 1;
      while (j < text.length) {
        if (text[j] === "\\" && ch !== "`") { j += 2; continue; }
        if (text[j] === ch) {
          if (text[j + 1] === ch) { j += 2; continue; }
          break;
        }
        j++;
      }
      out += text.slice(i, j + 1);
      i = j + 1;
      continue;
    }
    if (ch === "@" && /[A-Za-z_]/.test(text[i + 1] ?? "") && text[i - 1] !== "@") {
      const name = /^[A-Za-z_][A-Za-z0-9_]*/.exec(text.slice(i + 1))![0];
      if (!(name in params)) throw new Error(`SQL parameter @${name} was not given`);
      const v = params[name];
      values.push(v === undefined ? null : v);
      out += "?";
      i += 1 + name.length;
      continue;
    }
    out += ch;
    i++;
  }
  return { sql: out, values };
}

export async function query<T = Record<string, unknown>>(text: string, params: Params = {}, exec?: Executor): Promise<T[]> {
  const target = exec ?? getPool();
  const { sql, values } = bind(text, params);
  const [rows] = await target.query<RowDataPacket[]>(sql, values);
  return rows as unknown as T[];
}

export async function queryOne<T = Record<string, unknown>>(text: string, params: Params = {}, exec?: Executor): Promise<T | null> {
  const rows = await query<T>(text, params, exec);
  return rows[0] ?? null;
}

/** INSERT / UPDATE / DELETE: how many rows it touched, and the new AUTO_INCREMENT id. */
export async function execute(text: string, params: Params = {}, exec?: Executor): Promise<{ affectedRows: number; insertId: number }> {
  const target = exec ?? getPool();
  const { sql, values } = bind(text, params);
  const [res] = await target.query<ResultSetHeader>(sql, values);
  return { affectedRows: res.affectedRows, insertId: res.insertId };
}

export const ISOLATION = {
  READ_COMMITTED: "READ COMMITTED",
  REPEATABLE_READ: "REPEATABLE READ",
  SERIALIZABLE: "SERIALIZABLE",
} as const;
export type IsolationLevel = (typeof ISOLATION)[keyof typeof ISOLATION];

/** Runs fn inside a transaction on one connection; commits on success, rolls back on any throw. */
export async function withTx<T>(fn: (tx: Tx) => Promise<T>, isolation: IsolationLevel = ISOLATION.READ_COMMITTED): Promise<T> {
  const conn = await getPool().getConnection();
  try {
    try {
      await conn.query(`SET TRANSACTION ISOLATION LEVEL ${isolation}`);
    } catch (err) {
      // TiDB refuses SERIALIZABLE by default; payouts are still guarded by unique keys and idempotency keys
      if (isolation !== ISOLATION.SERIALIZABLE) throw err;
      await conn.query(`SET TRANSACTION ISOLATION LEVEL ${ISOLATION.REPEATABLE_READ}`);
    }
    await conn.beginTransaction();
    try {
      const out = await fn(conn);
      await conn.commit();
      return out;
    } catch (err) {
      try {
        await conn.rollback();
      } catch {
        /* the connection already dropped the transaction */
      }
      throw err;
    }
  } finally {
    conn.release();
  }
}

/** Error with a safe, user-facing message and HTTP status. */
export class AppError extends Error {
  constructor(message: string, public status = 400) {
    super(message);
  }
}

/** MySQL duplicate key (ER_DUP_ENTRY). */
export function isUniqueViolation(err: unknown) {
  const e = err as { errno?: number; code?: string };
  return e?.errno === 1062 || e?.code === "ER_DUP_ENTRY";
}
