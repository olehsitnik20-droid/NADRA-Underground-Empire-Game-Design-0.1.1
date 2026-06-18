/*
# NADRA: Underground Empire — Telegram-ID Schema Migration

## Overview
Complete game database for a Telegram Mini App. All tables are scoped by
`telegram_id` (bigint) as the primary owner key. Telegram WebApp SDK handles
authentication; no Supabase Auth sessions are used.

## Changes
1. Removed old tables: `players`, `users`, and all dependent tables.
2. Created new tables with `telegram_id` as primary / foreign key.
3. Added RLS policies using `get_telegram_id()` function.
4. Client must send `x-telegram-id` header on every request.

## New Tables

### profiles
Player profile, Telegram identity, and top-level stats.
- telegram_id: bigint PRIMARY KEY
- username, first_name, last_name, avatar_url
- colony_name, level, xp, xp_next, colony_depth
- login_streak, max_streak, last_login_at
- archetype: builder | strategist | warrior

### game_progress
One-to-one game progress record per player.
- telegram_id: bigint PRIMARY KEY (references profiles)
- current_screen, tutorial_step, story_chapter
- total_play_time_minutes, sessions_count

### resources
Resource wallet per player (one-to-one).
- telegram_id: bigint PRIMARY KEY (references profiles)
- carbonance, energy, crystals, amber, chitin, pheromones
- carbonance_per_hour, energy_per_hour, last_passive_tick

### buildings
Colony buildings and their upgrade levels.
- id: uuid PRIMARY KEY
- telegram_id: bigint (references profiles)
- building_key, level, last_collected_at

### heroes
Collectable hero cards.
- id: uuid PRIMARY KEY
- telegram_id: bigint (references profiles)
- hero_key, rarity, level, xp, is_active, bond_hero_id

### inventory
Player inventory entries.
- id: uuid PRIMARY KEY
- telegram_id: bigint (references profiles)
- item_key, item_type, item_name, quantity, rarity

### expeditions
Active and historical expedition records.
- id: uuid PRIMARY KEY
- telegram_id: bigint (references profiles)
- region_id, region_name, formation, status
- started_at, estimated_return_at, returned_at
- reward_carbonance, reward_crystals, reward_hero_shard
- narrative_log: JSONB

### expedition_heroes
Junction: which heroes are on which expedition.
- id: uuid PRIMARY KEY
- expedition_id, hero_id

### factions
Player reputation with each faction.
- id: uuid PRIMARY KEY
- telegram_id: bigint (references profiles)
- faction_key, reputation_points, tier

### achievements
Player achievements and progress.
- id: uuid PRIMARY KEY
- telegram_id: bigint (references profiles)
- achievement_key, progress, completed, completed_at

### sessions
Active play sessions.
- id: uuid PRIMARY KEY
- telegram_id: bigint (references profiles)
- started_at, ended_at, duration_seconds

### daily_rewards
Tracks which days the player has claimed.
- id: uuid PRIMARY KEY
- telegram_id: bigint (references profiles)
- day_number, claimed_at

### workers
Worker units assigned to the colony.
- id: uuid PRIMARY KEY
- telegram_id: bigint (references profiles)
- worker_type, name, level, xp, assigned_to, status

## Security
- RLS enabled on every table.
- Helper function `get_telegram_id()` reads `request.header.x-telegram-id`.
- All policies enforce `telegram_id = get_telegram_id()`.
- Client must send `x-telegram-id` header on every request.
*/

-- Helper function to read the Telegram ID from the request header
CREATE OR REPLACE FUNCTION get_telegram_id()
RETURNS bigint
LANGUAGE plpgsql
STABLE
AS $$
BEGIN
  RETURN NULLIF(current_setting('request.header.x-telegram-id', true), '')::bigint;
EXCEPTION WHEN OTHERS THEN
  RETURN NULL;
END;
$$;

-- Drop old tables and any partially created new ones
DROP TABLE IF EXISTS players, users, profiles, resources, game_progress, buildings, heroes, inventory, expeditions, expedition_heroes, factions, achievements, sessions, daily_rewards, workers CASCADE;

