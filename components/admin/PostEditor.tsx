"use client";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

/**
 * Dynamic vertical form (doc §3.7). Common fields for every post, plus a
 * field set that changes with the vertical. List fields use one line per
 * entry and " | " between columns so editors never have to touch JSON.
 */

type Vertical = "reviews" | "fashion" | "recipes" | "news" | "blogs";
type Kind = "text" | "number" | "textarea" | "lines" | "rows" | "check" | "select";
interface Col { key: string; type?: "number" | "bool-lower" | "text" }
interface Field { path: string; label: string; kind: Kind; help?: string; options?: string[]; cols?: Col[]; optional?: boolean }

const MAGNETS = ["", "scent-wardrobe-field-guide", "daily-wear-log-journal"];

const FIELDS: Record<Vertical, Field[]> = {
  reviews: [
    { path: "productName", label: "Product name", kind: "text" },
    { path: "category", label: "Product category", kind: "text" },
    { path: "rating", label: "Rating (1–5)", kind: "number" },
    { path: "testedDays", label: "Days tested", kind: "number" },
    { path: "verdict", label: "Verdict (one or two sentences)", kind: "textarea" },
    { path: "pros", label: "Pros", kind: "lines", help: "One per line." },
    { path: "cons", label: "Cons", kind: "lines", help: "One per line." },
    { path: "baselineName", label: "Compared against (baseline product)", kind: "text" },
    { path: "specs", label: "Spec comparison", kind: "rows", help: "Label | ours | baseline | unit | lower (add \"lower\" when a lower number is better)", cols: [{ key: "label" }, { key: "ours", type: "number" }, { key: "theirs", type: "number" }, { key: "unit" }, { key: "higherIsBetter", type: "bool-lower" }] },
    { path: "buyBox.retailer", label: "Retailer", kind: "text" },
    { path: "buyBox.priceLabel", label: "Price label (e.g. $129 at time of writing)", kind: "text" },
    { path: "buyBox.affiliateUrl", label: "Affiliate URL (https://)", kind: "text" },
    { path: "buyBox.promoCode", label: "Promo code", kind: "text", optional: true },
    { path: "buyBox.sponsored", label: "This placement is sponsored", kind: "check" },
  ],
  fashion: [
    { path: "category", label: "Category", kind: "select", options: ["Wardrobe Essentials", "Fragrance Chemistry", "Performance & Care", "Raw Materials"] },
    { path: "season", label: "Season", kind: "text", optional: true },
    { path: "pillar", label: "Pillar guide (shows the lead magnet and long-form layout)", kind: "check" },
    { path: "leadMagnet", label: "Lead magnet", kind: "select", options: MAGNETS, optional: true },
    { path: "styleGrid", label: "Style grid items", kind: "rows", help: "Name | Brand | Note | Price | https:// link | #hex swatch", cols: [{ key: "name" }, { key: "brand" }, { key: "note" }, { key: "priceLabel" }, { key: "url" }, { key: "swatch" }] },
    { path: "scentPyramid.top", label: "Scent pyramid: top notes", kind: "rows", optional: true, help: "Note | Molecule | Descriptor", cols: [{ key: "note" }, { key: "molecule" }, { key: "descriptor" }] },
    { path: "scentPyramid.heart", label: "Scent pyramid: heart notes", kind: "rows", optional: true, cols: [{ key: "note" }, { key: "molecule" }, { key: "descriptor" }] },
    { path: "scentPyramid.base", label: "Scent pyramid: base notes", kind: "rows", optional: true, cols: [{ key: "note" }, { key: "molecule" }, { key: "descriptor" }] },
  ],
  recipes: [
    { path: "prepMinutes", label: "Prep minutes", kind: "number" },
    { path: "cookMinutes", label: "Cook minutes", kind: "number" },
    { path: "servings", label: "Servings", kind: "number" },
    { path: "calories", label: "Calories per serving", kind: "number" },
    { path: "difficulty", label: "Difficulty", kind: "select", options: ["Easy", "Medium", "Hard"] },
    { path: "mealType", label: "Meal type", kind: "text" },
    { path: "ingredients", label: "Ingredients", kind: "rows", help: "Quantity | unit | ingredient (quantities scale with servings)", cols: [{ key: "qty", type: "number" }, { key: "unit" }, { key: "item" }] },
    { path: "steps", label: "Method steps", kind: "lines", help: "One step per line." },
    { path: "nutrition.protein", label: "Protein (g)", kind: "number", optional: true },
    { path: "nutrition.carbs", label: "Carbs (g)", kind: "number", optional: true },
    { path: "nutrition.fat", label: "Fat (g)", kind: "number", optional: true },
  ],
  news: [
    { path: "breaking", label: "Breaking (shows in the ticker)", kind: "check" },
    { path: "sourceName", label: "Source name", kind: "text" },
    { path: "sourceUrl", label: "Source URL (https://)", kind: "text" },
    { path: "dateline", label: "Dateline", kind: "text", optional: true },
    { path: "pollQuestion", label: "Reader poll question", kind: "text" },
  ],
  blogs: [{ path: "category", label: "Category", kind: "text" }],
};

