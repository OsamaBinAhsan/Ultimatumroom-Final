-- ============================================================================
-- ULTIMATUMROOM MASTER DATABASE SCHEMA (MICROSOFT SQL SERVER 2022+ / AZURE SQL)
-- Based on Master Platform Documentation v4.0 section 6.
-- Additions over the doc are marked [ADDED] with the reason next to them.
-- Run with `npm run db:setup` (splits on GO) or paste into SSMS / Azure Data Studio.
-- Idempotent: every object is created only if it does not exist yet.
-- ============================================================================

-- 1. USER PROFILES & AUTHENTICATION IDENTITY
IF OBJECT_ID('dbo.user_profiles') IS NULL
CREATE TABLE [dbo].[user_profiles] (
    [id] NVARCHAR(64) NOT NULL PRIMARY KEY,
    [username] NVARCHAR(50) NOT NULL UNIQUE,
    [email] NVARCHAR(255) NOT NULL UNIQUE,
    [role] NVARCHAR(20) NOT NULL DEFAULT 'USER', -- 'USER' | 'EDITOR' | 'SUPER_ADMIN'
    [xp_total] INT NOT NULL DEFAULT 0,
    [avatar_url] NVARCHAR(MAX) NULL,
    [is_guest] BIT NOT NULL DEFAULT 0, -- [ADDED] guest-token players (no sign-up wall before play)
    [created_at] DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
    [updated_at] DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
    CONSTRAINT [CK_user_role] CHECK ([role] IN ('USER','EDITOR','SUPER_ADMIN'))
);
GO

-- [ADDED] The doc defines roles but no way to log in. Passwords are scrypt hashes.
IF OBJECT_ID('dbo.user_credentials') IS NULL
CREATE TABLE [dbo].[user_credentials] (
    [user_id] NVARCHAR(64) NOT NULL PRIMARY KEY,
    [password_hash] NVARCHAR(255) NOT NULL,
    [session_version] INT NOT NULL DEFAULT 1, -- bump to log out every session
    [updated_at] DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
    CONSTRAINT [FK_cred_profiles] FOREIGN KEY ([user_id]) REFERENCES [dbo].[user_profiles]([id]) ON DELETE CASCADE
);
GO

-- 2. VIRTUAL ECONOMY WALLETS & AUDIT LEDGER
IF OBJECT_ID('dbo.wallets') IS NULL
CREATE TABLE [dbo].[wallets] (
    [id] NVARCHAR(64) NOT NULL PRIMARY KEY DEFAULT NEWID(),
    [player_id] NVARCHAR(64) NOT NULL UNIQUE,
    [coin_balance] INT NOT NULL DEFAULT 0 CHECK ([coin_balance] >= 0),
    [lifetime_earned] INT NOT NULL DEFAULT 0,
    [last_updated] DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
    CONSTRAINT [FK_wallets_user_profiles] FOREIGN KEY ([player_id]) REFERENCES [dbo].[user_profiles]([id]) ON DELETE CASCADE
);
GO

IF OBJECT_ID('dbo.economy_transactions') IS NULL
CREATE TABLE [dbo].[economy_transactions] (
    [id] BIGINT IDENTITY(1,1) NOT NULL PRIMARY KEY,
    [player_id] NVARCHAR(64) NOT NULL,
    [transaction_type] NVARCHAR(32) NOT NULL, -- 'GAME_REWARD' | 'AD_BONUS' | 'TOURNAMENT_PAYOUT' | 'SHOP_PURCHASE' | 'ADMIN_ADJUST'
    [amount_delta] INT NOT NULL,
    [balance_after] INT NOT NULL,
    [reference_id] NVARCHAR(100) NULL,
    [idempotency_key] NVARCHAR(120) NULL, -- [ADDED] stops a retried request from paying twice
    [created_at] DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
    CONSTRAINT [FK_econ_tx_profiles] FOREIGN KEY ([player_id]) REFERENCES [dbo].[user_profiles]([id]) ON DELETE CASCADE
);
GO
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'UX_econ_tx_idempotency')
CREATE UNIQUE INDEX [UX_econ_tx_idempotency] ON [dbo].[economy_transactions] ([idempotency_key]) WHERE [idempotency_key] IS NOT NULL;
GO
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_econ_tx_player_time')
CREATE INDEX [IX_econ_tx_player_time] ON [dbo].[economy_transactions] ([player_id], [created_at] DESC);
GO

