# Graph Report - UltimatumRoom  (2026-12-15)

## Corpus Check
- 172 files · ~81,676 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 4 file(s) not represented in the graph (top: (none) 2, .example 1, .ico 1)

## Summary
- 981 nodes · 2630 edges · 61 communities (47 shown, 14 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 30 edges (avg confidence: 0.84)
- Token cost: 198,133 input · 0 output

## Community Hubs (Navigation)
- Editorial Content & Posts
- API Routes, Auth & DB
- Hyper-Chess Engine
- Admin Post Editor
- Editorial Hub Pages
- Realtime Socket Server
- Shop & Wallet UI
- Admin Dashboard
- Kitchen & Architect Views
- Cyber Slicer Sim
- Platform Docs (README)
- Game Wrapper & Lobby
- Arcade & Leaderboard Pages
- Dev Dependencies
- TypeScript Config
- Game Registry & Types
- Arcade Economy & Rewarded Ads
- Neon Asteroid Sim
- Sim Input Recorder
- Dungeon Loot Dash UI
- Contact & Press Pages
- Dungeon Sim
- Server Game Types
- Runtime Dependencies
- Style Lab Guides (PDF)
- Kitchen Game State
- Email Nurture Cron
- Weekly Payouts
- Game Page & Ad Slots
- Admin Layout & Nav
- Shop Page & Item Registry
- Arcade Field Manual (PDF)
- Room Codes & Lobby Hook
- DB Seed & Setup
- Legal & About Pages
- Account & Auth Forms
- Fashion Hub & Lead Magnet
- Solo Runtime & Particles
- Kitchen Game Logic
- Admin Shop Manager
- Audio Engine
- NPM Scripts
- RoomGame Interface
- Sabotage Game Logic
- ESLint Config
- SoloSimulation Interface
- Architect Game Logic
- Static Home Page
- Touch Controls
- Realtime Tickets
- Admin & Kill Switches (Docs)
- Economy Limits & Ads (Docs)
- Vercel Crons
- Next.js Upgrade Workflow
- Arcade & GameWrapper (Docs)
- SEO & Security (Docs)
- Coin Shop Rules (Docs)
- Editorial Sections (Docs)
- Guest Play (Docs)
- Trust Pages (Docs)

## God Nodes (most connected - your core abstractions)
1. `next` - 61 edges
2. `AppError` - 59 edges
3. `query()` - 53 edges
4. `react` - 46 edges
5. `ThemeScope()` - 43 edges
6. `queryOne()` - 38 edges
7. `jsonBody()` - 36 edges
8. `getCurrentUser` - 31 edges
9. `withTx()` - 23 edges
10. `route()` - 22 edges

## Surprising Connections (you probably didn't know these)
- `FashionHub()` --indirect_call--> `toCard()`  [INFERRED]
  app/(site)/fashion/page.tsx → components/editorial/PostCard.tsx
- `play()` --calls--> `sfx()`  [EXTRACTED]
  components/arcade/GameWrapper.tsx → lib/audio.ts
- `About()` --calls--> `ThemeScope()`  [EXTRACTED]
  app/(site)/about/page.tsx → components/layout/ThemeScope.tsx
- `AccountPage()` --calls--> `ThemeScope()`  [EXTRACTED]
  app/(site)/account/page.tsx → components/layout/ThemeScope.tsx
- `AccountPage()` --calls--> `getCurrentUser`  [EXTRACTED]
  app/(site)/account/page.tsx → lib/auth.ts

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **Anti-abuse controls protecting coin-to-voucher economy** — readme_server_side_score_replay, readme_authoritative_multiplayer, readme_rewarded_ads_hmac, readme_economy_limits, readme_shop_server_checks, readme_payout_idempotency, readme_kill_switches [EXTRACTED 1.00]
- **Platform stack: web app, database, realtime server** — readme_next_js_16, readme_sql_server_database, readme_realtime_game_server [EXTRACTED 1.00]
- **Seven arcade games sharing weekly leaderboards** — assets_downloads_arcade_field_manual_pixel_kitchen_rush, assets_downloads_arcade_field_manual_the_architect_the_rat, assets_downloads_arcade_field_manual_sabotage_circuit, assets_downloads_arcade_field_manual_hyper_chess, assets_downloads_arcade_field_manual_neon_asteroid_blitz, assets_downloads_arcade_field_manual_cyber_slicer_2099, assets_downloads_arcade_field_manual_dungeon_loot_dash, assets_downloads_arcade_field_manual_weekly_leaderboard [EXTRACTED 1.00]
- **Four-slot scent wardrobe** — public_guides_scent_wardrobe_field_guide_fresh, public_guides_scent_wardrobe_field_guide_woody, public_guides_scent_wardrobe_field_guide_warm, public_guides_scent_wardrobe_field_guide_wild_card, public_guides_scent_wardrobe_field_guide_scent_wardrobe [EXTRACTED 1.00]
- **Style Lab 30-day observe-then-curate workflow** — public_guides_daily_wear_log_journal_daily_wear_log, public_guides_daily_wear_log_journal_signature_pieces, public_guides_scent_wardrobe_field_guide_one_month_rotation_plan, public_guides_scent_wardrobe_field_guide_scent_wardrobe [INFERRED 0.75]

## Communities (61 total, 14 thin omitted)

### Community 0 - "Editorial Content & Posts"
Cohesion: 0.05
Nodes (76): robots(), ContentList(), Scheduler(), BlogPost(), dynamic, generateMetadata(), dynamic, FashionArticle() (+68 more)

### Community 1 - "API Routes, Auth & DB"
Cohesion: 0.08
Nodes (83): DELETE, parseForm(), POST, PUT, revalidate(), saveTags(), POST, POST (+75 more)

### Community 2 - "Hyper-Chess Engine"
Cohesion: 0.09
Nodes (45): clock(), GLYPH, HyperChessView(), Player(), Snap, ABILITIES, Ability, applyRaw() (+37 more)

### Community 3 - "Admin Post Editor"
Cohesion: 0.07
Nodes (32): dynamic, GET, EditPost(), NewPost(), body, display, metadata, mono (+24 more)

### Community 4 - "Editorial Hub Pages"
Cohesion: 0.16
Nodes (22): BlogsHub(), dynamic, metadata, dynamic, metadata, RecipesHub(), dynamic, metadata (+14 more)

### Community 5 - "Realtime Socket Server"
Cohesion: 0.12
Nodes (21): gearMods(), startRun(), buckets, FACTORIES, finishMatch(), http, io, joinRoom() (+13 more)

### Community 6 - "Shop & Wallet UI"
Cohesion: 0.15
Nodes (16): SentimentPoll(), vote(), Pedestal(), PedestalItem, HudUser, refreshWallet(), Confetti(), FILTERS (+8 more)

### Community 7 - "Admin Dashboard"
Cohesion: 0.19
Nodes (13): AdminInquiries(), AdminDashboard(), lastDays(), AdminSettings(), AdminUsers(), PayoutButton(), post(), SettingToggle() (+5 more)

### Community 8 - "Kitchen & Architect Views"
Cohesion: 0.12
Nodes (18): ArchitectView(), RAT_COLORS, Snap, TrapKind, TRAPS, Chef, CHEF_COLORS, drawIng() (+10 more)

### Community 9 - "Cyber Slicer Sim"
Cohesion: 0.12
Nodes (16): flashes, LANE_KEYS, LANE_LABEL, spec, AstState, Rng, DunState, comboMultiplier() (+8 more)

### Community 10 - "Platform Docs (README)"
Cohesion: 0.11
Nodes (15): generate-agent-files.js (next dev writer of AGENTS block), node_modules/next/dist/docs guides, db/schema.sql ([ADDED] schema markers), UltimatumRoom Master Platform Documentation v4.0.0, Multiplayer games (Hyper-Chess, Pixel Kitchen Rush, The Architect & The Rat, Sabotage Circuit), Next.js 16 web app (App Router, React 19, TypeScript), Not included yet (ad network, email, Redis adapter scaling, uploads), PeerJS host-authority design (original doc) (+7 more)

### Community 11 - "Game Wrapper & Lobby"
Cohesion: 0.14
Nodes (14): BoardRow, GameWrapper(), play(), LoadoutDrawer(), MpChat(), Phase, RATIO, SlotChoice (+6 more)

### Community 12 - "Arcade & Leaderboard Pages"
Cohesion: 0.18
Nodes (12): ArcadePage(), dynamic, GameCard(), metadata, dynamic, MEDAL, metadata, Countdown() (+4 more)

### Community 13 - "Dev Dependencies"
Cohesion: 0.15
Nodes (18): devDependencies, tsx@^4.23.16, @types/mssql@^12.3.2, @types/node@^20, @types/react@^19, @types/react-dom@^19, @types/sanitize-html@^2.16.2, typescript@^5 (+10 more)

### Community 14 - "TypeScript Config"
Cohesion: 0.11
Nodes (18): compilerOptions, allowJs, esModuleInterop, incremental, isolatedModules, jsx, lib, module (+10 more)

### Community 15 - "Game Registry & Types"
Cohesion: 0.19
Nodes (10): MP_GAMES, SOLO_GAMES, SabotageView(), Snap, MpViewProps, EquippedLoadout, GameFx, ScoreSubmissionResponse (+2 more)

### Community 16 - "Arcade Economy & Rewarded Ads"
Cohesion: 0.24
Nodes (14): GET(), BoardRow, clamp(), getEquippedLoadout(), InvRow, safeColor(), settleScore(), weeklyRank() (+6 more)

### Community 17 - "Neon Asteroid Sim"
Cohesion: 0.14
Nodes (11): spec, neonBackdrop(), AST_INPUT, AstEvent, Missile, Rock, SIZE_R, SIZE_SCORE (+3 more)

### Community 18 - "Sim Input Recorder"
Cohesion: 0.19
Nodes (6): expandInputs(), InputRecorder, makeRng(), replay(), TICK_HZ, playAndReplay()

### Community 19 - "Dungeon Loot Dash UI"
Cohesion: 0.19
Nodes (13): DungeonLootDash(), spec, anyKey(), hudText(), Keys, Particle, RunCtx, SoloGameSpec (+5 more)

### Community 20 - "Contact & Press Pages"
Cohesion: 0.21
Nodes (8): Contact(), metadata, dynamic, metadata, Press(), ContactForm(), LIVE, platformStats()

### Community 21 - "Dungeon Sim"
Cohesion: 0.16
Nodes (11): asteroidsSim, clampGear(), coinArc(), DunEvent, dungeonSim, generate(), Hazard, HazardKind (+3 more)

### Community 22 - "Server Game Types"
Cohesion: 0.18
Nodes (11): GearMods, AR, Rat, Trap, TrapKind, TRAPS, Agent, Panel (+3 more)

### Community 23 - "Runtime Dependencies"
Cohesion: 0.14
Nodes (14): dependencies, jose@^6.3.1, marked@^18.4.1, next@16.5.1, react@19.3.1, react-dom@19.3.1, sanitize-html@^2.18.2, server-only@^0.0.1 (+6 more)

### Community 24 - "Style Lab Guides (PDF)"
Cohesion: 0.18
Nodes (10): Daily Wear-Log Journal (30 days), Log columns: outfit, scent, weather, felt (1-5), compliments, UltimatumRoom Style Lab, Top / heart / base notes longevity, Fresh slot, Scent Wardrobe Field Guide, UltimatumRoom Style Lab, Warm slot (+2 more)

### Community 25 - "Kitchen Game State"
Cohesion: 0.14
Nodes (13): Chef, CRATES, Ingredient, IState, Item, Kind, KITCHEN_MAP, Order (+5 more)

### Community 26 - "Email Nurture Cron"
Cohesion: 0.26
Nodes (9): GET(), isCronAuthorized(), NURTURE_DELAYS_DAYS, runNurtureQueue(), sendEmail(), sendNurtureStep(), siteUrl(), LEAD_MAGNETS (+1 more)

### Community 27 - "Weekly Payouts"
Cohesion: 0.40
Nodes (9): GET(), AdminLeaderboards(), LeaderboardsPage(), weeklyBoard(), payoutHistory(), processWeeklyPayouts(), isoWeekId(), PAYOUT_TIERS (+1 more)

### Community 28 - "Game Page & Ad Slots"
Cohesion: 0.22
Nodes (10): dynamic, GamePage(), generateMetadata(), SLOT_LABEL, AdSlot(), BOARD_FAQ, COINS_FAQ, GameGuide (+2 more)

### Community 29 - "Admin Layout & Nav"
Cohesion: 0.21
Nodes (7): AdminLayout(), dynamic, metadata, AdminNav(), LINKS, nextConfig, next

### Community 30 - "Shop Page & Item Registry"
Cohesion: 0.21
Nodes (9): dynamic, metadata, ShopPage(), allSlots, GameMeta, getGameById(), NetworkingModel, GameLoadoutSlot (+1 more)

### Community 31 - "Arcade Field Manual (PDF)"
Cohesion: 0.18
Nodes (11): Arcade Field Manual, Center Core bonus mana, Cyber Slicer 2099, Dungeon Loot Dash, Gravity Well ability, Hyper-Chess, Neon Asteroid Blitz, Pixel Kitchen Rush (+3 more)

### Community 32 - "Room Codes & Lobby Hook"
Cohesion: 0.21
Nodes (10): RoomCodeEntry(), ChatLine, fetchTicket(), LobbyPlayer, ResultRow, Results, RoomState, useRoom() (+2 more)

### Community 33 - "DB Seed & Setup"
Cohesion: 0.21
Nodes (9): SAMPLE_POSTS, SamplePost, EDITORIAL_USER_ID, SeedItem, SHOP_ITEMS, mssql@^12.8.4, mssql, loadEnv() (+1 more)

### Community 34 - "Legal & About Pages"
Cohesion: 0.29
Nodes (7): About(), metadata, metadata, Privacy(), metadata, Terms(), ThemeScope()

### Community 35 - "Account & Auth Forms"
Cohesion: 0.27
Nodes (6): AccountPage(), dynamic, metadata, AuthForms(), LogoutButton(), n()

### Community 36 - "Fashion Hub & Lead Magnet"
Cohesion: 0.27
Nodes (7): CLUSTERS, dynamic, FashionHub(), metadata, LeadMagnet(), hex(), ShaderHero()

### Community 37 - "Solo Runtime & Particles"
Cohesion: 0.18
Nodes (5): CyberSlicer2099(), NeonAsteroidBlitz(), gearFromLoadout(), Particles, startSoloGame()

### Community 38 - "Kitchen Game Logic"
Cohesion: 0.31
Nodes (9): clampNum(), createKitchen(), facingTile(), gearOf(), pick(), serve(), toast(), key() (+1 more)

### Community 39 - "Admin Shop Manager"
Cohesion: 0.31
Nodes (5): AdminShop(), AdminItem, BLANK, ShopManager(), GAMES

### Community 40 - "Audio Engine"
Cohesion: 0.28
Nodes (8): stamp(), ac(), noise(), PRESETS, setMuted(), SfxName, tone(), AudioPreset

### Community 41 - "NPM Scripts"
Cohesion: 0.25
Nodes (8): scripts, build, db:setup, dev, lint, realtime, start, test

### Community 43 - "Sabotage Game Logic"
Cohesion: 0.48
Nodes (6): createSabotage(), alive(), checkWin(), post(), randomViewer(), resolveVote()

### Community 44 - "ESLint Config"
Cohesion: 0.33
Nodes (5): eslintConfig, eslint@^10, eslint-config-next@16.5.1, eslint, eslint-config-next

### Community 46 - "Architect Game Logic"
Cohesion: 0.47
Nodes (4): createArchitect(), blocked(), pathExists(), wallAt()

### Community 49 - "Realtime Tickets"
Cohesion: 0.60
Nodes (4): key(), signTicket(), TicketClaims, verifyTicket()

### Community 50 - "Admin & Kill Switches (Docs)"
Cohesion: 0.50
Nodes (4): Admin console (editor, scheduler, shop manager, payouts, kill switches), ADMIN_EMAILS grants SUPER_ADMIN, Kill switches (Economy freeze, Maintenance mode), Local setup (Docker MSSQL, db:setup, dev, realtime)

## Knowledge Gaps
- **30 isolated node(s):** `node_modules/next/dist/docs guides`, `generate-agent-files.js (next dev writer of AGENTS block)`, `experimental.agentUpgrade workflow`, `UltimatumRoom Master Platform Documentation v4.0.0`, `Five editorial sections (Reviews, Style Lab, Recipes, News, Blogs) and widgets` (+25 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 332 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **14 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `react` connect `Shop & Wallet UI` to `Editorial Content & Posts`, `API Routes, Auth & DB`, `Hyper-Chess Engine`, `Admin Post Editor`, `Editorial Hub Pages`, `Admin Dashboard`, `Kitchen & Architect Views`, `Cyber Slicer Sim`, `Game Wrapper & Lobby`, `Arcade & Leaderboard Pages`, `Dev Dependencies`, `Game Registry & Types`, `Neon Asteroid Sim`, `Dungeon Loot Dash UI`, `Contact & Press Pages`, `Runtime Dependencies`, `Game Page & Ad Slots`, `Room Codes & Lobby Hook`, `Account & Auth Forms`, `Fashion Hub & Lead Magnet`, `Admin Shop Manager`?**
  _High betweenness centrality (0.171) - this node is a cross-community bridge._
- **What connects `node_modules/next/dist/docs guides`, `generate-agent-files.js (next dev writer of AGENTS block)`, `experimental.agentUpgrade workflow` to the rest of the system?**
  _30 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Editorial Content & Posts` be split into smaller, more focused modules?**
  _Cohesion score 0.05354691075514874 - nodes in this community are weakly interconnected._
- **Why does `next` connect `Admin Layout & Nav` to `Editorial Content & Posts`, `API Routes, Auth & DB`, `Admin Post Editor`, `Editorial Hub Pages`, `Shop & Wallet UI`, `Admin Dashboard`, `Game Wrapper & Lobby`, `Arcade & Leaderboard Pages`, `Dev Dependencies`, `Game Registry & Types`, `Arcade Economy & Rewarded Ads`, `Contact & Press Pages`, `Runtime Dependencies`, `Email Nurture Cron`, `Weekly Payouts`, `Game Page & Ad Slots`, `Shop Page & Item Registry`, `Room Codes & Lobby Hook`, `Legal & About Pages`, `Account & Auth Forms`, `Fashion Hub & Lead Magnet`, `Admin Shop Manager`?**
  _High betweenness centrality (0.152) - this node is a cross-community bridge._
- **Should `API Routes, Auth & DB` be split into smaller, more focused modules?**
  _Cohesion score 0.07545045045045046 - nodes in this community are weakly interconnected._
- **Why does `queryOne()` connect `API Routes, Auth & DB` to `Editorial Content & Posts`, `DB Seed & Setup`, `Realtime Socket Server`, `Admin Dashboard`, `Arcade Economy & Rewarded Ads`, `Contact & Press Pages`, `Email Nurture Cron`, `Weekly Payouts`?**
  _High betweenness centrality (0.041) - this node is a cross-community bridge._
- **Should `Hyper-Chess Engine` be split into smaller, more focused modules?**
  _Cohesion score 0.09361393323657474 - nodes in this community are weakly interconnected._