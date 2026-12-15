"use client";
import { useEffect, useState } from "react";
import type { RecipeMeta } from "@/lib/posts";
import { fmtQty } from "@/lib/qty";

/** Recipe card: 1x/2x/4x serving scaler and a persistent strikethrough checklist for ingredients and steps. */
export default function RecipeCard({ slug, meta }: { slug: string; meta: RecipeMeta }) {
  const [scale, setScale] = useState(1);
  const [done, setDone] = useState<Record<string, boolean>>({});
  const key = `ur_recipe_${slug}`;

  useEffect(() => {
    const t = setTimeout(() => { try { setDone(JSON.parse(localStorage.getItem(key) || "{}")); } catch { /* ignore */ } }, 0);
    return () => clearTimeout(t);
  }, [key]);
  const toggle = (id: string) => {
    setDone((d) => {
      const next = { ...d, [id]: !d[id] };
      try { localStorage.setItem(key, JSON.stringify(next)); } catch { /* ignore */ }
      return next;
    });
  };
  const reset = () => { setDone({}); try { localStorage.removeItem(key); } catch { /* ignore */ } };

  return (
    <section id="recipe" className="recipe-card" aria-label="Recipe">
      <div className="telemetry">
        {[["Prep", `${meta.prepMinutes} min`], ["Cook", `${meta.cookMinutes} min`], ["Total", `${meta.prepMinutes + meta.cookMinutes} min`], ["Serves", String(meta.servings * scale)], ["Calories", `${meta.calories} / serving`]].map(([k, v]) => (
          <div key={k}><span className="hud">{k}</span><strong className="tabnum">{v}</strong></div>
        ))}
      </div>
      <div className="recipe-cols">
        <div>
          <div className="row between" style={{ marginBottom: 10 }}>
            <h2 style={{ margin: 0, fontSize: 22 }}>Ingredients</h2>
            <div className="row" role="group" aria-label="Scale servings">
              {[1, 2, 4].map((s) => <button key={s} className="pill" aria-pressed={scale === s} onClick={() => setScale(s)}>{s}x</button>)}
            </div>
          </div>
          <ul className="checklist">
            {meta.ingredients.map((ing, i) => {
              const id = `i${i}`;
              return (
                <li key={id}>
                  <button aria-pressed={!!done[id]} onClick={() => toggle(id)}>
                    <span className="box" aria-hidden />
                    <span className="qty tabnum">{fmtQty(ing.qty * scale, ing.unit)}</span>
                    <span>{ing.item}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
        <div>
          <div className="row between" style={{ marginBottom: 10 }}>
            <h2 style={{ margin: 0, fontSize: 22 }}>Method</h2>
            <button className="btn btn-sm" onClick={reset}>Reset ticks</button>
          </div>
          <ol className="checklist steps">
            {meta.steps.map((st, i) => {
              const id = `s${i}`;
              return (
                <li key={id}>
                  <button aria-pressed={!!done[id]} onClick={() => toggle(id)}>
                    <span className="num">{String(i + 1).padStart(2, "0")}</span>
                    <span>{st}</span>
                  </button>
                </li>
              );
            })}
          </ol>
          {scale > 1 && <p className="hud" style={{ textTransform: "none", letterSpacing: 0 }}>Scaled {scale}x: cooking times may need a few extra minutes for larger batches.</p>}
        </div>
      </div>
      {meta.nutrition && (
        <div className="telemetry" style={{ borderTop: "1px solid var(--line)", borderBottom: 0 }}>
          {[["Protein", meta.nutrition.protein], ["Carbs", meta.nutrition.carbs], ["Fat", meta.nutrition.fat]].map(([k, v]) => (
            <div key={k}><span className="hud">{k} / serving</span><strong className="tabnum">{v} g</strong></div>
          ))}
        </div>
      )}
    </section>
  );
}
