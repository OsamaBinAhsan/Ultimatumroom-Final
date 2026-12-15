# UltimatumRoom v4

An arcade with a weekly coin tournament, a coin shop, and five editorial sections (Reviews, Style Lab, Recipes, News, Blogs), built from the *UltimatumRoom Master Platform Documentation v4.0.0*.

- **Web app:** Next.js 16 (App Router, React 19), TypeScript
- **Database:** MySQL 8.0 or TiDB Cloud Starter (`mysql2`)
- **Realtime game server:** Node + Socket.io (separate process, `server/realtime.ts`)

---

## What's in the box

| Area | Where |
|---|---|
| Home, five editorial sections with their widgets (BLUF summary, spec comparator, sticky scorecard, buy box with FTC disclosure, scent pyramid, style grid, lead magnets, recipe scaler + checklist, news ticker, sentiment poll, reactions, quote clipper, reading progress) | `app/reviews`, `app/fashion`, `app/recipes`, `app/news`, `app/blogs`, `components/editorial`, `components/reviews`, `components/fashion`, `components/recipes` |
| Arcade hub, 7 game pages (each with a 500+ word guide, controls matrix, FAQ, patch notes, VideoGame JSON-LD) | `app/arcade`, `lib/games/guides.ts` |
| Game wrapper: ready screen, 3-2-1 countdown, aspect-locked canvas, touch joystick/buttons/lane pads, loadout drawer, Top-10 drawer, results | `components/arcade/GameWrapper.tsx` |
| Solo games: Neon Asteroid Blitz, Cyber Slicer 2099, Dungeon Loot Dash | sims in `lib/games/sim`, renderers in `components/arcade/games` |
| Multiplayer: Hyper-Chess, Pixel Kitchen Rush, The Architect & The Rat, Sabotage Circuit (4-character room codes, lobby, ready-up, chat, reconnect) | `server/games`, `components/arcade/mp` |
| Weekly leaderboards (relic podium, Top-10, Sunday 23:59:59 UTC countdown, public payout audit log) | `app/leaderboards` |
| Shop: 4-slot loadout, 360° inspect pedestal, cosmetics, per-game gear, audio themes, sponsor vouchers (serial pool), paid PDF download | `app/shop`, `app/api/shop` |
| Accounts: guest play with no sign-up wall, upgrade guest → account keeps coins | `lib/auth.ts`, `app/account` |
| Admin console: dashboard, post editor for every section, scheduler calendar (UTC), shop manager + CSV code upload + preview, 1-click payouts, users & wallet adjustments, inquiries, kill switches | `app/admin` |
| Trust pages: About & standards, Press & media kit (live stats), Contact, Privacy, Terms | `app/about` etc. |
| SEO: per-page metadata, JSON-LD (Review, Recipe, NewsArticle, Article, VideoGame), `sitemap.xml`, `robots.txt` | `app/sitemap.ts`, `app/robots.ts` |

## Security changes from the documentation

The doc's design had a few holes that matter because coins can be swapped for real sponsor vouchers. These were fixed while building:

1. **Browsers never report scores.** Solo games run a deterministic 60 Hz simulation from a seed the server picks. The browser sends only its input log; the server replays it and computes the score. Runs that finish faster than real time, exceed a per-game score-per-second ceiling, or are submitted twice are rejected.
2. **No host-authority multiplayer.** The doc used PeerJS with the host's browser deciding results. All four multiplayer games run on the authoritative Socket.io server instead; browsers only send inputs.
3. **Rewarded ads double coins, never scores.** The rewarded-video callback is a signed server-to-server call (HMAC) and only adds coins for one run, inside the daily cap.
4. **Economy limits:** 600 coins/day from games per account, coin-paying multiplayer matches capped per game per day, max 3 coin-paying Hyper-Chess games per day against the same opponent, minimum match length to pay.
5. **Shop:** prices and ownership are checked on the server with row locks; double-clicks can't double-charge; voucher codes are allocated under a row lock on the item so two buyers never get the same code; per-user voucher limits.
6. **Payouts:** only a finished week can be paid, each player's best score counts once, each week/game is paid at most once (unique constraints + idempotency keys), and boards are kept by week instead of being truncated.
7. **Kill switches:** Economy freeze and Maintenance mode in the admin console.
8. Same-origin checks on every write, rate limits, parameterised SQL everywhere, sanitised Markdown, escaped JSON-LD.

