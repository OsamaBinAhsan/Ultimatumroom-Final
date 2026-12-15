import Link from "next/link";
import { listAllForAdmin } from "@/lib/posts";
import { fmtUtc } from "@/lib/site";

/** Editorial scheduler: queue tabs + a UTC month calendar of scheduled and published posts. */
export default async function Scheduler({ searchParams }: PageProps<"/admin/scheduler">) {
  const sp = await searchParams;
  const tab = (["DRAFT", "SCHEDULED", "PUBLISHED"] as const).find((t) => t === sp.tab) ?? "SCHEDULED";
  const now = new Date();
  const m = typeof sp.m === "string" && /^\d{4}-\d{2}$/.test(sp.m) ? sp.m : now.toISOString().slice(0, 7);
  const [yy, mm] = m.split("-").map(Number);
  const first = new Date(Date.UTC(yy, mm - 1, 1));
  const daysIn = new Date(Date.UTC(yy, mm, 0)).getUTCDate();
  const lead = (first.getUTCDay() + 6) % 7; // Monday-first
  const prev = new Date(Date.UTC(yy, mm - 2, 1)).toISOString().slice(0, 7), next = new Date(Date.UTC(yy, mm, 1)).toISOString().slice(0, 7);

  const posts = await listAllForAdmin();
  const queue = posts.filter((p) => p.status === tab).sort((a, b) => +new Date(a.scheduledFor ?? a.updatedAt) - +new Date(b.scheduledFor ?? b.updatedAt));
  const byDay = new Map<number, typeof posts>();
  for (const p of posts) {
    const d = p.status === "SCHEDULED" ? p.scheduledFor : p.status === "PUBLISHED" ? p.publishedAt : null;
    if (!d) continue;
    const dt = new Date(d);
    if (dt.getUTCFullYear() !== yy || dt.getUTCMonth() !== mm - 1) continue;
    const k = dt.getUTCDate();
    byDay.set(k, [...(byDay.get(k) ?? []), p]);
  }
  const counts = { DRAFT: 0, SCHEDULED: 0, PUBLISHED: 0 };
  for (const p of posts) counts[p.status]++;

  return (
    <div className="admin-page">
      <header className="admin-head"><div><p className="kicker">All times UTC</p><h1 className="display display-m">Scheduler</h1></div><Link className="btn btn-solid" href="/admin/content/new">New post</Link></header>
      <nav className="row" style={{ gap: 6 }}>
        {(["SCHEDULED", "DRAFT", "PUBLISHED"] as const).map((t) => <Link key={t} href={`/admin/scheduler?tab=${t}&m=${m}`} className={`pill${tab === t ? " on" : ""}`}>{t.toLowerCase()} · {counts[t]}</Link>)}
      </nav>
      <div className="cell card-pad">
        {queue.length === 0 ? <p className="dim">Nothing in this queue.</p> : (
          <ul className="plain-list">{queue.slice(0, 30).map((p) => <li key={p.id} className="row between"><Link href={`/admin/content/${p.id}`}>{p.title}</Link><span className="hud dim">{p.vertical} · {fmtUtc(p.status === "SCHEDULED" ? p.scheduledFor : p.status === "PUBLISHED" ? p.publishedAt : p.updatedAt)}</span></li>)}</ul>
        )}
      </div>
      <section className="cell card-pad">
        <div className="row between" style={{ marginBottom: 12 }}>
          <Link className="btn btn-sm" href={`/admin/scheduler?tab=${tab}&m=${prev}`}>← {prev}</Link>
          <p className="kicker" style={{ margin: 0 }}>{first.toLocaleString("en-US", { month: "long", year: "numeric", timeZone: "UTC" })}</p>
          <Link className="btn btn-sm" href={`/admin/scheduler?tab=${tab}&m=${next}`}>{next} →</Link>
        </div>
        <div className="cal">
          {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => <div key={d} className="cal-h hud">{d}</div>)}
          {Array.from({ length: lead }).map((_, i) => <div key={`b${i}`} className="cal-d empty" />)}
          {Array.from({ length: daysIn }).map((_, i) => {
            const d = i + 1;
            const isToday = now.getUTCFullYear() === yy && now.getUTCMonth() === mm - 1 && now.getUTCDate() === d;
            return (
              <div key={d} className={`cal-d${isToday ? " today" : ""}`}>
                <span className="hud dim">{d}</span>
                {(byDay.get(d) ?? []).slice(0, 4).map((p) => <Link key={p.id} href={`/admin/content/${p.id}`} className={`cal-ev ${p.status.toLowerCase()}`} title={p.title}>{p.title}</Link>)}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
