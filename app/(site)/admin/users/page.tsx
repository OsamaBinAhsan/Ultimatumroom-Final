import { UserRow } from "@/components/admin/AdminActions";
import { requireSuperAdminPage } from "@/lib/admin-guard";
import { query } from "@/lib/db";

export default async function AdminUsers({ searchParams }: PageProps<"/admin/users">) {
  const me = await requireSuperAdminPage();
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.trim().slice(0, 100) : "";
  const guests = sp.guests === "1";
  const users = await query<{ id: string; username: string; email: string; role: string; is_guest: boolean; coin_balance: number; created_at: Date }>(
    `SELECT p.id, p.username, p.email, p.role, p.is_guest, COALESCE(w.coin_balance, 0) AS coin_balance, p.created_at
       FROM user_profiles p LEFT JOIN wallets w ON w.player_id = p.id
      WHERE (@q = '' OR p.username LIKE CONCAT('%', @q, '%') OR p.email LIKE CONCAT('%', @q, '%')) AND (@guests = 1 OR p.is_guest = 0)
      ORDER BY p.created_at DESC LIMIT 100`,
    { q, guests: guests ? 1 : 0 },
  );
  return (
    <div className="admin-page">
      <header className="admin-head"><div><p className="kicker">Accounts</p><h1 className="display display-m">Users &amp; wallets</h1></div></header>
      <form className="row" style={{ gap: 8 }}>
        <input className="input" name="q" defaultValue={q} placeholder="Search username or email" style={{ maxWidth: 320 }} />
        <label className="check"><input type="checkbox" name="guests" value="1" defaultChecked={guests} /> Include guests</label>
        <button className="btn">Search</button>
      </form>
      <div className="table-scroll">
        <table className="table">
          <thead><tr><th>User</th><th>Role</th><th className="num">Balance</th><th>Adjust wallet (logged)</th></tr></thead>
          <tbody>{users.map((u) => <UserRow key={u.id} selfId={me.id} u={{ ...u, created_at: u.created_at.toISOString() }} />)}</tbody>
        </table>
      </div>
    </div>
  );
}
