import type { ReviewMeta } from "@/lib/posts";

export function Stars({ value }: { value: number }) {
  const full = Math.round(value);
  return <span className="stars" aria-label={`${value} out of 5`}>{"★".repeat(full)}<span style={{ opacity: 0.25 }}>{"★".repeat(5 - full)}</span></span>;
}

export function FtcDisclosure({ sponsored }: { sponsored: boolean }) {
  return (
    <p className="ftc" role="note">
      <strong>Disclosure:</strong> {sponsored ? "This review is part of a paid partnership. The brand did not see or approve it before publication. " : ""}
      We may earn a commission if you buy through links on this page. It never affects our verdicts. <a href="/terms#affiliates">How we make money</a>.
    </p>
  );
}

export function StickyScorecard({ meta }: { meta: ReviewMeta }) {
  return (
    <div className="scorecard">
      <div className="wrap row between" style={{ height: 56, flexWrap: "nowrap" }}>
        <div className="row" style={{ flexWrap: "nowrap", minWidth: 0 }}>
          <span className="display tabnum" style={{ fontSize: 30, color: "var(--accent)" }}>{meta.rating.toFixed(1)}</span>
          <Stars value={meta.rating} />
          <span className="badge" style={{ color: "var(--good)" }}>Tested for {meta.testedDays} days</span>
          <span className="scorecard-verdict dim">{meta.verdict}</span>
        </div>
        <div className="row" style={{ flexWrap: "nowrap" }}>
          <a href="#verdict" className="btn btn-sm">Verdict</a>
          <a href="#buy" className="btn btn-sm btn-solid">Check price</a>
        </div>
      </div>
    </div>
  );
}

export function ProsCons({ pros, cons }: { pros: string[]; cons: string[] }) {
  return (
    <section className="proscons" aria-label="Pros and cons">
      <div><h3 style={{ color: "#10b981" }}>+ Pros</h3><ul>{pros.map((p) => <li key={p}>{p}</li>)}</ul></div>
      <div><h3 style={{ color: "#ef4444" }}>− Cons</h3><ul>{cons.map((c) => <li key={c}>{c}</li>)}</ul></div>
    </section>
  );
}

export function BuyBox({ meta }: { meta: ReviewMeta }) {
  const b = meta.buyBox;
  return (
    <aside id="buy" className="buybox" aria-label="Where to buy">
      <div className="row between"><span className="kicker">{b.sponsored ? "Sponsor deal" : "Best price we found"}</span><span className="hud">Price checked at publication</span></div>
      <div className="display" style={{ fontSize: 44, margin: "10px 0" }}>{b.priceLabel}</div>
      <div className="dim" style={{ marginBottom: 14 }}>{meta.productName} at {b.retailer}</div>
      {b.promoCode && <div className="promo"><span className="hud">Partner code</span><strong className="mono" style={{ fontSize: 16 }}>{b.promoCode}</strong></div>}
      <a href={b.affiliateUrl} className="btn btn-solid" rel="sponsored nofollow noopener" target="_blank" style={{ width: "100%", justifyContent: "center", marginTop: 14 }}>Check live price at {b.retailer} ↗</a>
      <p className="hud" style={{ marginTop: 10, textTransform: "none", letterSpacing: 0 }}>Affiliate link: we may earn a commission at no cost to you.</p>
    </aside>
  );
}