Every schema addition is marked `[ADDED]` in `db/schema.sql` with the reason.

---

## Run it locally

You need **Node 20+** and a **MySQL 8** server you can reach. The quickest local option is Docker:

```bash
docker run -e MYSQL_ROOT_PASSWORD=change-me -p 3306:3306 -d --name ultimatumroom-mysql mysql:8.4
```

Then:

```bash
npm install
cp .env.example .env.local      # then edit it: DB password, AUTH_SECRET, ADMIN_EMAILS
npm run db:setup -- --samples   # creates the DB, tables, games, shop items and 10 sample posts
npm run dev                     # web app on http://localhost:3000
npm run realtime                # in a second terminal: game server on http://localhost:4001
```

Sign up with an email listed in `ADMIN_EMAILS` and that account becomes **SUPER_ADMIN**; the Admin link appears in the header.

The sample posts are clearly fake placeholders (the two reviews are marked "Sample review"). Replace or delete them in **Admin → Content** before launch.

### Checks

```bash
npm test        # 17 tests: replay determinism for all solo games, chess rules (perft), week/payout maths
npm run lint
npm run build
```

---

## Deploying

The web app and the realtime server are two separate deployments.

**Web app → Vercel (or any Node host).** Set the environment variables from `.env.example`. `vercel.json` schedules two cron jobs: weekly payouts every Monday 00:05 UTC (right after the board closes) and the lead-magnet email queue daily. Vercel sends `Authorization: Bearer $CRON_SECRET` automatically when `CRON_SECRET` is set.

**Database → TiDB Cloud Starter** (free, MySQL-compatible; any MySQL 8 host also works). Create a cluster, copy its connection URL into `DATABASE_URL` with `MYSQL_SSL=true` in Vercel's environment variables and in your local `.env.local` (never commit it or paste it anywhere public), then run `npm run db:setup` once from your machine.

**Realtime server → any host that keeps a Node process running** (Railway, Render, Fly.io, Azure App Service, a small VPS). Vercel can't host it because it holds WebSocket connections open. Start command: `npm run realtime`. It needs the same `AUTH_SECRET` and database settings as the web app, plus `REALTIME_ALLOWED_ORIGINS` set to your site URL. Point `NEXT_PUBLIC_REALTIME_URL` in the web app at it. Run a single instance (rooms live in memory).

**Optional integrations** stay hidden until configured: `RESEND_API_KEY` (nurture emails), `NEXT_PUBLIC_ADSENSE_CLIENT` (ad slots), `REWARDED_AD_SSV_SECRET` (rewarded-video callback at `/api/ads/rewarded/callback`; map your ad network's SSV parameters to `run_id`, `user_id`, `ts`, `sig`).

---

## Project layout

```
app/                Next.js routes (pages + API)
  admin/            admin console (role-guarded)
  api/              JSON endpoints; every handler re-checks auth and roles
components/         UI by area (arcade, admin, editorial, fx, shop, ...)
lib/                server logic: db, auth, economy, posts, games registry + sims
server/             realtime Socket.io server and the 4 multiplayer game rules
db/                 schema.sql, seed data, sample posts
assets/downloads/   paid PDF (served only after purchase)
public/guides/      lead-magnet PDFs
tests/              node:test suites (npm test)
```

## Not included yet

Kept to the documentation's scope on purpose. Things you'll likely want as it grows: a real ad network account and rewarded-video SDK, a transactional email account, more shop items and sponsor vouchers, real editorial content, image uploads in the editor (covers take a URL today), and horizontal scaling for the realtime server (Redis adapter).
