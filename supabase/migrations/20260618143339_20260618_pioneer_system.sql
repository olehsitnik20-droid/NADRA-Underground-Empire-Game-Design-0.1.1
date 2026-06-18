/*
# Pioneer System — Complete Hero Replacement

## Overview
Implements a full Pioneer system replacing generic heroes with detailed
characters featuring professions, traits, equipment, and progression.

## Tables Modified
- heroes: Extended with profession, traits, equipment, stats

## New Tables

### pioneer_traits
Definition of all possible traits.
- trait_key: unique identifier
- name: display name
- description: trait effect
- category: combat, exploration, production, support
- rarity_modifier: bonus to trait effectiveness

### pioneer_equipment
Equipment items for pioneers.
- id: uuid primary key
- telegram_id: player reference
- pioneer_id: which pioneer owns it
- equipment_key: equipment type
- slot_type: head, body, hands, feet, accessory
- rarity: equipment rarity
- level: equipment level
- stats: bonus stats JSONB

### pioneer_xp_log
Tracks XP gain events.
- pioneer_id: which pioneer
- source: expedition, building, combat, etc.
- amount: XP gained
- created_at: timestamp

## Server Functions
- calculate_pioneer_xp_for_level(): XP required per level
- calculate_pioneer_stats(): Stats at given level/profession
- gain_pioneer_xp(): Add XP with level-up check
- equip_item(): Equip item to slot

## Profession Definitions
- Miner: +25% carbonance production
- Geologist: +20% rare resource find rate
- Engineer: +15% building speed
- Scout: +30% expedition speed, +20% discovery rate
- Archaeologist: +40% artifact find rate, +15% XP
- Scientist: +25% research speed
- Guardian: +20% combat defense, +15% hp
- Logistician: +10% all production, +20% capacity

## Stat Growth Formulas
- HP: base_hp * (1 + level * 0.08) * profession_mult
- ATK: base_atk * (1 + level * 0.06) * profession_mult
- DEF: base_def * (1 + level * 0.05) * profession_mult
- SPD: base_spd + level * 2

## XP Formula
XP to next level = 100 * level^1.5
Total XP to level N = sum(100 * i^1.5) for i from 1 to N-1
*/

-- ─── EXTEND HEROES TABLE FOR PIONEERS ─────────────────────────────────────────

ALTER TABLE heroes ADD COLUMN IF NOT EXISTS profession text NOT NULL DEFAULT 'miner';
ALTER TABLE heroes ADD COLUMN IF NOT EXISTS traits text[] DEFAULT '{}';
ALTER TABLE heroes ADD COLUMN IF NOT EXISTS title text;
ALTER TABLE heroes ADD COLUMN IF NOT EXISTS bio text;
ALTER TABLE heroes ADD COLUMN IF NOT EXISTS hp integer NOT NULL DEFAULT 100;
ALTER TABLE heroes ADD COLUMN IF NOT EXISTS atk integer NOT NULL DEFAULT 10;
ALTER TABLE heroes ADD COLUMN IF NOT EXISTS def integer NOT NULL DEFAULT 10;
ALTER TABLE heroes ADD COLUMN IF NOT EXISTS spd integer NOT NULL DEFAULT 10;
ALTER TABLE heroes ADD COLUMN IF NOT EXISTS equipment_head uuid;
ALTER TABLE heroes ADD COLUMN IF NOT EXISTS equipment_body uuid;
ALTER TABLE heroes ADD COLUMN IF NOT EXISTS equipment_hands uuid;
ALTER TABLE heroes ADD COLUMN IF NOT EXISTS equipment_feet uuid;
ALTER TABLE heroes ADD COLUMN IF NOT EXISTS equipment_accessory uuid;
ALTER TABLE heroes ADD COLUMN IF NOT EXISTS xp_to_next integer NOT NULL DEFAULT 100;
ALTER TABLE heroes ADD COLUMN IF NOT EXISTS skill_name text;
ALTER TABLE heroes ADD COLUMN IF NOT EXISTS skill_description text;
ALTER TABLE heroes ADD COLUMN IF NOT EXISTS profession_bonus jsonb DEFAULT '{}';

-- ─── PIONEER TRAITS ─────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS pioneer_traits (
  trait_key text PRIMARY KEY,
  name text NOT NULL,
  description text NOT NULL,
  category text NOT NULL DEFAULT 'general',
  rarity_modifier integer NOT NULL DEFAULT 1,
  stat_bonus jsonb DEFAULT '{}',
  created_at timestamptz DEFAULT now()
);