-- ─── PROFILES ───────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS profiles (
  telegram_id bigint PRIMARY KEY,
  username text,
  first_name text,
  last_name text,
  avatar_url text,
  colony_name text NOT NULL DEFAULT 'NADRA Prime',
  level integer NOT NULL DEFAULT 1,
  xp integer NOT NULL DEFAULT 0,
  xp_next integer NOT NULL DEFAULT 1000,
  colony_depth integer NOT NULL DEFAULT 1,
  login_streak integer NOT NULL DEFAULT 0,
  max_streak integer NOT NULL DEFAULT 0,
  archetype text NOT NULL DEFAULT 'builder',
  created_at timestamptz DEFAULT now(),
  last_login_at timestamptz DEFAULT now()
);

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "profiles_select" ON profiles;
CREATE POLICY "profiles_select" ON profiles FOR SELECT
  TO anon, authenticated
  USING (telegram_id = get_telegram_id());

DROP POLICY IF EXISTS "profiles_insert" ON profiles;
CREATE POLICY "profiles_insert" ON profiles FOR INSERT
  TO anon, authenticated
  WITH CHECK (telegram_id = get_telegram_id());

DROP POLICY IF EXISTS "profiles_update" ON profiles;
CREATE POLICY "profiles_update" ON profiles FOR UPDATE
  TO anon, authenticated
  USING (telegram_id = get_telegram_id())
  WITH CHECK (telegram_id = get_telegram_id());

