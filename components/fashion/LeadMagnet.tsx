"use client";
import { useState } from "react";

/** Mid-article lead-magnet opt-in: email for a 2-page PDF field guide, then a 3-part nurture sequence. */
export default function LeadMagnet({ slug, title, pitch }: { slug: string; title: string; pitch: string }) {
  const [email, setEmail] = useState("");
  const [consent, setConsent] = useState(false);
  const [state, setState] = useState<{ ok?: string; err?: string; url?: string }>({});
  const [busy, setBusy] = useState(false);
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const res = await fetch("/api/leads/subscribe", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, magnet: slug, consent }) });
    const data = await res.json();
    setBusy(false);
    setState(res.ok ? { ok: "Check your inbox. Your download is ready below too.", url: data.downloadUrl } : { err: data.error });
  }
  return (
    <aside className="lead" aria-label={`Free guide: ${title}`}>
      <div className="lead-doc" aria-hidden><span className="mono">PDF · 2 pages</span><span className="serif">{title}</span></div>
      <div style={{ flex: 1 }}>
        <span className="kicker">Free field guide</span>
        <h3 className="serif" style={{ fontSize: 26, margin: "6px 0" }}>{title}</h3>
        <p className="dim" style={{ marginTop: 0 }}>{pitch}</p>
        {state.url ? (
          <div><p className="form-ok">{state.ok}</p><a className="btn btn-solid" href={state.url} download>Download the PDF</a></div>
        ) : (
          <form onSubmit={submit}>
            <div className="row" style={{ flexWrap: "nowrap" }}>
              <label className="sr-only" htmlFor={`lm-${slug}`}>Email</label>
              <input id={`lm-${slug}`} className="input" type="email" required placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} />
              <button className="btn btn-solid" disabled={busy}>{busy ? "Sending…" : "Send it"}</button>
            </div>
            <label className="check" style={{ marginTop: 10 }}>
              <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} required />
              <span className="dim">Send me the guide and three short follow-up emails. Unsubscribe any time. <a href="/privacy">Privacy</a></span>
            </label>
            {state.err && <p className="form-error">{state.err}</p>}
          </form>
        )}
      </div>
    </aside>
  );
}
