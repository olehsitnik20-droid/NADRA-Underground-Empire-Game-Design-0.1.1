/*
# NADRA: Underground Empire — Core Game Schema

## Overview
Full game database for a Telegram Mini App. All tables are player-scoped
via telegram_id (bigint) as the owner key since auth is handled via
Telegram WebApp SDK (no Supabase auth sessions involved).

## Tables Created

### players
Stores player profile, Telegram identity, and top-level stats.
- telegram_id: bigint unique (Telegram user ID)
- username, first_name, last_name, avatar_url
- colony_name: chosen colony name
- level, xp, xp_next
- colony_depth: how deep the mine has been dug
- login_streak, last_login_at
- archetype: builder | strategist | warrior

### player_resources
Resource wallet per player.
- carbonance (primary resource)
- energy, crystals, amber (premium), chitin, pheromones
- last_passive_tick: timestamp for offline income calculation

### mine_buildings
Colony buildings and their upgrade levels per player.
- building_key: unique identifier (headquarters, barracks, etc.)
- level
- last_collected_at: for time-based production tracking

### workers
Worker units assigned to the colony per player.
- worker_type: miner | soldier | scholar | scout
- name: generated or user-named
- level, xp
- assigned_to: which building/area they're stationed at
- status: idle | working | resting | on_expedition

### heroes
Collectable hero cards.
- hero_key: references static hero data
- rarity: common | rare | epic | legendary
- level, xp
- is_active: currently deployed
- bond_hero_id: relationship bond partner

### expeditions
Active and historical expedition records.
- region_id: references region data
- formation: vanguard | scout | ambush
- status: pending | active | completed | failed
- started_at, estimated_return_at, returned_at
- reward_carbonance, reward_crystals, reward_hero_shard
- narrative_log: JSONB array of dispatch log entries

### expedition_heroes
Junction: which heroes are on which expedition.

### faction_reputations
Player reputation with each faction.
- faction_key: grand_conclave | pale_vanguard | deep_fellowship | etc.
- reputation_points: -10000 to 10000
- tier: hostile | wary | neutral | trusted | bound

### daily_rewards
Tracks which days the player has claimed.
- day_number, claimed_at

### inventory_items
Player inventory entries.
- item_key, item_type: resource | equipment | shard | relic | cosmetic
- quantity
- acquired_at

## Security
All tables use RLS. Since auth is via Telegram (not Supabase auth.users),
policies allow anon + authenticated access but scope reads/writes by
telegram_id passed from the client (enforced at query level by the app).
For a production deployment, a custom JWT or edge function with service-role
key would provide proper row-level isolation.
*/

-- ─── PLAYERS ────────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS players (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  telegram_id bigint UNIQUE NOT NULL,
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

CREATE INDEX IF NOT EXISTS players_telegram_id_idx ON players(telegram_id);

ALTER TABLE players ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "players_select" ON players;
CREATE POLICY "players_select" ON players FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "players_insert" ON players;
CREATE POLICY "players_insert" ON players FOR INSERT TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "players_update" ON players;
CREATE POLICY "players_update" ON players FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);

-- ─── RESOURCES ──────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS player_resources (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  player_id uuid NOT NULL REFERENCES players(id) ON DELETE CASCADE,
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

CREATE INDEX IF NOT EXISTS player_resources_player_id_idx ON player_resources(player_id);

ALTER TABLE player_resources ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "resources_select" ON player_resources;
CREATE POLICY "resources_select" ON player_resources FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "resources_insert" ON player_resources;
CREATE POLICY "resources_insert" ON player_resources FOR INSERT TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "resources_update" ON player_resources;
CREATE POLICY "resources_update" ON player_resources FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);

-- ─── MINE BUILDINGS ─────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS mine_buildings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  player_id uuid NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  building_key text NOT NULL,
  level integer NOT NULL DEFAULT 1,
  last_collected_at timestamptz DEFAULT now(),
  upgrade_started_at timestamptz,
  upgrade_finish_at timestamptz,
  created_at timestamptz DEFAULT now(),
  UNIQUE(player_id, building_key)
);

CREATE INDEX IF NOT EXISTS mine_buildings_player_id_idx ON mine_buildings(player_id);

ALTER TABLE mine_buildings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "buildings_select" ON mine_buildings;
CREATE POLICY "buildings_select" ON mine_buildings FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "buildings_insert" ON mine_buildings;
CREATE POLICY "buildings_insert" ON mine_buildings FOR INSERT TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "buildings_update" ON mine_buildings;
CREATE POLICY "buildings_update" ON mine_buildings FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);

-- ─── WORKERS ────────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS workers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  player_id uuid NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  worker_type text NOT NULL DEFAULT 'miner',
  name text NOT NULL,
  level integer NOT NULL DEFAULT 1,
  xp integer NOT NULL DEFAULT 0,
  assigned_to text,
  status text NOT NULL DEFAULT 'idle',
  efficiency_bonus integer NOT NULL DEFAULT 0,
  created_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS workers_player_id_idx ON workers(player_id);