-- ─── GAME PROGRESS ──────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS game_progress (
  telegram_id bigint PRIMARY KEY REFERENCES profiles(telegram_id) ON DELETE CASCADE,
  current_screen text DEFAULT 'mine',
  tutorial_step integer DEFAULT 0,
  story_chapter integer DEFAULT 1,
  total_play_time_minutes integer DEFAULT 0,
  sessions_count integer DEFAULT 0,
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE game_progress ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "progress_select" ON game_progress;
CREATE POLICY "progress_select" ON game_progress FOR SELECT
  TO anon, authenticated
  USING (telegram_id = get_telegram_id());

DROP POLICY IF EXISTS "progress_insert" ON game_progress;
CREATE POLICY "progress_insert" ON game_progress FOR INSERT
  TO anon, authenticated
  WITH CHECK (telegram_id = get_telegram_id());

DROP POLICY IF EXISTS "progress_update" ON game_progress;
CREATE POLICY "progress_update" ON game_progress FOR UPDATE
  TO anon, authenticated
  USING (telegram_id = get_telegram_id())
  WITH CHECK (telegram_id = get_telegram_id());

-- ─── RESOURCES ─────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS resources (
  telegram_id bigint PRIMARY KEY REFERENCES profiles(telegram_id) ON DELETE CASCADE,
  carbonance integer NOT NULL DEFAULT 500,
  energy integer NOT NULL DEFAULT 100,
  crystals integer NOT NULL DEFAULT 50,
  amber integer NOT NULL DEFAULT 20,
  chitin integer NOT NULL DEFAULT 200,
  pheromones integer NOT NULL DEFAULT 30,
  carbonance_per_hour integer NOT NULL DEFAULT 120,
  energy_per_hour integer NOT NULL DEFAULT 30,
  last_passive_tick timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE resources ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "resources_select" ON resources;
CREATE POLICY "resources_select" ON resources FOR SELECT
  TO anon, authenticated
  USING (telegram_id = get_telegram_id());

DROP POLICY IF EXISTS "resources_insert" ON resources;
CREATE POLICY "resources_insert" ON resources FOR INSERT
  TO anon, authenticated
  WITH CHECK (telegram_id = get_telegram_id());

DROP POLICY IF EXISTS "resources_update" ON resources;
CREATE POLICY "resources_update" ON resources FOR UPDATE
  TO anon, authenticated
  USING (telegram_id = get_telegram_id())
  WITH CHECK (telegram_id = get_telegram_id());

-- ─── BUILDINGS ─────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS buildings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  telegram_id bigint NOT NULL REFERENCES profiles(telegram_id) ON DELETE CASCADE,
  building_key text NOT NULL,
  level integer NOT NULL DEFAULT 1,
  last_collected_at timestamptz DEFAULT now(),
  upgrade_started_at timestamptz,
  upgrade_finish_at timestamptz,
  created_at timestamptz DEFAULT now(),
  UNIQUE(telegram_id, building_key)
);

CREATE INDEX IF NOT EXISTS buildings_telegram_id_idx ON buildings(telegram_id);

ALTER TABLE buildings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "buildings_select" ON buildings;
CREATE POLICY "buildings_select" ON buildings FOR SELECT
  TO anon, authenticated
  USING (telegram_id = get_telegram_id());

DROP POLICY IF EXISTS "buildings_insert" ON buildings;
CREATE POLICY "buildings_insert" ON buildings FOR INSERT
  TO anon, authenticated
  WITH CHECK (telegram_id = get_telegram_id());

DROP POLICY IF EXISTS "buildings_update" ON buildings;
CREATE POLICY "buildings_update" ON buildings FOR UPDATE
  TO anon, authenticated
  USING (telegram_id = get_telegram_id())
  WITH CHECK (telegram_id = get_telegram_id());

DROP POLICY IF EXISTS "buildings_delete" ON buildings;
CREATE POLICY "buildings_delete" ON buildings FOR DELETE
  TO anon, authenticated
  USING (telegram_id = get_telegram_id());

-- ─── HEROES ────────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS heroes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  telegram_id bigint NOT NULL REFERENCES profiles(telegram_id) ON DELETE CASCADE,
  hero_key text NOT NULL,
  rarity text NOT NULL DEFAULT 'common',
  level integer NOT NULL DEFAULT 1,
  xp integer NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT false,
  bond_hero_id uuid REFERENCES heroes(id) ON DELETE SET NULL,
  acquired_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS heroes_telegram_id_idx ON heroes(telegram_id);

ALTER TABLE heroes ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "heroes_select" ON heroes;
CREATE POLICY "heroes_select" ON heroes FOR SELECT
  TO anon, authenticated
  USING (telegram_id = get_telegram_id());

DROP POLICY IF EXISTS "heroes_insert" ON heroes;
CREATE POLICY "heroes_insert" ON heroes FOR INSERT
  TO anon, authenticated
  WITH CHECK (telegram_id = get_telegram_id());

DROP POLICY IF EXISTS "heroes_update" ON heroes;
CREATE POLICY "heroes_update" ON heroes FOR UPDATE
  TO anon, authenticated
  USING (telegram_id = get_telegram_id())
  WITH CHECK (telegram_id = get_telegram_id());

DROP POLICY IF EXISTS "heroes_delete" ON heroes;
CREATE POLICY "heroes_delete" ON heroes FOR DELETE
  TO anon, authenticated
  USING (telegram_id = get_telegram_id());

-- ─── INVENTORY ─────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS inventory (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  telegram_id bigint NOT NULL REFERENCES profiles(telegram_id) ON DELETE CASCADE,
  item_key text NOT NULL,
  item_type text NOT NULL DEFAULT 'resource',
  item_name text NOT NULL,
  quantity integer NOT NULL DEFAULT 1,
  rarity text DEFAULT 'common',
  acquired_at timestamptz DEFAULT now(),
  UNIQUE(telegram_id, item_key)
);

CREATE INDEX IF NOT EXISTS inventory_telegram_id_idx ON inventory(telegram_id);

ALTER TABLE inventory ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "inventory_select" ON inventory;
CREATE POLICY "inventory_select" ON inventory FOR SELECT
  TO anon, authenticated
  USING (telegram_id = get_telegram_id());

DROP POLICY IF EXISTS "inventory_insert" ON inventory;
CREATE POLICY "inventory_insert" ON inventory FOR INSERT
  TO anon, authenticated
  WITH CHECK (telegram_id = get_telegram_id());

DROP POLICY IF EXISTS "inventory_update" ON inventory;
CREATE POLICY "inventory_update" ON inventory FOR UPDATE
  TO anon, authenticated
  USING (telegram_id = get_telegram_id())
  WITH CHECK (telegram_id = get_telegram_id());

DROP POLICY IF EXISTS "inventory_delete" ON inventory;
CREATE POLICY "inventory_delete" ON inventory FOR DELETE
  TO anon, authenticated
  USING (telegram_id = get_telegram_id());

-- ─── EXPEDITIONS ───────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS expeditions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  telegram_id bigint NOT NULL REFERENCES profiles(telegram_id) ON DELETE CASCADE,
  region_id integer NOT NULL,
  region_name text NOT NULL,
  formation text NOT NULL DEFAULT 'vanguard',
  status text NOT NULL DEFAULT 'active',
  started_at timestamptz DEFAULT now(),
  estimated_return_at timestamptz NOT NULL,
  returned_at timestamptz,
  reward_carbonance integer,
  reward_crystals integer,
  reward_hero_shard text,
  narrative_log jsonb DEFAULT '[]',
  created_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS expeditions_telegram_id_idx ON expeditions(telegram_id);
CREATE INDEX IF NOT EXISTS expeditions_status_idx ON expeditions(status);

ALTER TABLE expeditions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "expeditions_select" ON expeditions;
CREATE POLICY "expeditions_select" ON expeditions FOR SELECT
  TO anon, authenticated
  USING (telegram_id = get_telegram_id());

DROP POLICY IF EXISTS "expeditions_insert" ON expeditions;
CREATE POLICY "expeditions_insert" ON expeditions FOR INSERT
  TO anon, authenticated
  WITH CHECK (telegram_id = get_telegram_id());

DROP POLICY IF EXISTS "expeditions_update" ON expeditions;
CREATE POLICY "expeditions_update" ON expeditions FOR UPDATE
  TO anon, authenticated
  USING (telegram_id = get_telegram_id())
  WITH CHECK (telegram_id = get_telegram_id());

DROP POLICY IF EXISTS "expeditions_delete" ON expeditions;
CREATE POLICY "expeditions_delete" ON expeditions FOR DELETE
  TO anon, authenticated
  USING (telegram_id = get_telegram_id());

-- ─── EXPEDITION HEROES ─────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS expedition_heroes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  expedition_id uuid NOT NULL REFERENCES expeditions(id) ON DELETE CASCADE,
  hero_id uuid NOT NULL REFERENCES heroes(id) ON DELETE CASCADE
);

