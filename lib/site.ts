export function siteUrl() {
  return (process.env.SITE_URL || "http://localhost:3000").replace(/\/$/, "");
}

export const NAV = [
  { href: "/arcade", label: "Arcade" },
  { href: "/leaderboards", label: "Leaderboards" },
  { href: "/shop", label: "Shop" },
  { href: "/reviews", label: "Reviews" },
  { href: "/fashion", label: "Style Lab" },
  { href: "/recipes", label: "Recipes" },
  { href: "/news", label: "News" },
  { href: "/blogs", label: "Blogs" },
] as const;

export const VERTICAL_LABEL: Record<string, string> = {
  reviews: "Reviews", fashion: "Style Lab", recipes: "Recipes", news: "Newswire", blogs: "Culture",
};

export function fmtDate(d: Date | string | null | undefined) {
  if (!d) return "";
  return new Date(d).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric", timeZone: "UTC" });
}
export function fmtUtc(d: Date | string | null | undefined) {
  if (!d) return "";
  return new Date(d).toISOString().replace("T", " ").slice(0, 16) + " UTC";
}
export function n(nr: number) {
  return new Intl.NumberFormat("en-US").format(nr);
}

/** A post date, falling back to "now" for posts that have no publish time yet. */
export function postDate(d: Date | string | null | undefined) {
  return d ? new Date(d) : new Date();
}
