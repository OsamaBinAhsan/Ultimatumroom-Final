"use client";
import { useState } from "react";

export default function ContactForm({ defaultTopic = "advertising" }: { defaultTopic?: string }) {
  const [f, setF] = useState({ name: "", email: "", company: "", topic: defaultTopic, message: "", website: "" });
  const [state, setState] = useState<{ ok?: boolean; err?: string }>({});
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => setF({ ...f, [k]: e.target.value });
  async function submit(e: React.FormEvent) {
    e.preventDefault(); setBusy(true);
    const res = await fetch("/api/contact", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(f) });
    const data = await res.json(); setBusy(false);
    setState(res.ok ? { ok: true } : { err: data.error });
  }
  if (state.ok) return <div className="cell card-pad"><p className="form-ok" style={{ margin: 0 }}>Thanks. We read every message and reply within two working days.</p></div>;
  return (
    <form onSubmit={submit} className="cell card-pad">
      <div className="grid-2">
        <div className="field"><label className="label" htmlFor="cn">Name</label><input id="cn" className="input" required value={f.name} onChange={set("name")} /></div>
        <div className="field"><label className="label" htmlFor="ce">Email</label><input id="ce" className="input" type="email" required value={f.email} onChange={set("email")} /></div>
      </div>
      <div className="grid-2">
        <div className="field"><label className="label" htmlFor="cc">Company (optional)</label><input id="cc" className="input" value={f.company} onChange={set("company")} /></div>
        <div className="field"><label className="label" htmlFor="ct">Topic</label>
          <select id="ct" className="select" value={f.topic} onChange={set("topic")}>
            <option value="advertising">Advertising</option><option value="sponsorship">Game or tournament sponsorship</option><option value="partnership">Affiliate / voucher partnership</option>
            <option value="press">Press</option><option value="reader">Reader feedback or correction</option><option value="other">Other</option>
          </select></div>
      </div>
      <div className="field"><label className="label" htmlFor="cm">Message</label><textarea id="cm" className="textarea" required minLength={10} value={f.message} onChange={set("message")} /></div>
      <input tabIndex={-1} autoComplete="off" aria-hidden className="sr-only" value={f.website} onChange={set("website")} name="website" />
      {state.err && <p className="form-error">{state.err}</p>}
      <button className="btn btn-solid" style={{ marginTop: 16 }} disabled={busy}>{busy ? "Sending…" : "Send message"}</button>
    </form>
  );
}