ALTER TABLE expedition_heroes ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "exp_heroes_select" ON expedition_heroes;
CREATE POLICY "exp_heroes_select" ON expedition_heroes FOR SELECT
  TO anon, authenticated
  USING (
    EXISTS (
      SELECT 1 FROM expeditions e
      WHERE e.id = expedition_heroes.expedition_id
      AND e.telegram_id = get_telegram_id()
    )
  );

DROP POLICY IF EXISTS "exp_heroes_insert" ON expedition_heroes;
CREATE POLICY "exp_heroes_insert" ON expedition_heroes FOR INSERT
  TO anon, authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM expeditions e
      WHERE e.id = expedition_heroes.expedition_id
      AND e.telegram_id = get_telegram_id()
    )
    AND EXISTS (
      SELECT 1 FROM heroes h
      WHERE h.id = expedition_heroes.hero_id
      AND h.telegram_id = get_telegram_id()
    )
  );

DROP POLICY IF EXISTS "exp_heroes_delete" ON expedition_heroes;
CREATE POLICY "exp_heroes_delete" ON expedition_heroes FOR DELETE
  TO anon, authenticated
  USING (
    EXISTS (
      SELECT 1 FROM expeditions e
      WHERE e.id = expedition_heroes.expedition_id
      AND e.telegram_id = get_telegram_id()
    )
  );

-- ─── FACTIONS ──────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS factions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  telegram_id bigint NOT NULL REFERENCES profiles(telegram_id) ON DELETE CASCADE,
  faction_key text NOT NULL,
  reputation_points integer NOT NULL DEFAULT 0,
  tier text NOT NULL DEFAULT 'neutral',
  last_interaction_at timestamptz DEFAULT now(),
  UNIQUE(telegram_id, faction_key)
);

CREATE INDEX IF NOT EXISTS factions_telegram_id_idx ON factions(telegram_id);

ALTER TABLE factions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "factions_select" ON factions;
CREATE POLICY "factions_select" ON factions FOR SELECT
  TO anon, authenticated
  USING (telegram_id = get_telegram_id());

DROP POLICY IF EXISTS "factions_insert" ON factions;
CREATE POLICY "factions_insert" ON factions FOR INSERT
  TO anon, authenticated
  WITH CHECK (telegram_id = get_telegram_id());

DROP POLICY IF EXISTS "factions_update" ON factions;
CREATE POLICY "factions_update" ON factions FOR UPDATE
  TO anon, authenticated
  USING (telegram_id = get_telegram_id())
  WITH CHECK (telegram_id = get_telegram_id());

-- ─── ACHIEVEMENTS ───────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS achievements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  telegram_id bigint NOT NULL REFERENCES profiles(telegram_id) ON DELETE CASCADE,
  achievement_key text NOT NULL,
  progress integer NOT NULL DEFAULT 0,
  completed boolean NOT NULL DEFAULT false,
  completed_at timestamptz,
  UNIQUE(telegram_id, achievement_key)
);