ALTER TABLE workers ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "workers_select" ON workers;
CREATE POLICY "workers_select" ON workers FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "workers_insert" ON workers;
CREATE POLICY "workers_insert" ON workers FOR INSERT TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "workers_update" ON workers;
CREATE POLICY "workers_update" ON workers FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "workers_delete" ON workers;
CREATE POLICY "workers_delete" ON workers FOR DELETE TO anon, authenticated USING (true);

-- ─── HEROES ─────────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS heroes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  player_id uuid NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  hero_key text NOT NULL,
  rarity text NOT NULL DEFAULT 'common',
  level integer NOT NULL DEFAULT 1,
  xp integer NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT false,
  bond_hero_id uuid REFERENCES heroes(id),
  acquired_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS heroes_player_id_idx ON heroes(player_id);

ALTER TABLE heroes ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "heroes_select" ON heroes;
CREATE POLICY "heroes_select" ON heroes FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "heroes_insert" ON heroes;
CREATE POLICY "heroes_insert" ON heroes FOR INSERT TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "heroes_update" ON heroes;
CREATE POLICY "heroes_update" ON heroes FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "heroes_delete" ON heroes;
CREATE POLICY "heroes_delete" ON heroes FOR DELETE TO anon, authenticated USING (true);

-- ─── EXPEDITIONS ────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS expeditions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  player_id uuid NOT NULL REFERENCES players(id) ON DELETE CASCADE,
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

CREATE INDEX IF NOT EXISTS expeditions_player_id_idx ON expeditions(player_id);
CREATE INDEX IF NOT EXISTS expeditions_status_idx ON expeditions(status);

ALTER TABLE expeditions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "expeditions_select" ON expeditions;
CREATE POLICY "expeditions_select" ON expeditions FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "expeditions_insert" ON expeditions;
CREATE POLICY "expeditions_insert" ON expeditions FOR INSERT TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "expeditions_update" ON expeditions;
CREATE POLICY "expeditions_update" ON expeditions FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);

-- ─── EXPEDITION HEROES ──────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS expedition_heroes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  expedition_id uuid NOT NULL REFERENCES expeditions(id) ON DELETE CASCADE,
  hero_id uuid NOT NULL REFERENCES heroes(id) ON DELETE CASCADE
);

ALTER TABLE expedition_heroes ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "exp_heroes_select" ON expedition_heroes;
CREATE POLICY "exp_heroes_select" ON expedition_heroes FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "exp_heroes_insert" ON expedition_heroes;
CREATE POLICY "exp_heroes_insert" ON expedition_heroes FOR INSERT TO anon, authenticated WITH CHECK (true);

-- ─── FACTION REPUTATIONS ────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS faction_reputations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  player_id uuid NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  faction_key text NOT NULL,
  reputation_points integer NOT NULL DEFAULT 0,
  tier text NOT NULL DEFAULT 'neutral',
  last_interaction_at timestamptz DEFAULT now(),
  UNIQUE(player_id, faction_key)
);

CREATE INDEX IF NOT EXISTS factions_player_id_idx ON faction_reputations(player_id);

ALTER TABLE faction_reputations ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "factions_select" ON faction_reputations;
CREATE POLICY "factions_select" ON faction_reputations FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "factions_insert" ON faction_reputations;
CREATE POLICY "factions_insert" ON faction_reputations FOR INSERT TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "factions_update" ON faction_reputations;
CREATE POLICY "factions_update" ON faction_reputations FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);

-- ─── DAILY REWARDS ──────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS daily_rewards (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  player_id uuid NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  day_number integer NOT NULL,
  claimed_at timestamptz DEFAULT now(),
  UNIQUE(player_id, day_number)
);

ALTER TABLE daily_rewards ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "daily_select" ON daily_rewards;
CREATE POLICY "daily_select" ON daily_rewards FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "daily_insert" ON daily_rewards;
CREATE POLICY "daily_insert" ON daily_rewards FOR INSERT TO anon, authenticated WITH CHECK (true);

-- ─── INVENTORY ──────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS inventory_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  player_id uuid NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  item_key text NOT NULL,
  item_type text NOT NULL DEFAULT 'resource',
  item_name text NOT NULL,
  quantity integer NOT NULL DEFAULT 1,
  rarity text DEFAULT 'common',
  acquired_at timestamptz DEFAULT now(),
  UNIQUE(player_id, item_key)
);

CREATE INDEX IF NOT EXISTS inventory_player_id_idx ON inventory_items(player_id);

ALTER TABLE inventory_items ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "inventory_select" ON inventory_items;
CREATE POLICY "inventory_select" ON inventory_items FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "inventory_insert" ON inventory_items;
CREATE POLICY "inventory_insert" ON inventory_items FOR INSERT TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "inventory_update" ON inventory_items;
CREATE POLICY "inventory_update" ON inventory_items FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "inventory_delete" ON inventory_items;
CREATE POLICY "inventory_delete" ON inventory_items FOR DELETE TO anon, authenticated USING (true);