ALTER TABLE pioneer_traits ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "pioneer_traits_select" ON pioneer_traits;
CREATE POLICY "pioneer_traits_select" ON pioneer_traits FOR SELECT
  TO anon, authenticated
  USING (true);

-- Insert default traits
INSERT INTO pioneer_traits (trait_key, name, description, category, rarity_modifier, stat_bonus) VALUES
  -- Combat traits
  ('iron_will', 'Iron Will', '+15% DEF when HP below 30%', 'combat', 2, '{"def_percent": 15}'),
  ('berserker', 'Berserker', '+25% ATK when HP below 50%', 'combat', 2, '{"atk_percent": 25}'),
  ('dodge_master', 'Dodge Master', '+20% chance to avoid damage', 'combat', 3, '{"dodge_chance": 20}'),
  ('counter_strike', 'Counter Strike', 'Reflect 10% damage when hit', 'combat', 2, '{"counter_damage": 10}'),
  ('last_stand', 'Last Stand', '+50% all stats for 1 turn when fatal damage', 'combat', 4, '{"last_stand": true}'),
  
  -- Exploration traits
  ('keen_eye', 'Keen Eye', '+30% discovery rate', 'exploration', 2, '{"discovery_rate": 30}'),
  ('swift_travel', 'Swift Travel', '-20% expedition duration', 'exploration', 2, '{"expedition_speed": 20}'),
  ('pathfinder', 'Pathfinder', '+40% bonus to finding shortcuts', 'exploration', 3, '{"shortcut_chance": 40}'),
  ('treasure_hunter', 'Treasure Hunter', '+25% rare item find rate', 'exploration', 2, '{"rare_find_rate": 25}'),
  ('fearless', 'Fearless', 'Immune to terror effects', 'exploration', 3, '{"immune_terror": true}'),
  
  -- Production traits
  ('hard_worker', 'Hard Worker', '+20% production rate', 'production', 1, '{"production_rate": 20}'),
  ('efficient', 'Efficient', '-15% resource cost for actions', 'production', 2, '{"cost_reduction": 15}'),
  ('resourceful', 'Resourceful', '+10% yield from gathering', 'production', 1, '{"gather_bonus": 10}'),
  ('craftsman', 'Craftsman', '+30% crafting speed', 'production', 2, '{"craft_speed": 30}'),
  ('night_owl', 'Night Owl', '+25% production during night cycle', 'production', 2, '{"night_bonus": 25}'),
  
  -- Support traits
  ('inspiring', 'Inspiring', '+15% stats to nearby allies', 'support', 3, '{"ally_bonus": 15}'),
  ('medic', 'Medic', '+40% healing effectiveness', 'support', 2, '{"healing": 40}'),
  ('tactician', 'Tactician', '+20% expedition success rate', 'support', 2, '{"success_rate": 20}'),
  ('lucky', 'Lucky', '+10% to all random positive outcomes', 'support', 1, '{"luck": 10}'),
  ('mentor', 'Mentor', '+15% XP gain for party', 'support', 2, '{"xp_bonus": 15}')
ON CONFLICT (trait_key) DO NOTHING;

