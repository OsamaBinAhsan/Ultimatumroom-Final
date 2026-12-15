import { requireSuperAdminPage } from "@/lib/admin-guard";
import { query } from "@/lib/db";
import { fmtUtc } from "@/lib/site";

export default async function AdminInquiries() {
  await requireSuperAdminPage();
  const rows = await query<{ id: number; name: string; email: string; company: string | null; topic: string; message: string; created_at: Date }>(
    `SELECT TOP 200 id, name, email, company, topic, message, created_at FROM dbo.contact_inquiries ORDER BY created_at DESC`,
  );
  return (
    <div className="admin-page">
      <header className="admin-head"><div><p className="kicker">From the contact form</p><h1 className="display display-m">Inquiries</h1></div></header>
      {rows.length === 0 ? <p className="dim">No messages yet.</p> : rows.map((r) => (
        <article key={r.id} className="cell card-pad inquiry">
          <div className="row between"><b>{r.name}{r.company ? ` · ${r.company}` : ""}</b><span className="hud dim">{r.topic} · {fmtUtc(r.created_at)}</span></div>
          <a className="hud accent" href={`mailto:${r.email}`}>{r.email}</a>
          <p style={{ whiteSpace: "pre-wrap", margin: "8px 0 0" }}>{r.message}</p>
        </article>
      ))}
    </div>
  );
}
