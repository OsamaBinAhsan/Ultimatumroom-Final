"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import Pedestal from "@/components/fx/Pedestal";
import Confetti from "./Confetti";
import { refreshWallet } from "@/components/layout/WalletHud";
import { sfx } from "@/lib/audio";

export interface ShopItem {
  id: string; name: string; category: string; slot: string | null; gameTitle: string | null; price: number;
  stock: number; available: number | null; description: string; primary: string; accent: string;
}
type Slot = "VISUAL_SKIN" | "ACTION_JUICE" | "GAME_GEAR" | "AUDIO_THEME";
const SLOTS: { key: Slot; label: string }[] = [
  { key: "VISUAL_SKIN", label: "Visual skin" }, { key: "ACTION_JUICE", label: "Action juice" },
  { key: "GAME_GEAR", label: "Game gear" }, { key: "AUDIO_THEME", label: "Audio theme" },
];
const FILTERS = [
  { key: "all", label: "All" }, { key: "VISUAL_SKIN", label: "Skins" }, { key: "ACTION_JUICE", label: "Juice" }, { key: "GAME_GEAR", label: "Gear" },
  { key: "AUDIO_THEME", label: "Audio" }, { key: "SPONSORED_PERK", label: "Vouchers" }, { key: "DIGITAL_DOWNLOAD", label: "Downloads" },
];