-- 3. ARCADE GAME REGISTRY & WEEKLY LEADERBOARDS
IF OBJECT_ID('dbo.games') IS NULL
CREATE TABLE [dbo].[games] (
    [id] NVARCHAR(64) NOT NULL PRIMARY KEY,
    [slug] NVARCHAR(100) NOT NULL UNIQUE,
    [title] NVARCHAR(150) NOT NULL,
    [tier] NVARCHAR(20) NOT NULL DEFAULT 'SOLO', -- 'MULTIPLAYER' | 'SOLO'
    [networking_model] NVARCHAR(20) NOT NULL DEFAULT 'LOCAL_SOLO', -- 'SOCKET_SERVER' | 'PEER_P2P' | 'LOCAL_SOLO'
    [max_players] INT NOT NULL DEFAULT 1,
    [is_active] BIT NOT NULL DEFAULT 1,
    [is_sponsored] BIT NOT NULL DEFAULT 0,
    [created_at] DATETIME2 NOT NULL DEFAULT GETUTCDATE()
);
GO

-- [ADDED] Server-issued play sessions. The server picks the seed and start time; the
-- score is computed by the server (replay or authoritative room), never sent by the browser.
IF OBJECT_ID('dbo.game_runs') IS NULL
CREATE TABLE [dbo].[game_runs] (
    [id] NVARCHAR(64) NOT NULL PRIMARY KEY,
    [game_id] NVARCHAR(64) NOT NULL,
    [user_id] NVARCHAR(64) NOT NULL,
    [seed] INT NOT NULL,
    [room_code] NVARCHAR(8) NULL,
    [status] NVARCHAR(16) NOT NULL DEFAULT 'STARTED', -- 'STARTED' | 'SCORED' | 'REJECTED'
    [score] INT NULL,
    [coins_awarded] INT NULL,
    [ad_bonus_claimed] BIT NOT NULL DEFAULT 0,
    [loadout_json] NVARCHAR(MAX) NULL, -- snapshot of GAME_GEAR etc. at start, so replays use the same modifiers
    [reject_reason] NVARCHAR(200) NULL,
    [started_at] DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
    [finished_at] DATETIME2 NULL,
    CONSTRAINT [FK_runs_games] FOREIGN KEY ([game_id]) REFERENCES [dbo].[games]([id]) ON DELETE CASCADE,
    CONSTRAINT [FK_runs_profiles] FOREIGN KEY ([user_id]) REFERENCES [dbo].[user_profiles]([id]) ON DELETE CASCADE
);
GO
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_runs_user_time')
CREATE INDEX [IX_runs_user_time] ON [dbo].[game_runs] ([user_id], [started_at] DESC);
GO

IF OBJECT_ID('dbo.leaderboards') IS NULL
CREATE TABLE [dbo].[leaderboards] (
    [id] BIGINT IDENTITY(1,1) NOT NULL PRIMARY KEY,
    [game_id] NVARCHAR(64) NOT NULL,
    [user_id] NVARCHAR(64) NOT NULL,
    [score] INT NOT NULL,
    [metadata_json] NVARCHAR(MAX) NULL,
    [week_identifier] NVARCHAR(32) NOT NULL, -- [ADDED] keeps history instead of TRUNCATE; e.g. '2026-W50'
    [run_id] NVARCHAR(64) NULL,              -- [ADDED] one leaderboard row per server-verified run
    [submitted_at] DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
    CONSTRAINT [FK_leaderboards_games] FOREIGN KEY ([game_id]) REFERENCES [dbo].[games]([id]) ON DELETE CASCADE,
    CONSTRAINT [FK_leaderboards_profiles] FOREIGN KEY ([user_id]) REFERENCES [dbo].[user_profiles]([id]) ON DELETE CASCADE
);
GO
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_leaderboards_game_score')
CREATE INDEX [IX_leaderboards_game_score] ON [dbo].[leaderboards] ([game_id], [week_identifier], [score] DESC);
GO
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'UX_leaderboards_run')
CREATE UNIQUE INDEX [UX_leaderboards_run] ON [dbo].[leaderboards] ([run_id]) WHERE [run_id] IS NOT NULL;
GO

