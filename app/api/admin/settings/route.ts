import { route, jsonBody, str } from "@/lib/api";
import { requireRole } from "@/lib/auth";
import { AppError } from "@/lib/db";
import { setSetting, audit, SettingKey } from "@/lib/platform";

export const POST = route(async (req) => {
  const user = await requireRole("SUPER_ADMIN");
  const body = await jsonBody(req);
  const key = str(body.key, "key", { max: 40 }) as SettingKey;
  if (key !== "ECONOMY_FREEZE" && key !== "MAINTENANCE_MODE") throw new AppError("Unknown setting.");
  const value = body.value === true ? "true" : "false";
  await setSetting(key, value);
  await audit(user.id, "SETTING_CHANGE", { key, value });
  return { ok: true, key, value };
});
