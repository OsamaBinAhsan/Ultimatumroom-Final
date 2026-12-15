import { SettingToggle } from "@/components/admin/AdminActions";
import { requireSuperAdminPage } from "@/lib/admin-guard";
import { getSettings } from "@/lib/platform";

export default async function AdminSettings() {
  await requireSuperAdminPage();
  const s = await getSettings();
  return (
    <div className="admin-page">
      <header className="admin-head"><div><p className="kicker">Emergency controls</p><h1 className="display display-m">Kill switches</h1></div></header>
      <SettingToggle k="ECONOMY_FREEZE" value={s.ECONOMY_FREEZE === "true"} label="Economy freeze"
        desc="Stops all coin movement: no game rewards, purchases, rewarded-ad bonuses or payouts. Games stay playable and scores still count. Use it if you suspect an exploit." />
      <SettingToggle k="MAINTENANCE_MODE" value={s.MAINTENANCE_MODE === "true"} label="Maintenance mode"
        desc="Blocks new multiplayer rooms and pauses the economy. Editorial pages stay online." />
      <p className="hud dim">Every change is written to the admin audit log.</p>
    </div>
  );
}