IF OBJECT_ID('dbo.leaderboard_payout_logs') IS NULL
CREATE TABLE [dbo].[leaderboard_payout_logs] (
    [id] BIGINT IDENTITY(1,1) NOT NULL PRIMARY KEY,
    [week_identifier] NVARCHAR(32) NOT NULL,
    [game_id] NVARCHAR(64) NOT NULL,
    [user_id] NVARCHAR(64) NOT NULL,
    [rank_position] INT NOT NULL,
    [score] INT NOT NULL,
    [coins_awarded] INT NOT NULL,
    [processed_by] NVARCHAR(64) NOT NULL DEFAULT 'SYSTEM_CRON',
    [created_at] DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
    CONSTRAINT [FK_payout_logs_profiles] FOREIGN KEY ([user_id]) REFERENCES [dbo].[user_profiles]([id]) ON DELETE CASCADE,
    -- [ADDED] a week can only ever be paid once per game and rank (double-click / cron retry safe)
    CONSTRAINT [UQ_payout_week_game_rank] UNIQUE ([week_identifier], [game_id], [rank_position]),
    CONSTRAINT [UQ_payout_week_game_user] UNIQUE ([week_identifier], [game_id], [user_id])
);
GO

-- 4. REWARDS STOREFRONT, 4-SLOT LOADOUT INVENTORY & VOUCHER SERIAL POOLS
IF OBJECT_ID('dbo.shop_items') IS NULL
CREATE TABLE [dbo].[shop_items] (
    [id] NVARCHAR(64) NOT NULL PRIMARY KEY,
    [game_id] NVARCHAR(64) NULL,
    [name] NVARCHAR(150) NOT NULL,
    [slug] NVARCHAR(150) NOT NULL UNIQUE,
    [category] NVARCHAR(50) NOT NULL, -- 'GAME_LOADOUT' | 'PROFILE_COSMETIC' | 'SPONSORED_PERK' | 'DIGITAL_DOWNLOAD'
    [slot_type] NVARCHAR(32) NULL,    -- 'VISUAL_SKIN' | 'ACTION_JUICE' | 'GAME_GEAR' | 'AUDIO_THEME'
    [price_coins] INT NOT NULL CHECK ([price_coins] >= 0),
    [stock_remaining] INT NOT NULL DEFAULT -1, -- -1 = Infinite digital stock
    [metadata_json] NVARCHAR(MAX) NOT NULL,
    [is_active] BIT NOT NULL DEFAULT 1,
    [created_at] DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
    CONSTRAINT [FK_shop_items_games] FOREIGN KEY ([game_id]) REFERENCES [dbo].[games]([id]) ON DELETE SET NULL,
    CONSTRAINT [CK_shop_category] CHECK ([category] IN ('GAME_LOADOUT','PROFILE_COSMETIC','SPONSORED_PERK','DIGITAL_DOWNLOAD')),
    CONSTRAINT [CK_shop_slot] CHECK ([slot_type] IS NULL OR [slot_type] IN ('VISUAL_SKIN','ACTION_JUICE','GAME_GEAR','AUDIO_THEME'))
);
GO

IF OBJECT_ID('dbo.reward_serials_pool') IS NULL
CREATE TABLE [dbo].[reward_serials_pool] (
    [id] BIGINT IDENTITY(1,1) NOT NULL PRIMARY KEY,
    [item_id] NVARCHAR(64) NOT NULL,
    [serial_code] NVARCHAR(120) NOT NULL,
    [is_redeemed] BIT NOT NULL DEFAULT 0,
    [redeemed_by_user_id] NVARCHAR(64) NULL,
    [redeemed_at] DATETIME2 NULL,
    CONSTRAINT [FK_serials_shop_items] FOREIGN KEY ([item_id]) REFERENCES [dbo].[shop_items]([id]) ON DELETE CASCADE,
    CONSTRAINT [UQ_serial_per_item] UNIQUE ([item_id], [serial_code]) -- [ADDED] CSV re-uploads cannot duplicate codes
);
GO
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_serials_available')
CREATE INDEX [IX_serials_available] ON [dbo].[reward_serials_pool] ([item_id], [is_redeemed]);
GO

