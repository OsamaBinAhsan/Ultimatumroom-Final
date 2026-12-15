"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

async function post(url: string, body: unknown) {
  const res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  return res.json() as Promise<{ ok: boolean; error?: string; [k: string]: unknown }>;
}

/** One-click weekly payout with an explicit confirm step. */
export function PayoutButton({ week, alreadyPaid }: { week: string; alreadyPaid: boolean }) {
  const router = useRouter();
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  if (alreadyPaid) return <p className="form-ok">Week {week} has been paid.</p>;
  return (
    <div style={{ display: "grid", gap: 8 }}>
      {!confirm ? <button className="btn btn-solid" onClick={() => setConfirm(true)}>Process payouts for {week}</button> : (
        <div className="row" style={{ gap: 8 }}>
          <button className="btn btn-solid" disabled={busy} onClick={async () => {
            setBusy(true);
            const j = await post("/api/admin/leaderboards/process-payouts", { week });
            setBusy(false); setConfirm(false);
            setMsg({ ok: j.ok, text: j.ok ? "Payouts processed." : j.error ?? "Failed." });
            router.refresh();
          }}>{busy ? "Paying…" : `Yes, pay week ${week}`}</button>
          <button className="btn" onClick={() => setConfirm(false)}>Cancel</button>
        </div>
      )}
      {msg && <p className={msg.ok ? "form-ok" : "form-error"}>{msg.text}</p>}
    </div>
  );
}

export function SettingToggle({ k, label, desc, value }: { k: "ECONOMY_FREEZE" | "MAINTENANCE_MODE"; label: string; desc: string; value: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  return (
    <div className="cell card-pad setting">
      <div>
        <p className="kicker" style={{ color: value ? "#ff6b81" : undefined }}>{label}: {value ? "ON" : "off"}</p>
        <p className="dim" style={{ margin: 0 }}>{desc}</p>
        {err && <p className="form-error">{err}</p>}
      </div>
      <button className={`btn${value ? "" : " btn-solid"}`} disabled={busy} aria-pressed={value} onClick={async () => {
        setBusy(true);
        const j = await post("/api/admin/settings", { key: k, value: !value });
        setBusy(false);
        if (!j.ok) setErr(j.error ?? "Failed."); else router.refresh();
      }}>{value ? "Turn off" : "Turn on"}</button>
    </div>
  );
}

export function UserRow({ u, selfId }: { u: { id: string; username: string; email: string; role: string; is_guest: boolean; coin_balance: number; created_at: string }; selfId: string }) {
  const router = useRouter();
  const [delta, setDelta] = useState("");
  const [reason, setReason] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  return (
    <tr>
      <td>{u.username}{u.is_guest ? <span className="hud dim"> · guest</span> : null}<span className="hud dim" style={{ display: "block" }}>{u.is_guest ? "" : u.email}</span></td>
      <td>
        <select className="select" value={u.role} disabled={u.is_guest || u.id === selfId} onChange={async (e) => {
          const j = await post("/api/admin/users", { userId: u.id, action: "role", role: e.target.value });
          setMsg({ ok: j.ok, text: j.ok ? "Role saved." : j.error ?? "" }); router.refresh();
        }}>
          {["USER", "EDITOR", "SUPER_ADMIN"].map((r) => <option key={r}>{r}</option>)}
        </select>
      </td>
      <td className="num tabnum">◎ {u.coin_balance.toLocaleString("en-US")}</td>
      <td>
        <form className="row" style={{ gap: 6 }} onSubmit={async (e) => {
          e.preventDefault();
          const j = await post("/api/admin/users", { userId: u.id, action: "adjust", delta: Number(delta), reason });
          setMsg({ ok: j.ok, text: j.ok ? `New balance ◎ ${j.balance}` : j.error ?? "" });
          if (j.ok) { setDelta(""); setReason(""); router.refresh(); }
        }}>
          <input className="input" style={{ width: 90 }} type="number" placeholder="±coins" value={delta} onChange={(e) => setDelta(e.target.value)} aria-label="Coin adjustment" />
          <input className="input" style={{ width: 160 }} placeholder="Reason" value={reason} onChange={(e) => setReason(e.target.value)} aria-label="Reason" />
          <button className="btn btn-sm" disabled={!delta || reason.length < 3}>Adjust</button>
        </form>
        {msg && <span className={msg.ok ? "form-ok" : "form-error"}>{msg.text}</span>}
      </td>
    </tr>
  );
}
