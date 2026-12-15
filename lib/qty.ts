const FRACTIONS: [number, string][] = [[0.25, "¼"], [0.33, "⅓"], [0.5, "½"], [0.67, "⅔"], [0.75, "¾"]];

export function fmtQty(q: number, unit: string) {
  if (q === 0) return "";
  if (unit === "g" || unit === "ml") {
    if (q >= 1000) return `${(q / 1000).toFixed(q % 1000 ? 2 : 0).replace(/\.?0+$/, "")} ${unit === "g" ? "kg" : "l"}`;
    return `${Math.round(q)} ${unit}`;
  }
  const whole = Math.floor(q);
  const frac = q - whole;
  const f = FRACTIONS.find(([v]) => Math.abs(v - frac) < 0.05);
  const num = frac < 0.05 ? String(whole) : f ? `${whole || ""}${f[1]}` : q.toFixed(1);
  return `${num}${unit ? " " + unit : ""}`;
}