IF OBJECT_ID('dbo.player_inventory') IS NULL
CREATE TABLE [dbo].[player_inventory] (
    [id] BIGINT IDENTITY(1,1) NOT NULL PRIMARY KEY,
    [player_id] NVARCHAR(64) NOT NULL,
    [item_id] NVARCHAR(64) NOT NULL,
    [slot_type] NVARCHAR(32) NULL,
    [is_equipped] BIT NOT NULL DEFAULT 0,
    [acquired_at] DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
    CONSTRAINT [FK_inv_user_profiles] FOREIGN KEY ([player_id]) REFERENCES [dbo].[user_profiles]([id]) ON DELETE CASCADE,
    CONSTRAINT [FK_inv_shop_items] FOREIGN KEY ([item_id]) REFERENCES [dbo].[shop_items]([id]) ON DELETE CASCADE,
    CONSTRAINT [UQ_player_item_inventory] UNIQUE ([player_id], [item_id])
);
GO
-- [ADDED] at most one equipped item per slot per player, enforced by the database
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'UX_inventory_one_equipped_per_slot')
CREATE UNIQUE INDEX [UX_inventory_one_equipped_per_slot] ON [dbo].[player_inventory] ([player_id], [slot_type]) WHERE [is_equipped] = 1;
GO

-- 5. UNIFIED MULTI-VERTICAL CMS & EDITORIAL ENGINE
IF OBJECT_ID('dbo.posts') IS NULL
CREATE TABLE [dbo].[posts] (
    [id] NVARCHAR(64) NOT NULL PRIMARY KEY DEFAULT NEWID(),
    [vertical] NVARCHAR(32) NOT NULL, -- 'reviews' | 'fashion' | 'recipes' | 'news' | 'blogs'
    [slug] NVARCHAR(200) NOT NULL UNIQUE,
    [title] NVARCHAR(255) NOT NULL,
    [excerpt] NVARCHAR(500) NULL, -- [ADDED] meta description / card summary
    [bluf_summary_json] NVARCHAR(MAX) NULL,
    [body_markdown] NVARCHAR(MAX) NOT NULL,
    [vertical_meta_json] NVARCHAR(MAX) NULL,
    [cover_image_url] NVARCHAR(MAX) NULL,
    [author_id] NVARCHAR(64) NOT NULL,
    [status] NVARCHAR(20) NOT NULL DEFAULT 'DRAFT', -- 'DRAFT' | 'SCHEDULED' | 'PUBLISHED'
    [scheduled_for] DATETIME2 NULL,
    [published_at] DATETIME2 NULL,
    [created_at] DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
    [updated_at] DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
    CONSTRAINT [FK_posts_author] FOREIGN KEY ([author_id]) REFERENCES [dbo].[user_profiles]([id]),
    CONSTRAINT [CK_posts_vertical] CHECK ([vertical] IN ('reviews','fashion','recipes','news','blogs')),
    CONSTRAINT [CK_posts_status] CHECK ([status] IN ('DRAFT','SCHEDULED','PUBLISHED'))
);
GO
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_posts_vertical_status')
CREATE INDEX [IX_posts_vertical_status] ON [dbo].[posts] ([vertical], [status], [published_at] DESC);
GO

IF OBJECT_ID('dbo.content_tags') IS NULL
CREATE TABLE [dbo].[content_tags] (
    [id] BIGINT IDENTITY(1,1) NOT NULL PRIMARY KEY,
    [tag_slug] NVARCHAR(100) NOT NULL UNIQUE,
    [display_name] NVARCHAR(100) NOT NULL,
    [category_scope] NVARCHAR(50) NOT NULL DEFAULT 'all'
);
GO

IF OBJECT_ID('dbo.post_tag_relations') IS NULL
CREATE TABLE [dbo].[post_tag_relations] (
    [id] BIGINT IDENTITY(1,1) NOT NULL PRIMARY KEY,
    [post_id] NVARCHAR(64) NOT NULL,
    [tag_id] BIGINT NOT NULL,
    CONSTRAINT [FK_tag_rel_posts] FOREIGN KEY ([post_id]) REFERENCES [dbo].[posts]([id]) ON DELETE CASCADE,
    CONSTRAINT [FK_tag_rel_tags] FOREIGN KEY ([tag_id]) REFERENCES [dbo].[content_tags]([id]) ON DELETE CASCADE,
    CONSTRAINT [UQ_post_tag] UNIQUE ([post_id], [tag_id])
);
GO

-- [ADDED] one sentiment vote per user per post, so the +10 XP can't be farmed
IF OBJECT_ID('dbo.poll_votes') IS NULL
CREATE TABLE [dbo].[poll_votes] (
    [id] BIGINT IDENTITY(1,1) NOT NULL PRIMARY KEY,
    [post_id] NVARCHAR(64) NOT NULL,
    [user_id] NVARCHAR(64) NOT NULL,
    [choice] NVARCHAR(10) NOT NULL, -- 'AGREE' | 'DISAGREE'
    [created_at] DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
    CONSTRAINT [FK_votes_posts] FOREIGN KEY ([post_id]) REFERENCES [dbo].[posts]([id]) ON DELETE CASCADE,
    CONSTRAINT [FK_votes_profiles] FOREIGN KEY ([user_id]) REFERENCES [dbo].[user_profiles]([id]),
    CONSTRAINT [UQ_vote_once] UNIQUE ([post_id], [user_id]),
    CONSTRAINT [CK_vote_choice] CHECK ([choice] IN ('AGREE','DISAGREE'))
);
GO