export default function ShopClient({ items, owned: ownedInit, equipped: eqInit, user, frozen }: {
  items: ShopItem[]; owned: string[]; equipped: Partial<Record<Slot, string>>; user: { coins: number; isGuest: boolean } | null; frozen: boolean;
}) {
  const [filter, setFilter] = useState("all");
  const [inspect, setInspect] = useState<ShopItem | null>(items.find((i) => i.slot) ?? null);
  const [owned, setOwned] = useState(new Set(ownedInit));
  const [equipped, setEquipped] = useState(eqInit);
  const [coins, setCoins] = useState(user?.coins ?? 0);
  const [modal, setModal] = useState<{ item: ShopItem; serial?: string | null; redeemUrl?: string | null; downloadUrl?: string | null } | null>(null);
  const [copied, setCopied] = useState(false);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const canBuy = !!user && !user.isGuest && !frozen;

  const shown = useMemo(() => items.filter((i) => filter === "all" || i.slot === filter || i.category === filter), [items, filter]);
  const byId = useMemo(() => Object.fromEntries(items.map((i) => [i.id, i])), [items]);

  async function buy(item: ShopItem) {
    setErr(""); setBusy(item.id);
    const res = await fetch("/api/shop/purchase", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ itemId: item.id }) });
    const data = await res.json(); setBusy(null);
    if (!res.ok) { setErr(data.error); sfx("miss"); return; }
    setCoins(data.newBalance);
    refreshWallet({ coins: data.newBalance });
    if (item.category !== "SPONSORED_PERK") setOwned((o) => new Set(o).add(item.id));
    sfx("coin");
    if (item.category === "SPONSORED_PERK" || item.category === "DIGITAL_DOWNLOAD") { setCopied(false); setModal({ item, serial: data.claimedSerial, redeemUrl: data.redeemUrl, downloadUrl: data.downloadUrl }); }
  }

  async function equip(slot: Slot, itemId: string | null) {
    setErr("");
    const res = await fetch("/api/shop/equip", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ slot, itemId }) });
    const data = await res.json();
    if (!res.ok) { setErr(data.error); return; }
    setEquipped((e) => ({ ...e, [slot]: itemId ?? undefined }));
    sfx("click");
  }

  return (
    <>
      <section className="asym" style={{ borderLeft: 0, borderRight: 0 }}>
        <div style={{ minHeight: 420, position: "relative" }}>
          <Pedestal item={inspect ? { slot: inspect.slot, name: inspect.name, primary: inspect.primary, accent: inspect.accent } : null} />
          <div style={{ position: "absolute", left: "var(--gutter)", top: 18, pointerEvents: "none" }}>
            <span className="kicker">360° inspect · drag to rotate</span>
            <div className="display" style={{ fontSize: 32, marginTop: 6 }}>{inspect?.name ?? "Pick an item"}</div>
            {inspect && <div className="dim" style={{ maxWidth: 360, fontSize: 14 }}>{inspect.description}</div>}
          </div>
        </div>
        <div className="hero-pad" style={{ paddingTop: 32, paddingBottom: 32 }}>
          <div className="row between"><span className="kicker">Loadout · 4 slots</span><span className="hud tabnum" style={{ color: "var(--gold)" }}>◎ {coins.toLocaleString("en-US")}</span></div>
          {!canBuy && <p className="dim" style={{ fontSize: 14 }}>{frozen ? "The shop is paused for maintenance." : user?.isGuest ? <>You&apos;re playing as a guest. <Link href="/account?mode=signup" className="accent">Create a free account</Link> to spend coins.</> : <><Link href="/account?mode=signup" className="accent">Sign up</Link> or <Link href="/account?mode=login" className="accent">sign in</Link> to equip and buy.</>}</p>}
          <div className="loadout">
            {SLOTS.map((s) => {
              const cur = equipped[s.key] ? byId[equipped[s.key]!] : null;
              const choices = items.filter((i) => i.slot === s.key && owned.has(i.id));
              return (
                <div key={s.key} className="loadout-slot">
                  <span className="hud">{s.label}</span>
                  <div className="row" style={{ flexWrap: "nowrap" }}>
                    <span className="loadout-chip" style={{ background: cur ? cur.primary : "transparent" }} />
                    <select className="select" value={cur?.id ?? ""} disabled={!canBuy && !user} onChange={(e) => equip(s.key, e.target.value || null)} aria-label={`${s.label} slot`}>
                      <option value="">Default</option>
                      {choices.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                    </select>
                  </div>
                </div>
              );
            })}
          </div>
          <p className="hud" style={{ textTransform: "none", letterSpacing: 0, marginTop: 12 }}>Your loadout follows you into every game. Gear only works in the game it was made for.</p>
        </div>
      </section>

      <section className="section" style={{ borderTop: 0 }}>
        <div className="wrap">
          <div className="row" role="toolbar" aria-label="Filter items" style={{ marginBottom: 18 }}>
            {FILTERS.map((f) => <button key={f.key} className="pill" aria-pressed={filter === f.key} onClick={() => setFilter(f.key)}>{f.label}</button>)}
          </div>
          {err && <p className="form-error" role="alert">{err}</p>}
          <div className="tile-grid">
            {shown.map((it) => {
              const isOwned = owned.has(it.id);
              const soldOut = it.stock === 0 || it.available === 0;
              return (
                <div key={it.id} className="span-3">
                  <div className="card-pad store-card" onMouseEnter={() => it.slot && setInspect(it)}>
                    <div className="row between"><span className="badge" style={{ color: it.category === "SPONSORED_PERK" ? "var(--gold)" : "var(--accent-2)" }}>{it.slot?.replace("_", " ") ?? it.category.replace("_", " ")}</span>{it.gameTitle && <span className="hud">{it.gameTitle}</span>}</div>
                    <div className="store-swatch" style={{ background: `linear-gradient(135deg, ${it.primary}, ${it.accent})` }} />
                    <h3 style={{ margin: "0 0 4px", fontSize: 18 }}>{it.name}</h3>
                    <p className="dim" style={{ margin: 0, fontSize: 14, flex: 1 }}>{it.description}</p>
                    {it.available !== null && <p className="hud" style={{ margin: "8px 0 0" }}>{it.available} codes left</p>}
                    <div className="row between" style={{ marginTop: 14 }}>
                      <span className="mono tabnum" style={{ color: "var(--gold)", fontSize: 15 }}>◎ {it.price.toLocaleString("en-US")}</span>
                      {isOwned ? (
                        it.slot ? <button className="btn btn-sm" onClick={() => equip(it.slot as Slot, it.id)} disabled={equipped[it.slot as Slot] === it.id}>{equipped[it.slot as Slot] === it.id ? "Equipped" : "Equip"}</button>
                          : it.category === "DIGITAL_DOWNLOAD" ? <a className="btn btn-sm" href={`/api/shop/download/${it.id}`}>Download</a> : <span className="hud">Owned</span>
                      ) : (
                        <button className="btn btn-sm btn-solid" disabled={!canBuy || soldOut || coins < it.price || busy === it.id} onClick={() => buy(it)}>
                          {soldOut ? "Sold out" : coins < it.price && canBuy ? "Need more" : busy === it.id ? "…" : "Buy"}
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {modal && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Redemption" onClick={() => setModal(null)}>
          <Confetti />
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <span className="kicker">{modal.serial ? "Voucher unlocked" : "Download ready"}</span>
            <h2 className="display" style={{ fontSize: 32, margin: "8px 0 16px" }}>{modal.item.name}</h2>
            {modal.serial && (
              <>
                <div className="promo" style={{ padding: "14px 16px" }}>
                  <strong className="mono" style={{ fontSize: 20, textTransform: "none", letterSpacing: "0.06em" }}>{modal.serial}</strong>
                  <button className="btn btn-sm btn-solid" onClick={async () => { try { await navigator.clipboard.writeText(modal.serial!); setCopied(true); sfx("perfect"); } catch { setCopied(false); } }}>{copied ? "Copied" : "Copy"}</button>
                </div>
                <p className="dim" style={{ fontSize: 14 }}>This code is single-use and saved to your account page. {modal.redeemUrl && <a className="accent" href={modal.redeemUrl} target="_blank" rel="noopener">Redeem with the partner ↗</a>}</p>
              </>
            )}
            {modal.downloadUrl && <a className="btn btn-solid" href={modal.downloadUrl}>Download the PDF</a>}
            <button className="btn btn-sm" style={{ position: "absolute", right: 16, top: 16 }} onClick={() => setModal(null)} aria-label="Close">✕</button>
          </div>
        </div>
      )}
    </>
  );
}