-- ─── PIONEER EQUIPMENT ───────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS pioneer_equipment (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  telegram_id bigint NOT NULL REFERENCES profiles(telegram_id) ON DELETE CASCADE,
  pioneer_id uuid REFERENCES heroes(id) ON DELETE SET NULL,
  equipment_key text NOT NULL,
  name text NOT NULL,
  slot_type text NOT NULL, -- head, body, hands, feet, accessory
  rarity text NOT NULL DEFAULT 'common',
  level integer NOT NULL DEFAULT 1,
  stats jsonb NOT NULL DEFAULT '{}',
  equipped boolean NOT NULL DEFAULT false,
  acquired_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS pioneer_equipment_telegram_id_idx ON pioneer_equipment(telegram_id);
CREATE INDEX IF NOT EXISTS pioneer_equipment_pioneer_id_idx ON pioneer_equipment(pioneer_id);

ALTER TABLE pioneer_equipment ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "pioneer_equipment_select" ON pioneer_equipment;
CREATE POLICY "pioneer_equipment_select" ON pioneer_equipment FOR SELECT
  TO anon, authenticated
  USING (telegram_id = get_telegram_id());

DROP POLICY IF EXISTS "pioneer_equipment_insert" ON pioneer_equipment;
CREATE POLICY "pioneer_equipment_insert" ON pioneer_equipment FOR INSERT
  TO anon, authenticated
  WITH CHECK (telegram_id = get_telegram_id());

DROP POLICY IF EXISTS "pioneer_equipment_update" ON pioneer_equipment;
CREATE POLICY "pioneer_equipment_update" ON pioneer_equipment FOR UPDATE
  TO anon, authenticated
  USING (telegram_id = get_telegram_id())
  WITH CHECK (telegram_id = get_telegram_id());

DROP POLICY IF EXISTS "pioneer_equipment_delete" ON pioneer_equipment;
CREATE POLICY "pioneer_equipment_delete" ON pioneer_equipment FOR DELETE
  TO anon, authenticated
  USING (telegram_id = get_telegram_id());

-- ─── PIONEER XP LOG ─────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS pioneer_xp_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  telegram_id bigint NOT NULL REFERENCES profiles(telegram_id) ON DELETE CASCADE,
  pioneer_id uuid NOT NULL REFERENCES heroes(id) ON DELETE CASCADE,
  source text NOT NULL,
  amount integer NOT NULL,
  level_up boolean DEFAULT false,
  created_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS pioneer_xp_log_pioneer_id_idx ON pioneer_xp_log(pioneer_id);
CREATE INDEX IF NOT EXISTS pioneer_xp_log_created_at_idx ON pioneer_xp_log(created_at);

ALTER TABLE pioneer_xp_log ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "pioneer_xp_log_select" ON pioneer_xp_log;
CREATE POLICY "pioneer_xp_log_select" ON pioneer_xp_log FOR SELECT
  TO anon, authenticated
  USING (telegram_id = get_telegram_id());

DROP POLICY IF EXISTS "pioneer_xp_log_insert" ON pioneer_xp_log;
CREATE POLICY "pioneer_xp_log_insert" ON pioneer_xp_log FOR INSERT
  TO anon, authenticated
  WITH CHECK (telegram_id = get_telegram_id());

-- ─── SERVER FUNCTIONS ────────────────────────────────────────────────────────────

-- Calculate XP required for a level
CREATE OR REPLACE FUNCTION calculate_pioneer_xp_for_level(p_level integer)
RETURNS integer
LANGUAGE plpgsql
IMMUTABLE
AS $$
BEGIN
  RETURN floor(100 * power(p_level, 1.5));
END;
$$;

-- Calculate total XP needed to reach a level
CREATE OR REPLACE FUNCTION calculate_total_xp_to_level(p_level integer)
RETURNS integer
LANGUAGE plpgsql
IMMUTABLE
AS $$
DECLARE
  total integer := 0;
BEGIN
  FOR i IN 1..(p_level - 1) LOOP
    total := total + calculate_pioneer_xp_for_level(i);
  END LOOP;
  RETURN total;
END;
$$;

-- Get profession stats configuration
CREATE OR REPLACE FUNCTION get_profession_stats(p_profession text, p_level integer)
RETURNS TABLE(hp integer, atk integer, def integer, spd integer, profession_bonus jsonb)
LANGUAGE plpgsql
STABLE
AS $$
DECLARE
  base_hp integer;
  base_atk integer;
  base_def integer;
  base_spd integer;
  hp_mult numeric := 1;
  atk_mult numeric := 1;
  def_mult numeric := 1;
  bonus jsonb;
BEGIN
  -- Base stats by profession
  CASE p_profession
    WHEN 'miner' THEN
      base_hp := 850; base_atk := 80; base_def := 90; base_spd := 60;
      bonus := '{"production": 25, "carbonance_bonus": 25}'::jsonb;
    WHEN 'geologist' THEN
      base_hp := 750; base_atk := 90; base_def := 70; base_spd := 75;
      bonus := '{"rare_find": 40, "crystal_bonus": 20}'::jsonb;
    WHEN 'engineer' THEN
      base_hp := 800; base_atk := 100; base_def := 85; base_spd := 65;
      bonus := '{"build_speed": 15, "repair_speed": 20}'::jsonb;
    WHEN 'scout' THEN
      base_hp := 650; base_atk := 110; base_def := 60; base_spd := 95;
      bonus := '{"expedition_speed": 30, "discovery_rate": 20}'::jsonb;
    WHEN 'archaeologist' THEN
      base_hp := 700; base_atk := 85; base_def := 75; base_spd := 70;
      bonus := '{"artifact_rate": 40, "xp_bonus": 15}'::jsonb;
    WHEN 'scientist' THEN
      base_hp := 600; base_atk := 120; base_def := 55; base_spd := 80;
      bonus := '{"research_speed": 25, "lab_bonus": 30}'::jsonb;
    WHEN 'guardian' THEN
      base_hp := 1100; base_atk := 70; base_def := 130; base_spd := 50;
      bonus := '{"defense_bonus": 20, "hp_bonus": 15}'::jsonb;
    WHEN 'logistician' THEN
      base_hp := 750; base_atk := 75; base_def := 80; base_spd := 70;
      bonus := '{"production": 10, "capacity": 20}'::jsonb;
    ELSE
      base_hp := 700; base_atk := 80; base_def := 80; base_spd := 70;
      bonus := '{}'::jsonb;
  END CASE;
  
  -- Apply level scaling
  hp := floor(base_hp * (1 + (p_level - 1) * 0.08));
  atk := floor(base_atk * (1 + (p_level - 1) * 0.06));
  def := floor(base_def * (1 + (p_level - 1) * 0.05));
  spd := base_spd + (p_level - 1) * 2;
  profession_bonus := bonus;
  
  RETURN NEXT;
END;
$$;

-- Add XP to pioneer and handle level up
CREATE OR REPLACE FUNCTION gain_pioneer_xp(
  p_telegram_id bigint,
  p_pioneer_id uuid,
  p_amount integer,
  p_source text
)
RETURNS TABLE(
  new_xp integer,
  level_up boolean,
  new_level integer,
  xp_remaining integer
)
LANGUAGE plpgsql
AS $$
DECLARE
  current_xp integer;
  current_level integer;
  xp_needed integer;
  leveled_up boolean := false;
  final_level integer;
BEGIN
  -- Get current pioneer state
  SELECT xp, level INTO current_xp, current_level
    FROM heroes WHERE id = p_pioneer_id;
  
  IF current_xp IS NULL THEN
    RETURN;
  END IF;
  
  current_xp := current_xp + p_amount;
  final_level := current_level;
  
  -- Check for level up
  LOOP
    xp_needed := calculate_pioneer_xp_for_level(final_level);
    IF current_xp >= xp_needed THEN
      current_xp := current_xp - xp_needed;
      final_level := final_level + 1;
      leveled_up := true;
    ELSE
      EXIT;
    END IF;
  END LOOP;
  
  -- Update pioneer
  UPDATE heroes SET
    xp = current_xp,
    level = final_level,
    xp_to_next = calculate_pioneer_xp_for_level(final_level)
  WHERE id = p_pioneer_id;
  
  -- Update stats if level up
  IF leveled_up THEN
    UPDATE heroes h SET
      hp = ps.hp,
      atk = ps.atk,
      def = ps.def,
      spd = ps.spd,
      profession_bonus = ps.profession_bonus
    FROM get_profession_stats(h.profession, final_level) ps
    WHERE h.id = p_pioneer_id;
  END IF;
  
  -- Log XP gain
  INSERT INTO pioneer_xp_log (telegram_id, pioneer_id, source, amount, level_up)
  VALUES (p_telegram_id, p_pioneer_id, p_source, p_amount, leveled_up);
  
  new_xp := current_xp;
  level_up := leveled_up;
  new_level := final_level;
  xp_remaining := calculate_pioneer_xp_for_level(final_level) - current_xp;
  
  RETURN NEXT;
END;
$$;

-- Create a new pioneer
CREATE OR REPLACE FUNCTION create_pioneer(
  p_telegram_id bigint,
  p_hero_key text,
  p_profession text,
  p_rarity text,
  p_traits text[]
)
RETURNS TABLE(
  id uuid,
  profession text,
  level integer,
  rarity text
)
LANGUAGE plpgsql
AS $$
DECLARE
  pioneer_id uuid;
  p_stats record;
BEGIN
  -- Get base stats
  SELECT * INTO p_stats FROM get_profession_stats(p_profession, 1);
  
  -- Create pioneer
  INSERT INTO heroes (
    telegram_id,
    hero_key,
    profession,
    rarity,
    level,
    xp,
    xp_to_next,
    hp, atk, def, spd,
    traits,
    profession_bonus,
    is_active
  ) VALUES (
    p_telegram_id,
    p_hero_key,
    p_profession,
    p_rarity,
    1,
    0,
    calculate_pioneer_xp_for_level(1),
    p_stats.hp,
    p_stats.atk,
    p_stats.def,
    p_stats.spd,
    COALESCE(p_traits, '{}'),
    p_stats.profession_bonus,
    false
  ) RETURNING heroes.id INTO pioneer_id;
  
  id := pioneer_id;
  profession := p_profession;
  level := 1;
  rarity := p_rarity;
  RETURN NEXT;
END;
$$;

-- Calculate total power
CREATE OR REPLACE FUNCTION calculate_pioneer_power(
  p_hp integer,
  p_atk integer,
  p_def integer,
  p_spd integer
)
RETURNS integer
LANGUAGE plpgsql
IMMUTABLE
AS $$
BEGIN
  RETURN floor(p_atk + p_def + (p_spd * 10) + (p_hp * 0.1));
END;
$$;