-- [ADDED] blog reader reaction pills (one of each reaction per browser)
IF OBJECT_ID('dbo.post_reactions') IS NULL
CREATE TABLE [dbo].[post_reactions] (
    [id] BIGINT IDENTITY(1,1) NOT NULL PRIMARY KEY,
    [post_id] NVARCHAR(64) NOT NULL,
    [voter_key] NVARCHAR(64) NOT NULL,
    [reaction] NVARCHAR(20) NOT NULL,
    [created_at] DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
    CONSTRAINT [FK_reactions_posts] FOREIGN KEY ([post_id]) REFERENCES [dbo].[posts]([id]) ON DELETE CASCADE,
    CONSTRAINT [UQ_reaction_once] UNIQUE ([post_id], [voter_key], [reaction])
);
GO

-- 6. LEAD MAGNET SUBSCRIBERS & PLATFORM SETTINGS
IF OBJECT_ID('dbo.lead_subscribers') IS NULL
CREATE TABLE [dbo].[lead_subscribers] (
    [id] BIGINT IDENTITY(1,1) NOT NULL PRIMARY KEY,
    [email] NVARCHAR(255) NOT NULL UNIQUE,
    [source_vertical] NVARCHAR(50) NOT NULL,
    [lead_magnet_slug] NVARCHAR(100) NOT NULL,
    [nurture_step] INT NOT NULL DEFAULT 0,          -- [ADDED] 3-part nurture sequence progress
    [next_nurture_at] DATETIME2 NULL,              -- [ADDED]
    [unsubscribe_token] NVARCHAR(64) NOT NULL DEFAULT REPLACE(CONVERT(NVARCHAR(64), NEWID()), '-', ''), -- [ADDED]
    [unsubscribed_at] DATETIME2 NULL,              -- [ADDED]
    [subscribed_at] DATETIME2 NOT NULL DEFAULT GETUTCDATE()
);
GO

-- [ADDED] brand inquiry form on /contact and /press
IF OBJECT_ID('dbo.contact_inquiries') IS NULL
CREATE TABLE [dbo].[contact_inquiries] (
    [id] BIGINT IDENTITY(1,1) NOT NULL PRIMARY KEY,
    [name] NVARCHAR(120) NOT NULL,
    [email] NVARCHAR(255) NOT NULL,
    [company] NVARCHAR(150) NULL,
    [topic] NVARCHAR(40) NOT NULL,
    [message] NVARCHAR(4000) NOT NULL,
    [created_at] DATETIME2 NOT NULL DEFAULT GETUTCDATE()
);
GO

-- [ADDED] fixed-window rate limits that work across serverless instances
IF OBJECT_ID('dbo.rate_limits') IS NULL
CREATE TABLE [dbo].[rate_limits] (
    [bucket] NVARCHAR(200) NOT NULL PRIMARY KEY,
    [window_start] DATETIME2 NOT NULL,
    [hits] INT NOT NULL
);
GO

IF OBJECT_ID('dbo.platform_settings') IS NULL
CREATE TABLE [dbo].[platform_settings] (
    [setting_key] NVARCHAR(100) NOT NULL PRIMARY KEY,
    [setting_value] NVARCHAR(MAX) NOT NULL,
    [updated_at] DATETIME2 NOT NULL DEFAULT GETUTCDATE()
);
GO

-- [ADDED] admin action audit trail (payout triggers, settings, adjustments)
IF OBJECT_ID('dbo.admin_audit_log') IS NULL
CREATE TABLE [dbo].[admin_audit_log] (
    [id] BIGINT IDENTITY(1,1) NOT NULL PRIMARY KEY,
    [actor_id] NVARCHAR(64) NOT NULL,
    [action] NVARCHAR(64) NOT NULL,
    [detail_json] NVARCHAR(MAX) NULL,
    [created_at] DATETIME2 NOT NULL DEFAULT GETUTCDATE()
);
GO