CREATE INDEX IF NOT EXISTS achievements_telegram_id_idx ON achievements(telegram_id);

ALTER TABLE achievements ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "achievements_select" ON achievements;
CREATE POLICY "achievements_select" ON achievements FOR SELECT
  TO anon, authenticated
  USING (telegram_id = get_telegram_id());

DROP POLICY IF EXISTS "achievements_insert" ON achievements;
CREATE POLICY "achievements_insert" ON achievements FOR INSERT
  TO anon, authenticated
  WITH CHECK (telegram_id = get_telegram_id());

DROP POLICY IF EXISTS "achievements_update" ON achievements;
CREATE POLICY "achievements_update" ON achievements FOR UPDATE
  TO anon, authenticated
  USING (telegram_id = get_telegram_id())
  WITH CHECK (telegram_id = get_telegram_id());

-- ─── SESSIONS ───────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  telegram_id bigint NOT NULL REFERENCES profiles(telegram_id) ON DELETE CASCADE,
  started_at timestamptz DEFAULT now(),
  ended_at timestamptz,
  duration_seconds integer,
  created_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS sessions_telegram_id_idx ON sessions(telegram_id);

ALTER TABLE sessions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "sessions_select" ON sessions;
CREATE POLICY "sessions_select" ON sessions FOR SELECT
  TO anon, authenticated
  USING (telegram_id = get_telegram_id());

DROP POLICY IF EXISTS "sessions_insert" ON sessions;
CREATE POLICY "sessions_insert" ON sessions FOR INSERT
  TO anon, authenticated
  WITH CHECK (telegram_id = get_telegram_id());

DROP POLICY IF EXISTS "sessions_update" ON sessions;
CREATE POLICY "sessions_update" ON sessions FOR UPDATE
  TO anon, authenticated
  USING (telegram_id = get_telegram_id())
  WITH CHECK (telegram_id = get_telegram_id());

-- ─── DAILY REWARDS ─────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS daily_rewards (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  telegram_id bigint NOT NULL REFERENCES profiles(telegram_id) ON DELETE CASCADE,
  day_number integer NOT NULL,
  claimed_at timestamptz DEFAULT now(),
  UNIQUE(telegram_id, day_number)
);

CREATE INDEX IF NOT EXISTS daily_rewards_telegram_id_idx ON daily_rewards(telegram_id);

ALTER TABLE daily_rewards ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "daily_rewards_select" ON daily_rewards;
CREATE POLICY "daily_rewards_select" ON daily_rewards FOR SELECT
  TO anon, authenticated
  USING (telegram_id = get_telegram_id());

DROP POLICY IF EXISTS "daily_rewards_insert" ON daily_rewards;
CREATE POLICY "daily_rewards_insert" ON daily_rewards FOR INSERT
  TO anon, authenticated
  WITH CHECK (telegram_id = get_telegram_id());

-- ─── WORKERS ───────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS workers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  telegram_id bigint NOT NULL REFERENCES profiles(telegram_id) ON DELETE CASCADE,
  worker_type text NOT NULL DEFAULT 'miner',
  name text NOT NULL,
  level integer NOT NULL DEFAULT 1,
  xp integer NOT NULL DEFAULT 0,
  assigned_to text,
  status text NOT NULL DEFAULT 'idle',
  efficiency_bonus integer NOT NULL DEFAULT 0,
  created_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS workers_telegram_id_idx ON workers(telegram_id);

ALTER TABLE workers ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "workers_select" ON workers;
CREATE POLICY "workers_select" ON workers FOR SELECT
  TO anon, authenticated
  USING (telegram_id = get_telegram_id());

DROP POLICY IF EXISTS "workers_insert" ON workers;
CREATE POLICY "workers_insert" ON workers FOR INSERT
  TO anon, authenticated
  WITH CHECK (telegram_id = get_telegram_id());

DROP POLICY IF EXISTS "workers_update" ON workers;
CREATE POLICY "workers_update" ON workers FOR UPDATE
  TO anon, authenticated
  USING (telegram_id = get_telegram_id())
  WITH CHECK (telegram_id = get_telegram_id());

DROP POLICY IF EXISTS "workers_delete" ON workers;
CREATE POLICY "workers_delete" ON workers FOR DELETE
  TO anon, authenticated
  USING (telegram_id = get_telegram_id());
