import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { bind } from "../lib/db";
import { splitStatements } from "../lib/sql-split";

test("bind turns @name into ? placeholders and keeps values out of the SQL", () => {
  const out = bind("SELECT x FROM t WHERE a = @a AND b LIKE CONCAT('%', @q, '%') AND c = @a LIMIT @n", { a: 1, q: "it's'; DROP", n: 5 });
  assert.equal(out.sql, "SELECT x FROM t WHERE a = ? AND b LIKE CONCAT('%', ?, '%') AND c = ? LIMIT ?");
  assert.deepEqual(out.values, [1, "it's'; DROP", 1, 5]);
});

test("bind leaves @ inside quoted strings and identifiers alone", () => {
  const out = bind("SELECT '@lit', 'it''s @x', `a@b` FROM t WHERE id = @id", { id: "u1" });
  assert.equal(out.sql, "SELECT '@lit', 'it''s @x', `a@b` FROM t WHERE id = ?");
  assert.deepEqual(out.values, ["u1"]);
});

test("bind refuses a parameter that was not given, and sends undefined as NULL", () => {
  assert.throws(() => bind("SELECT @missing", {}), /@missing/);
  assert.deepEqual(bind("SELECT @v", { v: undefined }).values, [null]);
});

test("schema splits into one CREATE TABLE per table, with no T-SQL left", () => {
  const schema = readFileSync(path.join(process.cwd(), "db", "schema.sql"), "utf8");
  const statements = splitStatements(schema);
  assert.equal(statements.length, 21);
  for (const s of statements) assert.match(s, /^CREATE TABLE IF NOT EXISTS \w+ \(/);
  assert.doesNotMatch(schema, /NVARCHAR|DATETIME2|IDENTITY\(|NEWID|GETUTCDATE|^\s*GO\s*$/m);
});