function get(o: unknown, path: string): unknown {
  return path.split(".").reduce<unknown>((a, k) => (a && typeof a === "object" ? (a as Record<string, unknown>)[k] : undefined), o);
}
function set(o: Record<string, unknown>, path: string, v: unknown) {
  const keys = path.split(".");
  let cur = o;
  for (const k of keys.slice(0, -1)) cur = (cur[k] ??= {}) as Record<string, unknown>;
  cur[keys[keys.length - 1]] = v;
}
function toText(f: Field, v: unknown): string {
  if (v == null) return "";
  if (f.kind === "lines") return Array.isArray(v) ? v.join("\n") : "";
  if (f.kind === "rows") return Array.isArray(v) ? v.map((row) => f.cols!.map((c) => c.type === "bool-lower" ? ((row as Record<string, unknown>)[c.key] === false ? "lower" : "") : String((row as Record<string, unknown>)[c.key] ?? "")).join(" | ").replace(/( \| )+$/, "")).join("\n") : "";
  if (f.kind === "check") return v === true ? "true" : "";
  return String(v);
}
function fromText(f: Field, t: string): unknown {
  if (f.kind === "number") return t.trim() === "" ? undefined : Number(t);
  if (f.kind === "check") return t === "true";
  if (f.kind === "lines") return t.split("\n").map((x) => x.trim()).filter(Boolean);
  if (f.kind === "rows") return t.split("\n").map((x) => x.trim()).filter(Boolean).map((line) => {
    const parts = line.split("|").map((p) => p.trim());
    const row: Record<string, unknown> = {};
    f.cols!.forEach((c, i) => {
      const p = parts[i] ?? "";
      row[c.key] = c.type === "number" ? Number(p) : c.type === "bool-lower" ? !/^lower$/i.test(p) : p;
    });
    return row;
  });
  return t.trim() === "" && f.optional ? undefined : t;
}

export interface EditorPost {
  id?: string; vertical: Vertical; title: string; slug: string; excerpt: string; bluf: string[]; body: string; cover: string;
  status: "DRAFT" | "SCHEDULED" | "PUBLISHED"; scheduledFor: string; tags: string[]; meta: Record<string, unknown>;
}

