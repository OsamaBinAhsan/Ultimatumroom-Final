/** Splits a schema file into statements: each ends with `;` at a line end; `--` comment lines are dropped. */
export function splitStatements(schema: string): string[] {
  return schema
    .split(/\r?\n/)
    .filter((l) => !/^\s*--/.test(l))
    .join("\n")
    .split(/;[ \t]*(?:--[^\n]*)?$/m)
    .map((s) => s.trim())
    .filter(Boolean);
}
