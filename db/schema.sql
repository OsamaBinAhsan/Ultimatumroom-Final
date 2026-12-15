-- ============================================================================
-- ULTIMATUMROOM MASTER DATABASE SCHEMA (MySQL 8.0.16+, utf8mb4)
-- Based on Master Platform Documentation v4.0 section 6.
-- Additions over the doc are marked [ADDED] with the reason next to them.
-- Run with `npm run db:setup` (one statement per `;` at a line end).
-- Idempotent: every table is created only if it does not exist yet.
-- Times are UTC: the app sets time_zone = '+00:00' on every connection.
-- Flags are TINYINT(1); the app reads them back as booleans.
-- Also runs on TiDB Cloud: no expression defaults, and every safety rule
-- that matters is also enforced in the app's queries (CHECKs are a backstop).
-- ============================================================================

-- 1. USER PROFILES & AUTHENTICATION IDENTITY
CREATE TABLE IF NOT EXISTS user_profiles (
    id VARCHAR(64) NOT NULL PRIMARY KEY,
    username VARCHAR(50) NOT NULL UNIQUE,
    email VARCHAR(255) NOT NULL UNIQUE,
    role VARCHAR(20) NOT NULL DEFAULT 'USER', -- 'USER' | 'EDITOR' | 'SUPER_ADMIN'
    xp_total INT NOT NULL DEFAULT 0,
    avatar_url TEXT NULL,
    is_guest TINYINT(1) NOT NULL DEFAULT 0, -- [ADDED] guest-token players (no sign-up wall before play)
    created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    CONSTRAINT CK_user_role CHECK (role IN ('USER','EDITOR','SUPER_ADMIN'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- [ADDED] The doc defines roles but no way to log in. Passwords are scrypt hashes.
CREATE TABLE IF NOT EXISTS user_credentials (
    user_id VARCHAR(64) NOT NULL PRIMARY KEY,
    password_hash VARCHAR(255) NOT NULL,
    session_version INT NOT NULL DEFAULT 1, -- bump to log out every session
    updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    CONSTRAINT FK_cred_profiles FOREIGN KEY (user_id) REFERENCES user_profiles(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- 2. VIRTUAL ECONOMY WALLETS & AUDIT LEDGER
CREATE TABLE IF NOT EXISTS wallets (
    id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    player_id VARCHAR(64) NOT NULL UNIQUE,
    coin_balance INT NOT NULL DEFAULT 0,
    lifetime_earned INT NOT NULL DEFAULT 0,
    last_updated DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    CONSTRAINT CK_wallet_non_negative CHECK (coin_balance >= 0),
    CONSTRAINT FK_wallets_user_profiles FOREIGN KEY (player_id) REFERENCES user_profiles(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS economy_transactions (
    id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    player_id VARCHAR(64) NOT NULL,
    transaction_type VARCHAR(32) NOT NULL, -- 'GAME_REWARD' | 'AD_BONUS' | 'TOURNAMENT_PAYOUT' | 'SHOP_PURCHASE' | 'ADMIN_ADJUST'
    amount_delta INT NOT NULL,
    balance_after INT NOT NULL,
    reference_id VARCHAR(100) NULL,
    idempotency_key VARCHAR(120) NULL, -- [ADDED] stops a retried request from paying twice
    created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    -- a UNIQUE index allows many NULLs in MySQL, so only real keys are checked
    UNIQUE KEY UX_econ_tx_idempotency (idempotency_key),
    KEY IX_econ_tx_player_time (player_id, created_at DESC),
    CONSTRAINT FK_econ_tx_profiles FOREIGN KEY (player_id) REFERENCES user_profiles(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- 3. ARCADE GAME REGISTRY & WEEKLY LEADERBOARDS
CREATE TABLE IF NOT EXISTS games (
    id VARCHAR(64) NOT NULL PRIMARY KEY,
    slug VARCHAR(100) NOT NULL UNIQUE,
    title VARCHAR(150) NOT NULL,
    tier VARCHAR(20) NOT NULL DEFAULT 'SOLO', -- 'MULTIPLAYER' | 'SOLO'
    networking_model VARCHAR(20) NOT NULL DEFAULT 'LOCAL_SOLO', -- 'SOCKET_SERVER' | 'PEER_P2P' | 'LOCAL_SOLO'
    max_players INT NOT NULL DEFAULT 1,
    is_active TINYINT(1) NOT NULL DEFAULT 1,
    is_sponsored TINYINT(1) NOT NULL DEFAULT 0,
    created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- [ADDED] Server-issued play sessions. The server picks the seed and start time; the
-- score is computed by the server (replay or authoritative room), never sent by the browser.
CREATE TABLE IF NOT EXISTS game_runs (
    id VARCHAR(64) NOT NULL PRIMARY KEY,
    game_id VARCHAR(64) NOT NULL,
    user_id VARCHAR(64) NOT NULL,
    seed INT NOT NULL,
    room_code VARCHAR(8) NULL,
    status VARCHAR(16) NOT NULL DEFAULT 'STARTED', -- 'STARTED' | 'SCORED' | 'REJECTED'
    score INT NULL,
    coins_awarded INT NULL,
    ad_bonus_claimed TINYINT(1) NOT NULL DEFAULT 0,
    loadout_json LONGTEXT NULL, -- snapshot of GAME_GEAR etc. at start, so replays use the same modifiers
    reject_reason VARCHAR(200) NULL,
    started_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    finished_at DATETIME(3) NULL,
    KEY IX_runs_user_time (user_id, started_at DESC),
    CONSTRAINT FK_runs_games FOREIGN KEY (game_id) REFERENCES games(id) ON DELETE CASCADE,
    CONSTRAINT FK_runs_profiles FOREIGN KEY (user_id) REFERENCES user_profiles(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS leaderboards (
    id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    game_id VARCHAR(64) NOT NULL,
    user_id VARCHAR(64) NOT NULL,
    score INT NOT NULL,
    metadata_json LONGTEXT NULL,
    week_identifier VARCHAR(32) NOT NULL, -- [ADDED] keeps history instead of TRUNCATE; e.g. '2026-W50'
    run_id VARCHAR(64) NULL,              -- [ADDED] one leaderboard row per server-verified run
    submitted_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    KEY IX_leaderboards_game_score (game_id, week_identifier, score DESC),
    UNIQUE KEY UX_leaderboards_run (run_id),
    CONSTRAINT FK_leaderboards_games FOREIGN KEY (game_id) REFERENCES games(id) ON DELETE CASCADE,
    CONSTRAINT FK_leaderboards_profiles FOREIGN KEY (user_id) REFERENCES user_profiles(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS leaderboard_payout_logs (
    id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    week_identifier VARCHAR(32) NOT NULL,
    game_id VARCHAR(64) NOT NULL,
    user_id VARCHAR(64) NOT NULL,
    rank_position INT NOT NULL,
    score INT NOT NULL,
    coins_awarded INT NOT NULL,
    processed_by VARCHAR(64) NOT NULL DEFAULT 'SYSTEM_CRON',
    created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    CONSTRAINT FK_payout_logs_profiles FOREIGN KEY (user_id) REFERENCES user_profiles(id) ON DELETE CASCADE,
    -- [ADDED] a week can only ever be paid once per game and rank (double-click / cron retry safe)
    CONSTRAINT UQ_payout_week_game_rank UNIQUE (week_identifier, game_id, rank_position),
    CONSTRAINT UQ_payout_week_game_user UNIQUE (week_identifier, game_id, user_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- 4. REWARDS STOREFRONT, 4-SLOT LOADOUT INVENTORY & VOUCHER SERIAL POOLS
CREATE TABLE IF NOT EXISTS shop_items (
    id VARCHAR(64) NOT NULL PRIMARY KEY,
    game_id VARCHAR(64) NULL,
    name VARCHAR(150) NOT NULL,
    slug VARCHAR(150) NOT NULL UNIQUE,
    category VARCHAR(50) NOT NULL, -- 'GAME_LOADOUT' | 'PROFILE_COSMETIC' | 'SPONSORED_PERK' | 'DIGITAL_DOWNLOAD'
    slot_type VARCHAR(32) NULL,    -- 'VISUAL_SKIN' | 'ACTION_JUICE' | 'GAME_GEAR' | 'AUDIO_THEME'
    price_coins INT NOT NULL,
    stock_remaining INT NOT NULL DEFAULT -1, -- -1 = Infinite digital stock
    metadata_json LONGTEXT NOT NULL,
    is_active TINYINT(1) NOT NULL DEFAULT 1,
    created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    CONSTRAINT CK_shop_price CHECK (price_coins >= 0),
    CONSTRAINT FK_shop_items_games FOREIGN KEY (game_id) REFERENCES games(id) ON DELETE SET NULL,
    CONSTRAINT CK_shop_category CHECK (category IN ('GAME_LOADOUT','PROFILE_COSMETIC','SPONSORED_PERK','DIGITAL_DOWNLOAD')),
    CONSTRAINT CK_shop_slot CHECK (slot_type IS NULL OR slot_type IN ('VISUAL_SKIN','ACTION_JUICE','GAME_GEAR','AUDIO_THEME'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS reward_serials_pool (
    id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    item_id VARCHAR(64) NOT NULL,
    serial_code VARCHAR(120) NOT NULL,
    is_redeemed TINYINT(1) NOT NULL DEFAULT 0,
    redeemed_by_user_id VARCHAR(64) NULL,
    redeemed_at DATETIME(3) NULL,
    KEY IX_serials_available (item_id, is_redeemed),
    CONSTRAINT FK_serials_shop_items FOREIGN KEY (item_id) REFERENCES shop_items(id) ON DELETE CASCADE,
    CONSTRAINT UQ_serial_per_item UNIQUE (item_id, serial_code) -- [ADDED] CSV re-uploads cannot duplicate codes
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS player_inventory (
    id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    player_id VARCHAR(64) NOT NULL,
    item_id VARCHAR(64) NOT NULL,
    slot_type VARCHAR(32) NULL,
    is_equipped TINYINT(1) NOT NULL DEFAULT 0,
    acquired_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    -- [ADDED] at most one equipped item per slot per player, enforced by the database:
    -- the generated column holds the slot only while equipped, else NULL (which UNIQUE ignores)
    equipped_slot VARCHAR(32) AS (IF(is_equipped = 1, slot_type, NULL)) STORED,
    UNIQUE KEY UX_inventory_one_equipped_per_slot (player_id, equipped_slot),
    CONSTRAINT FK_inv_user_profiles FOREIGN KEY (player_id) REFERENCES user_profiles(id) ON DELETE CASCADE,
    CONSTRAINT FK_inv_shop_items FOREIGN KEY (item_id) REFERENCES shop_items(id) ON DELETE CASCADE,
    CONSTRAINT UQ_player_item_inventory UNIQUE (player_id, item_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- 5. UNIFIED MULTI-VERTICAL CMS & EDITORIAL ENGINE
CREATE TABLE IF NOT EXISTS posts (
    id VARCHAR(64) NOT NULL PRIMARY KEY, -- the app sets a random UUID
    vertical VARCHAR(32) NOT NULL, -- 'reviews' | 'fashion' | 'recipes' | 'news' | 'blogs'
    slug VARCHAR(200) NOT NULL UNIQUE,
    title VARCHAR(255) NOT NULL,
    excerpt VARCHAR(500) NULL, -- [ADDED] meta description / card summary
    bluf_summary_json LONGTEXT NULL,
    body_markdown LONGTEXT NOT NULL,
    vertical_meta_json LONGTEXT NULL,
    cover_image_url TEXT NULL,
    author_id VARCHAR(64) NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'DRAFT', -- 'DRAFT' | 'SCHEDULED' | 'PUBLISHED'
    scheduled_for DATETIME(3) NULL,
    published_at DATETIME(3) NULL,
    created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    KEY IX_posts_vertical_status (vertical, status, published_at DESC),
    CONSTRAINT FK_posts_author FOREIGN KEY (author_id) REFERENCES user_profiles(id),
    CONSTRAINT CK_posts_vertical CHECK (vertical IN ('reviews','fashion','recipes','news','blogs')),
    CONSTRAINT CK_posts_status CHECK (status IN ('DRAFT','SCHEDULED','PUBLISHED'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS content_tags (
    id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    tag_slug VARCHAR(100) NOT NULL UNIQUE,
    display_name VARCHAR(100) NOT NULL,
    category_scope VARCHAR(50) NOT NULL DEFAULT 'all'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS post_tag_relations (
    id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    post_id VARCHAR(64) NOT NULL,
    tag_id BIGINT NOT NULL,
    CONSTRAINT FK_tag_rel_posts FOREIGN KEY (post_id) REFERENCES posts(id) ON DELETE CASCADE,
    CONSTRAINT FK_tag_rel_tags FOREIGN KEY (tag_id) REFERENCES content_tags(id) ON DELETE CASCADE,
    CONSTRAINT UQ_post_tag UNIQUE (post_id, tag_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- [ADDED] one sentiment vote per user per post, so the +10 XP can't be farmed
CREATE TABLE IF NOT EXISTS poll_votes (
    id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    post_id VARCHAR(64) NOT NULL,
    user_id VARCHAR(64) NOT NULL,
    choice VARCHAR(10) NOT NULL, -- 'AGREE' | 'DISAGREE'
    created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    CONSTRAINT FK_votes_posts FOREIGN KEY (post_id) REFERENCES posts(id) ON DELETE CASCADE,
    CONSTRAINT FK_votes_profiles FOREIGN KEY (user_id) REFERENCES user_profiles(id),
    CONSTRAINT UQ_vote_once UNIQUE (post_id, user_id),
    CONSTRAINT CK_vote_choice CHECK (choice IN ('AGREE','DISAGREE'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- [ADDED] blog reader reaction pills (one of each reaction per browser)
CREATE TABLE IF NOT EXISTS post_reactions (
    id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    post_id VARCHAR(64) NOT NULL,
    voter_key VARCHAR(64) NOT NULL,
    reaction VARCHAR(20) NOT NULL,
    created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    CONSTRAINT FK_reactions_posts FOREIGN KEY (post_id) REFERENCES posts(id) ON DELETE CASCADE,
    CONSTRAINT UQ_reaction_once UNIQUE (post_id, voter_key, reaction)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- 6. LEAD MAGNET SUBSCRIBERS & PLATFORM SETTINGS
CREATE TABLE IF NOT EXISTS lead_subscribers (
    id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    email VARCHAR(255) NOT NULL UNIQUE,
    source_vertical VARCHAR(50) NOT NULL,
    lead_magnet_slug VARCHAR(100) NOT NULL,
    nurture_step INT NOT NULL DEFAULT 0,          -- [ADDED] 3-part nurture sequence progress
    next_nurture_at DATETIME(3) NULL,            -- [ADDED]
    unsubscribe_token VARCHAR(64) NOT NULL, -- [ADDED] random hex set by the app
    unsubscribed_at DATETIME(3) NULL,            -- [ADDED]
    subscribed_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    UNIQUE KEY UX_lead_unsubscribe_token (unsubscribe_token)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- [ADDED] brand inquiry form on /contact and /press
CREATE TABLE IF NOT EXISTS contact_inquiries (
    id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(120) NOT NULL,
    email VARCHAR(255) NOT NULL,
    company VARCHAR(150) NULL,
    topic VARCHAR(40) NOT NULL,
    message VARCHAR(4000) NOT NULL,
    created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- [ADDED] fixed-window rate limits that work across serverless instances
CREATE TABLE IF NOT EXISTS rate_limits (
    bucket VARCHAR(200) NOT NULL PRIMARY KEY,
    window_start DATETIME(3) NOT NULL,
    hits INT NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS platform_settings (
    setting_key VARCHAR(100) NOT NULL PRIMARY KEY,
    setting_value LONGTEXT NOT NULL,
    updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- [ADDED] admin action audit trail (payout triggers, settings, adjustments)
CREATE TABLE IF NOT EXISTS admin_audit_log (
    id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    actor_id VARCHAR(64) NOT NULL,
    action VARCHAR(64) NOT NULL,
    detail_json LONGTEXT NULL,
    created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
