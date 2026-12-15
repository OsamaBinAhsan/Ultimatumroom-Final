import { AppError } from "./db";
import type { Vertical } from "./posts";

/** Validates and normalises the vertical-specific form (doc §3.7 dynamic vertical form loader). */

const s = (v: unknown, name: string, max = 300, required = true): string => {
  if (v == null || v === "") { if (required) throw new AppError(`${name} is required.`); return ""; }
  if (typeof v !== "string") throw new AppError(`${name} must be text.`);
  const t = v.trim();
  if (t.length > max) throw new AppError(`${name} is too long (max ${max}).`);
  if (required && !t) throw new AppError(`${name} is required.`);
  return t;
};
const n = (v: unknown, name: string, min: number, max: number): number => {
  const x = typeof v === "string" ? Number(v) : v;
  if (typeof x !== "number" || !Number.isFinite(x) || x < min || x > max) throw new AppError(`${name} must be between ${min} and ${max}.`);
  return x;
};
const arr = <T>(v: unknown, name: string, map: (x: unknown, i: number) => T, maxLen = 60): T[] => {
  if (v == null) return [];
  if (!Array.isArray(v)) throw new AppError(`${name} must be a list.`);
  if (v.length > maxLen) throw new AppError(`${name} has too many entries.`);
  return v.map(map);
};
const url = (v: unknown, name: string, required = true) => {
  const u = s(v, name, 1000, required);
  if (u && !/^https:\/\/[^\s]+$/.test(u)) throw new AppError(`${name} must be an https:// link.`);
  return u;
};
const color = (v: unknown) => (typeof v === "string" && /^#[0-9a-fA-F]{6}$/.test(v) ? v : "#b37d4e");
const obj = (v: unknown) => (v && typeof v === "object" ? (v as Record<string, unknown>) : {});

export function validateMeta(vertical: Vertical, raw: unknown): Record<string, unknown> {
  const m = obj(raw);
  switch (vertical) {
    case "reviews": {
      const buy = obj(m.buyBox);
      return {
        productName: s(m.productName, "Product name", 150),
        category: s(m.category, "Category", 60),
        rating: Math.round(n(m.rating, "Rating", 1, 5) * 10) / 10,
        testedDays: n(m.testedDays, "Testing duration (days)", 1, 3650),
        verdict: s(m.verdict, "Verdict", 400),
        pros: arr(m.pros, "Pros", (x) => s(x, "Pro", 200), 12).filter(Boolean),
        cons: arr(m.cons, "Cons", (x) => s(x, "Con", 200), 12).filter(Boolean),
        baselineName: s(m.baselineName, "Comparison baseline", 150),
        specs: arr(m.specs, "Specs", (x) => {
          const o = obj(x);
          return { label: s(o.label, "Spec label", 60), ours: n(o.ours, "Spec value", -1e9, 1e9), theirs: n(o.theirs, "Baseline value", -1e9, 1e9), unit: s(o.unit, "Unit", 20, false), higherIsBetter: o.higherIsBetter !== false };
        }, 20),
        buyBox: {
          retailer: s(buy.retailer, "Retailer", 80),
          priceLabel: s(buy.priceLabel, "Price label", 40),
          affiliateUrl: url(buy.affiliateUrl, "Affiliate URL"),
          promoCode: s(buy.promoCode, "Promo code", 40, false) || undefined,
          sponsored: buy.sponsored === true,
        },
      };
    }
    case "fashion": {
      const cats = ["Wardrobe Essentials", "Fragrance Chemistry", "Performance & Care", "Raw Materials"];
      const category = s(m.category, "Category", 40);
      if (!cats.includes(category)) throw new AppError("Pick a fashion category.");
      const pyr = m.scentPyramid ? obj(m.scentPyramid) : null;
      const tier = (v: unknown, name: string) => arr(v, name, (x) => { const o = obj(x); return { note: s(o.note, "Note", 60), molecule: s(o.molecule, "Molecule", 80, false), descriptor: s(o.descriptor, "Descriptor", 160, false) }; }, 8);
      return {
        category, season: s(m.season, "Season", 40, false) || "All season", pillar: m.pillar === true,
        leadMagnet: s(m.leadMagnet, "Lead magnet", 100, false) || undefined,
        styleGrid: arr(m.styleGrid, "Style grid", (x) => {
          const o = obj(x);
          return { name: s(o.name, "Item name", 100), brand: s(o.brand, "Brand", 60, false), note: s(o.note, "Item note", 200, false), priceLabel: s(o.priceLabel, "Price", 30, false), url: url(o.url, "Item link", false), swatch: color(o.swatch) };
        }, 16),
        scentPyramid: pyr && (Array.isArray(pyr.top) || Array.isArray(pyr.heart) || Array.isArray(pyr.base))
          ? { top: tier(pyr.top, "Top notes"), heart: tier(pyr.heart, "Heart notes"), base: tier(pyr.base, "Base notes") } : undefined,
      };
    }
    case "recipes":
      return {
        prepMinutes: n(m.prepMinutes, "Prep time", 0, 1440),
        cookMinutes: n(m.cookMinutes, "Cook time", 0, 2880),
        servings: n(m.servings, "Servings", 1, 100),
        calories: n(m.calories, "Calories", 0, 10000),
        difficulty: ["Easy", "Medium", "Hard"].includes(String(m.difficulty)) ? m.difficulty : "Easy",
        mealType: s(m.mealType, "Meal type", 40),
        ingredients: arr(m.ingredients, "Ingredients", (x) => { const o = obj(x); return { qty: n(o.qty, "Quantity", 0, 100000), unit: s(o.unit, "Unit", 20, false), item: s(o.item, "Ingredient", 150) }; }, 60),
        steps: arr(m.steps, "Steps", (x) => s(x, "Step", 1000), 40),
        nutrition: m.nutrition ? { protein: n(obj(m.nutrition).protein, "Protein", 0, 1000), carbs: n(obj(m.nutrition).carbs, "Carbs", 0, 1000), fat: n(obj(m.nutrition).fat, "Fat", 0, 1000) } : undefined,
      };
    case "news":
      return {
        breaking: m.breaking === true,
        sourceName: s(m.sourceName, "Source name", 100),
        sourceUrl: url(m.sourceUrl, "Source URL"),
        dateline: s(m.dateline, "Dateline", 80, false),
        pollQuestion: s(m.pollQuestion, "Poll question", 200),
      };
    case "blogs":
      return { category: s(m.category, "Category", 40) };
  }
}