export default function PostEditor({ initial, canDelete }: { initial: EditorPost; canDelete: boolean }) {
  const router = useRouter();
  const [p, setP] = useState(initial);
  const [metaText, setMetaText] = useState<Record<string, string>>(() => Object.fromEntries(Object.values(FIELDS).flat().map((f) => [`${f.path}`, toText(f, get(initial.meta, f.path))])));
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const fields = FIELDS[p.vertical];
  const words = useMemo(() => p.body.trim().split(/\s+/).filter(Boolean).length, [p.body]);

  function buildMeta() {
    const meta: Record<string, unknown> = {};
    for (const f of fields) {
      const v = fromText(f, metaText[f.path] ?? "");
      if (v !== undefined && !(Array.isArray(v) && v.length === 0 && f.optional)) set(meta, f.path, v);
    }
    if (p.vertical === "recipes" && !get(meta, "nutrition.protein") && !get(meta, "nutrition.carbs") && !get(meta, "nutrition.fat")) delete meta.nutrition;
    if (p.vertical === "fashion") {
      const sp = meta.scentPyramid as Record<string, unknown[]> | undefined;
      if (sp && !sp.top?.length && !sp.heart?.length && !sp.base?.length) delete meta.scentPyramid;
    }
    return meta;
  }

  async function save(status?: EditorPost["status"]) {
    setBusy(true);
    setMsg(null);
    const st = status ?? p.status;
    const payload = {
      id: p.id, vertical: p.vertical, title: p.title, slug: p.slug, excerpt: p.excerpt, bluf: p.bluf, body: p.body, cover: p.cover,
      status: st, scheduledFor: st === "SCHEDULED" ? new Date(p.scheduledFor + "Z").toISOString() : null, tags: p.tags, meta: buildMeta(),
    };
    try {
      const res = await fetch("/api/admin/content", { method: p.id ? "PUT" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
      const j = await res.json();
      if (!j.ok) throw new Error(j.error);
      setP((x) => ({ ...x, id: j.id, slug: j.slug, status: st }));
      setMsg({ ok: true, text: st === "PUBLISHED" ? "Published." : st === "SCHEDULED" ? `Scheduled for ${p.scheduledFor.replace("T", " ")} UTC.` : "Draft saved." });
      if (!p.id) router.replace(`/admin/content/${j.id}`);
      router.refresh();
    } catch (e) {
      setMsg({ ok: false, text: (e as Error).message });
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    if (!p.id) return;
    setBusy(true);
    const res = await fetch(`/api/admin/content?id=${encodeURIComponent(p.id)}`, { method: "DELETE" });
    const j = await res.json();
    setBusy(false);
    if (j.ok) router.push("/admin/content"); else setMsg({ ok: false, text: j.error });
  }
  const [confirmDelete, setConfirmDelete] = useState(false);

  return (
    <form className="editor" onSubmit={(e) => { e.preventDefault(); void save(); }}>
      <div className="editor-main">
        <label className="field"><span className="label">Vertical</span>
          <select className="select" value={p.vertical} disabled={!!p.id} onChange={(e) => setP({ ...p, vertical: e.target.value as Vertical })}>
            {(["reviews", "fashion", "recipes", "news", "blogs"] as Vertical[]).map((v) => <option key={v} value={v}>{v === "fashion" ? "Style Lab (fashion)" : v[0].toUpperCase() + v.slice(1)}</option>)}
          </select>
        </label>
        <label className="field"><span className="label">Title</span><input className="input" value={p.title} onChange={(e) => setP({ ...p, title: e.target.value })} required maxLength={255} /></label>
        <label className="field"><span className="label">Slug (leave blank to generate)</span><input className="input" value={p.slug} onChange={(e) => setP({ ...p, slug: e.target.value })} maxLength={255} /></label>
        <label className="field"><span className="label">Excerpt / meta description ({p.excerpt.length}/300)</span><textarea className="textarea" rows={2} value={p.excerpt} onChange={(e) => setP({ ...p, excerpt: e.target.value })} maxLength={300} /></label>
        <fieldset className="field"><legend className="label">Bottom line up front: exactly 3 bullets</legend>
          {[0, 1, 2].map((i) => <input key={i} className="input" value={p.bluf[i] ?? ""} maxLength={240} placeholder={`Bullet ${i + 1}`} onChange={(e) => { const b = [...p.bluf]; b[i] = e.target.value; setP({ ...p, bluf: b }); }} />)}
        </fieldset>
        <label className="field"><span className="label">Body (Markdown) · {words.toLocaleString("en-US")} words</span><textarea className="textarea mono" rows={22} value={p.body} onChange={(e) => setP({ ...p, body: e.target.value })} /></label>

        <h2 className="display" style={{ fontSize: 22, margin: "12px 0 0" }}>{p.vertical === "fashion" ? "Style Lab" : p.vertical[0].toUpperCase() + p.vertical.slice(1)} fields</h2>
        {fields.map((f) => {
          const v = metaText[f.path] ?? "";
          const on = (val: string) => setMetaText((m) => ({ ...m, [f.path]: val }));
          return (
            <label key={f.path} className={`field${f.kind === "check" ? " check" : ""}`}>
              {f.kind === "check" ? (<><input type="checkbox" checked={v === "true"} onChange={(e) => on(e.target.checked ? "true" : "")} /> <span>{f.label}</span></>) : (<>
                <span className="label">{f.label}{f.optional ? " (optional)" : ""}</span>
                {f.kind === "select" ? <select className="select" value={v} onChange={(e) => on(e.target.value)}>{f.options!.map((o) => <option key={o} value={o}>{o || "None"}</option>)}</select>
                  : f.kind === "textarea" || f.kind === "lines" || f.kind === "rows" ? <textarea className={`textarea${f.kind === "rows" ? " mono" : ""}`} rows={f.kind === "textarea" ? 3 : 5} value={v} onChange={(e) => on(e.target.value)} />
                  : <input className="input" type={f.kind === "number" ? "number" : "text"} step="any" value={v} onChange={(e) => on(e.target.value)} />}
                {f.help && <small className="hud dim">{f.help}</small>}
              </>)}
            </label>
          );
        })}
      </div>

      <aside className="editor-side">
        <div className="cell card-pad" style={{ display: "grid", gap: 12 }}>
          <p className="kicker">Publish</p>
          <label className="field"><span className="label">Status</span>
            <select className="select" value={p.status} onChange={(e) => setP({ ...p, status: e.target.value as EditorPost["status"] })}>
              <option value="DRAFT">Draft</option><option value="SCHEDULED">Scheduled</option><option value="PUBLISHED">Published</option>
            </select>
          </label>
          {p.status === "SCHEDULED" && (
            <label className="field"><span className="label">Go live at (UTC)</span><input className="input" type="datetime-local" value={p.scheduledFor} onChange={(e) => setP({ ...p, scheduledFor: e.target.value })} required /></label>
          )}
          <button className="btn btn-solid" type="submit" disabled={busy}>{busy ? "Saving…" : p.status === "PUBLISHED" ? "Save & publish" : p.status === "SCHEDULED" ? "Save schedule" : "Save draft"}</button>
          {p.status !== "PUBLISHED" && <button type="button" className="btn" disabled={busy} onClick={() => save("PUBLISHED")}>Publish now</button>}
          {msg && <p className={msg.ok ? "form-ok" : "form-error"}>{msg.text}</p>}
          {p.id && p.status === "PUBLISHED" && <Link className="hud accent" href={`/${p.vertical}/${p.slug}`} target="_blank">View live →</Link>}
        </div>
        <div className="cell card-pad" style={{ display: "grid", gap: 12 }}>
          <label className="field"><span className="label">Cover image (https:// or /path)</span><input className="input" value={p.cover} onChange={(e) => setP({ ...p, cover: e.target.value })} /></label>
          <label className="field"><span className="label">Tags (comma separated)</span><input className="input" value={p.tags.join(", ")} onChange={(e) => setP({ ...p, tags: e.target.value.split(",").map((t) => t.trim()) })} /></label>
        </div>
        {p.id && canDelete && (
          <div className="cell card-pad">
            {confirmDelete ? (
              <div className="row" style={{ gap: 8 }}><button type="button" className="btn btn-sm" style={{ color: "#ff6b81" }} onClick={remove} disabled={busy}>Delete for good</button><button type="button" className="btn btn-sm" onClick={() => setConfirmDelete(false)}>Cancel</button></div>
            ) : <button type="button" className="btn btn-sm" onClick={() => setConfirmDelete(true)}>Delete post…</button>}
          </div>
        )}
      </aside>
    </form>
  );
}
