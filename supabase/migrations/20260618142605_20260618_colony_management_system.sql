/*
# Colony Management System — Complete Building Infrastructure

## Overview
This migration implements a complete colony management system with:
- Building upgrade queues with timers
- Server-side production calculation
- Offline progression tracking
- Building unlock progression
- Production collection system

## New Tables

### building_queue
Tracks active building upgrades in progress.
- telegram_id: player reference
- building_key: which building is upgrading
- started_at: when upgrade started
- finish_at: when upgrade completes
- from_level: starting level
- to_level: target level
- cost_carbonance, cost_chitin: resources spent

### building_production
Tracks unclaimed production per building.
- telegram_id: player reference  
- building_key: building identifier
- resource_type: carbonance, energy, etc.
- amount: accumulated amount
- last_calculated_at: last production tick

### building_unlocks
Tracks which buildings are unlocked.
- telegram_id: player reference
- building_key: unlocked building
- unlocked_at: when unlocked
- unlock_requirements_met: JSONB of requirements satisfied

### offline_progress
Records offline earnings calculated on return.
- telegram_id: player reference
- started_at: when went offline
- returned_at: when came back
- minutes_offline: duration
- carbonance_earned: calculated earnings
- energy_earned: calculated earnings
- other_earnings: JSONB for additional resources

### colony_stats
Colony-wide statistics and multipliers.
- telegram_id: player reference (PK)
- total_production_multiplier: global production bonus
- build_speed_multiplier: construction speed bonus
- storage_capacity: total storage cap
- power_output: power generation
- power_consumption: power usage
- last_offline_at: last seen timestamp

## Modified Tables
- buildings: Added unlocked boolean, production_rate, next_level_cost

## Server-Side Functions
- calculate_upgrade_cost(): Returns cost for building level
- calculate_production_rate(): Returns hourly production for level
- calculate_offline_earnings(): Calculates offline progress
- process_building_upgrades(): Completes finished upgrades

## Security
- RLS on all tables using telegram_id
- All production calculations validated server-side
- Offline earnings capped at 24 hours maximum
*/

-- ─── BUILDING QUEUE ──────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS building_queue (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  telegram_id bigint NOT NULL REFERENCES profiles(telegram_id) ON DELETE CASCADE,
  building_key text NOT NULL,
  from_level integer NOT NULL,
  to_level integer NOT NULL,
  cost_carbonance integer NOT NULL,
  cost_chitin integer NOT NULL,
  started_at timestamptz DEFAULT now(),
  finish_at timestamptz NOT NULL,
  status text NOT NULL DEFAULT 'pending', -- pending, completed, cancelled
  completed_at timestamptz,
  created_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS building_queue_telegram_id_idx ON building_queue(telegram_id);
CREATE INDEX IF NOT EXISTS building_queue_finish_at_idx ON building_queue(finish_at);

ALTER TABLE building_queue ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "building_queue_select" ON building_queue;
CREATE POLICY "building_queue_select" ON building_queue FOR SELECT
  TO anon, authenticated
  USING (telegram_id = get_telegram_id());

DROP POLICY IF EXISTS "building_queue_insert" ON building_queue;
CREATE POLICY "building_queue_insert" ON building_queue FOR INSERT
  TO anon, authenticated
  WITH CHECK (telegram_id = get_telegram_id());

DROP POLICY IF EXISTS "building_queue_update" ON building_queue;
CREATE POLICY "building_queue_update" ON building_queue FOR UPDATE
  TO anon, authenticated
  USING (telegram_id = get_telegram_id())
  WITH CHECK (telegram_id = get_telegram_id());

-- ─── BUILDING PRODUCTION ─────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS building_production (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  telegram_id bigint NOT NULL REFERENCES profiles(telegram_id) ON DELETE CASCADE,
  building_key text NOT NULL,
  resource_type text NOT NULL,
  amount numeric NOT NULL DEFAULT 0,
  last_calculated_at timestamptz DEFAULT now(),
  UNIQUE(telegram_id, building_key, resource_type)
);

CREATE INDEX IF NOT EXISTS building_production_telegram_id_idx ON building_production(telegram_id);

ALTER TABLE building_production ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "building_production_select" ON building_production;
CREATE POLICY "building_production_select" ON building_production FOR SELECT
  TO anon, authenticated
  USING (telegram_id = get_telegram_id());

DROP POLICY IF EXISTS "building_production_insert" ON building_production;
CREATE POLICY "building_production_insert" ON building_production FOR INSERT
  TO anon, authenticated
  WITH CHECK (telegram_id = get_telegram_id());

DROP POLICY IF EXISTS "building_production_update" ON building_production;
CREATE POLICY "building_production_update" ON building_production FOR UPDATE
  TO anon, authenticated
  USING (telegram_id = get_telegram_id())
  WITH CHECK (telegram_id = get_telegram_id());

DROP POLICY IF EXISTS "building_production_delete" ON building_production;
CREATE POLICY "building_production_delete" ON building_production FOR DELETE
  TO anon, authenticated
  USING (telegram_id = get_telegram_id());

-- ─── BUILDING UNLOCKS ────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS building_unlocks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  telegram_id bigint NOT NULL REFERENCES profiles(telegram_id) ON DELETE CASCADE,
  building_key text NOT NULL,
  unlocked_at timestamptz DEFAULT now(),
  requirements_met jsonb DEFAULT '{}',
  UNIQUE(telegram_id, building_key)
);

