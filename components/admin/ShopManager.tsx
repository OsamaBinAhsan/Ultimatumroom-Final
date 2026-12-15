"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

export interface AdminItem {
  id: string; name: string; slug: string; category: string; slotType: string | null; gameId: string | null;
  priceCoins: number; stockRemaining: number; metadata: string; isActive: boolean; available: number; redeemed: number;
}

const BLANK: AdminItem = { id: "", name: "", slug: "", category: "GAME_LOADOUT", slotType: "VISUAL_SKIN", gameId: null, priceCoins: 100, stockRemaining: -1, metadata: '{\n  "description": "",\n  "primaryColor": "#00f0ff",\n  "accentColor": "#ff0077"\n}', isActive: true, available: 0, redeemed: 0 };

export default function ShopManager({ items, games }: { items: AdminItem[]; games: { id: string; title: string }[] }) {
  const router = useRouter();
  const [edit, setEdit] = useState<AdminItem | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [csvFor, setCsvFor] = useState<string | null>(null);
  const [csv, setCsv] = useState("");

  let meta: Record<string, unknown> = {};
  let metaErr = "";
  if (edit) { try { meta = JSON.parse(edit.metadata); } catch { metaErr = "Metadata isn't valid JSON yet."; } }

  async function save() {
    if (!edit) return;
    setBusy(true); setMsg(null);
    const res = await fetch("/api/admin/shop/items", {
      method: edit.id ? "PUT" : "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: edit.id || undefined, name: edit.name, slug: edit.slug, category: edit.category, slotType: edit.slotType, gameId: edit.gameId, priceCoins: edit.priceCoins, stockRemaining: edit.stockRemaining, metadata: edit.metadata, isActive: edit.isActive }),
    });
    const j = await res.json();
    setBusy(false);
    setMsg({ ok: !!j.ok, text: j.ok ? "Saved." : j.error });
    if (j.ok) { setEdit(null); router.refresh(); }
  }

  async function upload() {
    if (!csvFor) return;
    setBusy(true); setMsg(null);
    const res = await fetch("/api/admin/shop/serials", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ itemId: csvFor, csv }) });
    const j = await res.json();
    setBusy(false);
    setMsg({ ok: !!j.ok, text: j.ok ? `Added ${j.inserted} codes (${j.duplicates} duplicates skipped, ${j.invalid} invalid). ${j.available} available now.` : j.error });
    if (j.ok) { setCsv(""); setCsvFor(null); router.refresh(); }
  }

  const loadoutish = edit && (edit.category === "GAME_LOADOUT" || edit.category === "PROFILE_COSMETIC");
  return (
    <div className="admin-shop">
      <div className="row between">
        <p className="hud dim">{items.length} items · vouchers draw codes from their serial pool</p>
        <button className="btn btn-solid" onClick={() => { setEdit({ ...BLANK }); setMsg(null); }}>New item</button>
      </div>
      {msg && <p className={msg.ok ? "form-ok" : "form-error"}>{msg.text}</p>}

      {edit && (
        <div className="admin-shop-edit cell card-pad">
          <div className="admin-shop-form">
            <p className="kicker">{edit.id ? `Edit ${edit.id}` : "New item"}</p>
            <label className="field"><span className="label">Name</span><input className="input" value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} /></label>
            {!edit.id && <label className="field"><span className="label">Slug (blank = from name)</span><input className="input" value={edit.slug} onChange={(e) => setEdit({ ...edit, slug: e.target.value })} /></label>}
            <div className="row" style={{ gap: 12 }}>
              <label className="field" style={{ flex: 1 }}><span className="label">Category</span>
                <select className="select" value={edit.category} onChange={(e) => { const c = e.target.value; setEdit({ ...edit, category: c, slotType: c === "GAME_LOADOUT" || c === "PROFILE_COSMETIC" ? edit.slotType ?? "VISUAL_SKIN" : null }); }}>
                  {["GAME_LOADOUT", "PROFILE_COSMETIC", "SPONSORED_PERK", "DIGITAL_DOWNLOAD"].map((c) => <option key={c}>{c}</option>)}
                </select>
              </label>
              {loadoutish && <label className="field" style={{ flex: 1 }}><span className="label">Slot</span>
                <select className="select" value={edit.slotType ?? ""} onChange={(e) => setEdit({ ...edit, slotType: e.target.value })}>
                  {["VISUAL_SKIN", "ACTION_JUICE", "GAME_GEAR", "AUDIO_THEME"].map((c) => <option key={c}>{c}</option>)}
                </select>
              </label>}
            </div>
            <div className="row" style={{ gap: 12 }}>
              <label className="field" style={{ flex: 1 }}><span className="label">Game (gear only)</span>
                <select className="select" value={edit.gameId ?? ""} onChange={(e) => setEdit({ ...edit, gameId: e.target.value || null })}>
                  <option value="">All games</option>{games.map((g) => <option key={g.id} value={g.id}>{g.title}</option>)}
                </select>
              </label>
              <label className="field" style={{ flex: 1 }}><span className="label">Price (coins)</span><input className="input" type="number" min={0} value={edit.priceCoins} onChange={(e) => setEdit({ ...edit, priceCoins: Number(e.target.value) })} /></label>
              <label className="field" style={{ flex: 1 }}><span className="label">Stock (-1 = unlimited)</span><input className="input" type="number" min={-1} value={edit.stockRemaining} onChange={(e) => setEdit({ ...edit, stockRemaining: Number(e.target.value) })} /></label>
            </div>
            <label className="field"><span className="label">Metadata (JSON)</span><textarea className="textarea mono" rows={8} value={edit.metadata} onChange={(e) => setEdit({ ...edit, metadata: e.target.value })} /></label>
            {metaErr && <p className="form-error">{metaErr}</p>}
            <label className="check"><input type="checkbox" checked={edit.isActive} onChange={(e) => setEdit({ ...edit, isActive: e.target.checked })} /> Active in the shop</label>
            <div className="row" style={{ gap: 8 }}>
              <button className="btn btn-solid" disabled={busy || !!metaErr} onClick={save}>{busy ? "Saving…" : "Save item"}</button>
              <button className="btn" onClick={() => setEdit(null)}>Cancel</button>
            </div>
          </div>
          <div className="admin-shop-preview">
            <p className="kicker">Sandbox preview</p>
            <div className="store-card card-pad" style={{ border: "1px solid var(--line-strong)" }}>
              <span className="badge">{(edit.slotType ?? edit.category).replace("_", " ")}</span>
              <div className="store-swatch" style={{ background: `linear-gradient(120deg, ${String(meta.primaryColor ?? meta.particleColor ?? "#eab308")}, ${String(meta.accentColor ?? "#00f0ff")})` }} />
              <h3 style={{ margin: 0 }}>{edit.name || "Item name"}</h3>
              <p className="dim" style={{ margin: 0, fontSize: 14 }}>{String(meta.description ?? "")}</p>
              <div className="row between"><span className="hud tabnum" style={{ color: "var(--gold)" }}>◎ {edit.priceCoins}</span><span className="btn btn-sm">Buy</span></div>
            </div>
            <p className="hud dim">This is how the card looks in the shop. Nothing is saved until you press Save.</p>
          </div>
        </div>
      )}

      <div className="table-scroll">
        <table className="table">
          <thead><tr><th>Item</th><th>Category / slot</th><th className="num">Price</th><th className="num">Stock</th><th className="num">Codes left</th><th>Status</th><th></th></tr></thead>
          <tbody>
            {items.map((it) => (
              <tr key={it.id}>
                <td>{it.name}<span className="hud dim" style={{ display: "block" }}>{it.id}</span></td>
                <td className="hud">{it.slotType ?? it.category}</td>
                <td className="num tabnum">◎ {it.priceCoins}</td>
                <td className="num tabnum">{it.stockRemaining < 0 ? "∞" : it.stockRemaining}</td>
                <td className="num tabnum">{it.category === "SPONSORED_PERK" ? `${it.available} / ${it.available + it.redeemed}` : "–"}</td>
                <td><span className="badge" style={{ color: it.isActive ? "var(--accent-2)" : undefined }}>{it.isActive ? "active" : "hidden"}</span></td>
                <td className="row" style={{ gap: 6, justifyContent: "flex-end" }}>
                  <button className="btn btn-sm" onClick={() => { setEdit(it); setMsg(null); window.scrollTo({ top: 0, behavior: "smooth" }); }}>Edit</button>
                  {it.category === "SPONSORED_PERK" && <button className="btn btn-sm" onClick={() => setCsvFor(csvFor === it.id ? null : it.id)}>Upload codes</button>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {csvFor && (
        <div className="cell card-pad" style={{ display: "grid", gap: 10 }}>
          <p className="kicker">Upload voucher codes for {csvFor}</p>
          <input type="file" accept=".csv,.txt,text/csv,text/plain" onChange={async (e) => { const f = e.target.files?.[0]; if (f) setCsv(await f.text()); }} />
          <textarea className="textarea mono" rows={6} placeholder={"code\nSPRING-AB12\nSPRING-CD34"} value={csv} onChange={(e) => setCsv(e.target.value)} />
          <p className="hud dim">{csv.split(/\r?\n/).filter((l) => l.trim()).length} lines. First column is used; a header row is skipped; duplicates are ignored.</p>
          <div className="row" style={{ gap: 8 }}><button className="btn btn-solid" disabled={busy || !csv.trim()} onClick={upload}>Upload</button><button className="btn" onClick={() => setCsvFor(null)}>Cancel</button></div>
        </div>
      )}
    </div>
  );
}