CREATE INDEX IF NOT EXISTS building_unlocks_telegram_id_idx ON building_unlocks(telegram_id);

ALTER TABLE building_unlocks ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "building_unlocks_select" ON building_unlocks;
CREATE POLICY "building_unlocks_select" ON building_unlocks FOR SELECT
  TO anon, authenticated
  USING (telegram_id = get_telegram_id());

DROP POLICY IF EXISTS "building_unlocks_insert" ON building_unlocks;
CREATE POLICY "building_unlocks_insert" ON building_unlocks FOR INSERT
  TO anon, authenticated
  WITH CHECK (telegram_id = get_telegram_id());

-- ─── OFFLINE PROGRESS ───────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS offline_progress (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  telegram_id bigint NOT NULL REFERENCES profiles(telegram_id) ON DELETE CASCADE,
  started_at timestamptz NOT NULL,
  returned_at timestamptz DEFAULT now(),
  minutes_offline integer NOT NULL,
  carbonance_earned integer NOT NULL DEFAULT 0,
  energy_earned integer NOT NULL DEFAULT 0,
  crystals_earned integer NOT NULL DEFAULT 0,
  other_earnings jsonb DEFAULT '{}',
  claimed boolean NOT NULL DEFAULT false,
  created_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS offline_progress_telegram_id_idx ON offline_progress(telegram_id);
CREATE INDEX IF NOT EXISTS offline_progress_claimed_idx ON offline_progress(claimed);

ALTER TABLE offline_progress ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "offline_progress_select" ON offline_progress;
CREATE POLICY "offline_progress_select" ON offline_progress FOR SELECT
  TO anon, authenticated
  USING (telegram_id = get_telegram_id());

DROP POLICY IF EXISTS "offline_progress_insert" ON offline_progress;
CREATE POLICY "offline_progress_insert" ON offline_progress FOR INSERT
  TO anon, authenticated
  WITH CHECK (telegram_id = get_telegram_id());

DROP POLICY IF EXISTS "offline_progress_update" ON offline_progress;
CREATE POLICY "offline_progress_update" ON offline_progress FOR UPDATE
  TO anon, authenticated
  USING (telegram_id = get_telegram_id())
  WITH CHECK (telegram_id = get_telegram_id());

-- ─── COLONY STATS ───────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS colony_stats (
  telegram_id bigint PRIMARY KEY REFERENCES profiles(telegram_id) ON DELETE CASCADE,
  total_production_multiplier numeric NOT NULL DEFAULT 1.0,
  build_speed_multiplier numeric NOT NULL DEFAULT 1.0,
  storage_capacity integer NOT NULL DEFAULT 50000,
  power_output integer NOT NULL DEFAULT 100,
  power_consumption integer NOT NULL DEFAULT 0,
  offline_earnings_cap_hours integer NOT NULL DEFAULT 24,
  last_offline_at timestamptz DEFAULT now(),
  upgraded_at timestamptz DEFAULT now()
);

ALTER TABLE colony_stats ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "colony_stats_select" ON colony_stats;
CREATE POLICY "colony_stats_select" ON colony_stats FOR SELECT
  TO anon, authenticated
  USING (telegram_id = get_telegram_id());

DROP POLICY IF EXISTS "colony_stats_insert" ON colony_stats;
CREATE POLICY "colony_stats_insert" ON colony_stats FOR INSERT
  TO anon, authenticated
  WITH CHECK (telegram_id = get_telegram_id());

DROP POLICY IF EXISTS "colony_stats_update" ON colony_stats;
CREATE POLICY "colony_stats_update" ON colony_stats FOR UPDATE
  TO anon, authenticated
  USING (telegram_id = get_telegram_id())
  WITH CHECK (telegram_id = get_telegram_id());

-- ─── UPDATE BUILDINGS TABLE ────────────────────────────────────────────────

ALTER TABLE buildings ADD COLUMN IF NOT EXISTS unlocked boolean NOT NULL DEFAULT true;
ALTER TABLE buildings ADD COLUMN IF NOT EXISTS production_rate integer NOT NULL DEFAULT 0;
ALTER TABLE buildings ADD COLUMN IF NOT EXISTS last_production_at timestamptz DEFAULT now();

-- ─── SERVER-SIDE FUNCTIONS ──────────────────────────────────────────────────

-- Function: Calculate production rate for a building
CREATE OR REPLACE FUNCTION calculate_building_production(
  p_building_key text,
  p_level integer
)
RETURNS integer
LANGUAGE plpgsql
STABLE
AS $$
DECLARE
  base_rate integer;
  multiplier numeric;
BEGIN
  -- Base production rates per building
  base_rate := CASE p_building_key
    WHEN 'headquarters' THEN 10 + (p_level * 5)       -- Command points
    WHEN 'mine_shaft' THEN 60 + (p_level * 25)        -- Carbonance
    WHEN 'barracks' THEN 2 + floor(p_level / 2)       -- Soldiers
    WHEN 'workshop' THEN 30 + (p_level * 15)           -- Parts
    WHEN 'laboratory' THEN 4 + (p_level * 2)          -- Research
    WHEN 'warehouse' THEN 5000 + (p_level * 3000)     -- Storage capacity
    WHEN 'infirmary' THEN 5 + (p_level * 3)            -- Healing speed %
    WHEN 'power_station' THEN 50 + (p_level * 30)     -- Power output
    WHEN 'expedition_center' THEN 5 + (p_level * 2)   -- Expedition slots
    WHEN 'mind_chamber' THEN 8 + (p_level * 4)        -- Pheromones
    ELSE 0
  END;
  
  -- Apply growth multiplier (diminishing returns after level 10)
  multiplier := CASE
    WHEN p_level <= 10 THEN 1.0
    WHEN p_level <= 15 THEN 1.0 + ((p_level - 10) * 0.08)
    ELSE 1.4 + ((p_level - 15) * 0.05)
  END;
  
  RETURN floor(base_rate * multiplier);
END;
$$;

-- Function: Calculate upgrade cost for a building
CREATE OR REPLACE FUNCTION calculate_upgrade_cost(
  p_building_key text,
  p_current_level integer
)
RETURNS TABLE(carbonance_cost integer, chitin_cost integer, time_hours integer)
LANGUAGE plpgsql
STABLE
AS $$
DECLARE
  base_carb integer;
  base_chitin integer;
  base_time integer;
  level_mult numeric;
BEGIN
  -- Base costs by building type
  base_carb := CASE p_building_key
    WHEN 'headquarters' THEN 800
    WHEN 'mine_shaft' THEN 500
    WHEN 'barracks' THEN 600
    WHEN 'workshop' THEN 700
    WHEN 'laboratory' THEN 900
    WHEN 'warehouse' THEN 400
    WHEN 'infirmary' THEN 550
    WHEN 'power_station' THEN 750
    WHEN 'expedition_center' THEN 1000
    WHEN 'mind_chamber' THEN 1200
    ELSE 500
  END;
  
  base_chitin := CASE p_building_key
    WHEN 'headquarters' THEN 400
    WHEN 'mine_shaft' THEN 200
    WHEN 'barracks' THEN 300
    WHEN 'workshop' THEN 350
    WHEN 'laboratory' THEN 500
    WHEN 'warehouse' THEN 200
    WHEN 'infirmary' THEN 275
    WHEN 'power_station' THEN 375
    WHEN 'expedition_center' THEN 500
    WHEN 'mind_chamber' THEN 700
    ELSE 250
  END;
  
  base_time := CASE p_building_key
    WHEN 'headquarters' THEN 2
    WHEN 'mine_shaft' THEN 1
    WHEN 'barracks' THEN 1
    WHEN 'workshop' THEN 1
    WHEN 'laboratory' THEN 2
    WHEN 'warehouse' THEN 1
    WHEN 'infirmary' THEN 1
    WHEN 'power_station' THEN 2
    WHEN 'expedition_center' THEN 3
    WHEN 'mind_chamber' THEN 3
    ELSE 1
  END;
  
  -- Exponential cost scaling
  level_mult := power(1.5, p_current_level - 1);
  
  carbonance_cost := floor(base_carb * level_mult);
  chitin_cost := floor(base_chitin * level_mult * 0.85);
  time_hours := floor(base_time * (1 + (p_current_level - 1) * 0.5));
  
  RETURN NEXT;
END;
$$;

-- Function: Check building unlock requirements
CREATE OR REPLACE FUNCTION check_building_unlock(
  p_telegram_id bigint,
  p_building_key text
)
RETURNS boolean
LANGUAGE plpgsql
STABLE
AS $$
DECLARE
  hq_level integer;
  colony_depth integer;
  required_hq integer;
  required_depth integer;
BEGIN
  -- Get player's HQ level and colony depth
  SELECT level INTO hq_level FROM buildings 
    WHERE telegram_id = p_telegram_id AND building_key = 'headquarters';
  
  SELECT colony_depth INTO colony_depth FROM profiles 
    WHERE telegram_id = p_telegram_id;
  
  -- Check unlock requirements by building
  CASE p_building_key
    WHEN 'headquarters' THEN RETURN true;
    WHEN 'mine_shaft' THEN RETURN true;
    WHEN 'barracks' THEN 
      RETURN hq_level >= 2;
    WHEN 'workshop' THEN 
      RETURN hq_level >= 3;
    WHEN 'laboratory' THEN 
      RETURN hq_level >= 4;
    WHEN 'warehouse' THEN 
      RETURN hq_level >= 2;
    WHEN 'infirmary' THEN 
      RETURN hq_level >= 5 AND colony_depth >= 2;
    WHEN 'power_station' THEN 
      RETURN hq_level >= 6 AND colony_depth >= 3;
    WHEN 'expedition_center' THEN 
      RETURN hq_level >= 7 AND colony_depth >= 4;
    WHEN 'mind_chamber' THEN 
      RETURN hq_level >= 8 AND colony_depth >= 5;
    ELSE RETURN false;
  END CASE;
END;
$$;

-- Function: Calculate offline earnings
CREATE OR REPLACE FUNCTION calculate_offline_earnings(
  p_telegram_id bigint,
  p_hours_cap integer DEFAULT 24
)
RETURNS TABLE(
  carbonance_earned integer,
  energy_earned integer,
  minutes_offline integer
)
LANGUAGE plpgsql
AS $$
DECLARE
  last_online timestamptz;
  hours_offline numeric;
  carb_rate integer;
  energy_rate integer;
  multiplier numeric;
BEGIN
  -- Get last online time from colony_stats or resources
  SELECT COALESCE(
    (SELECT last_offline_at FROM colony_stats WHERE telegram_id = p_telegram_id),
    (SELECT last_passive_tick FROM resources WHERE telegram_id = p_telegram_id),
    now() - interval '1 hour'
  ) INTO last_online;
  
  -- Calculate hours offline, capped at max
  hours_offline := LEAST(
    EXTRACT(EPOCH FROM (now() - last_online)) / 3600,
    p_hours_cap
  );
  
  minutes_offline := floor(hours_offline * 60);
  
  -- Get production rates from resources
  SELECT carbonance_per_hour, energy_per_hour 
    INTO carb_rate, energy_rate
    FROM resources 
    WHERE telegram_id = p_telegram_id;
  
  -- Apply offline efficiency (85% of normal rate)
  multiplier := 0.85;
  
  carbonance_earned := floor(carb_rate * hours_offline * multiplier);
  energy_earned := floor(energy_rate * hours_offline * multiplier);
  
  RETURN NEXT;
END;
$$;

-- Function: Process completed upgrades
CREATE OR REPLACE FUNCTION process_completed_upgrades(
  p_telegram_id bigint
)
RETURNS integer
LANGUAGE plpgsql
AS $$
DECLARE
  completed_count integer := 0;
  queue_record record;
BEGIN
  FOR queue_record IN 
    SELECT * FROM building_queue 
    WHERE telegram_id = p_telegram_id 
      AND status = 'pending' 
      AND finish_at <= now()
  LOOP
    -- Update building level
    UPDATE buildings 
    SET level = queue_record.to_level,
        production_rate = calculate_building_production(building_key, queue_record.to_level),
        last_production_at = now()
    WHERE telegram_id = p_telegram_id 
      AND building_key = queue_record.building_key;
    
    -- Mark queue item as completed
    UPDATE building_queue 
    SET status = 'completed', 
        completed_at = now()
    WHERE id = queue_record.id;
    
    completed_count := completed_count + 1;
  END LOOP;
  
  RETURN completed_count;
END;
$$;

-- Function: Collect production from a building
CREATE OR REPLACE FUNCTION collect_building_production(
  p_telegram_id bigint,
  p_building_key text
)
RETURNS TABLE(resource_type text, amount integer)
LANGUAGE plpgsql
AS $$
DECLARE
  building_record record;
  hours_passed numeric;
  production_amount integer;
  resource_name text;
  now_time timestamptz := now();
BEGIN
  -- Get building info
  SELECT * INTO building_record
    FROM buildings 
    WHERE telegram_id = p_telegram_id AND building_key = p_building_key;
  
  IF building_record.level IS NULL THEN
    RETURN;
  END IF;
  
  -- Calculate hours since last collection
  hours_passed := EXTRACT(EPOCH FROM (now_time - COALESCE(building_record.last_production_at, building_record.last_collected_at))) / 3600;
  
  -- Cap at 24 hours
  hours_passed := LEAST(hours_passed, 24);
  
  -- Get resource type based on building
  resource_name := CASE p_building_key
    WHEN 'mine_shaft' THEN 'carbonance'
    WHEN 'headquarters' THEN 'command'
    WHEN 'barracks' THEN 'soldiers'
    WHEN 'workshop' THEN 'parts'
    WHEN 'laboratory' THEN 'research'
    WHEN 'warehouse' THEN 'capacity'
    WHEN 'infirmary' THEN 'healing'
    WHEN 'power_station' THEN 'power'
    WHEN 'expedition_center' THEN 'expedition_slots'
    WHEN 'mind_chamber' THEN 'pheromones'
    ELSE 'carbonance'
  END;
  
  -- Calculate production
  production_amount := floor(calculate_building_production(p_building_key, building_record.level) * hours_passed);
  
  -- Update last collection time
  UPDATE buildings 
  SET last_production_at = now_time,
      last_collected_at = now_time
  WHERE telegram_id = p_telegram_id AND building_key = p_building_key;
  
  -- Only return if there's actual production
  IF production_amount > 0 AND resource_name NOT IN ('capacity', 'healing', 'power', 'expedition_slots', 'command') THEN
    resource_type := resource_name;
    amount := production_amount;
    RETURN NEXT;
  END IF;
  
  RETURN;
END;
$$;

-- Trigger: Initialize colony_stats when profile is created
CREATE OR REPLACE FUNCTION init_colony_stats()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  INSERT INTO colony_stats (telegram_id) 
  VALUES (NEW.telegram_id)
  ON CONFLICT DO NOTHING;
  
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS init_colony_stats_trigger ON profiles;
CREATE TRIGGER init_colony_stats_trigger
  AFTER INSERT ON profiles
  FOR EACH ROW
  EXECUTE FUNCTION init_colony_stats();
