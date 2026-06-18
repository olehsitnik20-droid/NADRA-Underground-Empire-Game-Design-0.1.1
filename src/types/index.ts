export type AppState = "loading" | "login" | "game";
export type Tab = "mine" | "map" | "heroes" | "factions" | "profile";
export type ModalT =
  | null
  | "building"
  | "hero"
  | "expedition"
  | "gacha"
  | "daily"
  | "shop"
  | "inventory"
  | "settings"
  | "worker";

export type Rarity = "legendary" | "epic" | "rare" | "common";
export type WorkerStatus = "idle" | "working" | "resting" | "on_expedition";
export type WorkerType = "miner" | "soldier" | "scholar" | "scout";
export type ExpeditionStatus = "active" | "completed" | "failed";
export type FactionTier = "hostile" | "wary" | "neutral" | "trusted" | "bound";
export type Profession = "miner" | "geologist" | "engineer" | "scout" | "archaeologist" | "scientist" | "guardian" | "logistician";
export type TraitCategory = "combat" | "exploration" | "production" | "support";
export type EquipmentSlot = "head" | "body" | "hands" | "feet" | "accessory";

export interface TelegramUser {
  id: number;
  first_name: string;
  last_name?: string;
  username?: string;
  photo_url?: string;
}

export interface Profile {
  telegram_id: number;
  username?: string;
  first_name?: string;
  last_name?: string;
  avatar_url?: string;
  colony_name: string;
  level: number;
  xp: number;
  xp_next: number;
  colony_depth: number;
  login_streak: number;
  max_streak: number;
  archetype: string;
  created_at: string;
  last_login_at: string;
}

export interface GameProgress {
  telegram_id: number;
  current_screen?: string;
  tutorial_step?: number;
  story_chapter?: number;
  total_play_time_minutes?: number;
  sessions_count?: number;
  updated_at?: string;
}

export interface Resources {
  telegram_id: number;
  carbonance: number;
  energy: number;
  crystals: number;
  amber: number;
  chitin: number;
  pheromones: number;
  carbonance_per_hour: number;
  energy_per_hour: number;
  last_passive_tick: string;
  updated_at?: string;
}

export interface Building {
  id: string;
  telegram_id: number;
  building_key: string;
  level: number;
  last_collected_at: string;
  upgrade_started_at?: string;
  upgrade_finish_at?: string;
  created_at?: string;
  unlocked?: boolean;
  production_rate?: number;
  last_production_at?: string;
}

export interface BuildingQueueItem {
  id: string;
  telegram_id: number;
  building_key: string;
  from_level: number;
  to_level: number;
  cost_carbonance: number;
  cost_chitin: number;
  started_at: string;
  finish_at: string;
  status: "pending" | "completed" | "cancelled";
  completed_at?: string;
  created_at?: string;
}

export interface BuildingProduction {
  id: string;
  telegram_id: number;
  building_key: string;
  resource_type: string;
  amount: number;
  last_calculated_at: string;
}

export interface BuildingUnlock {
  id: string;
  telegram_id: number;
  building_key: string;
  unlocked_at: string;
  requirements_met: Record<string, number>;
}

export interface OfflineProgress {
  id: string;
  telegram_id: number;
  started_at: string;
  returned_at: string;
  minutes_offline: number;
  carbonance_earned: number;
  energy_earned: number;
  crystals_earned: number;
  other_earnings: Record<string, number>;
  claimed: boolean;
  created_at?: string;
}

export interface ColonyStats {
  telegram_id: number;
  total_production_multiplier: number;
  build_speed_multiplier: number;
  storage_capacity: number;
  power_output: number;
  power_consumption: number;
  offline_earnings_cap_hours: number;
  last_offline_at: string;
  upgraded_at: string;
}

export interface Worker {
  id: string;
  telegram_id: number;
  worker_type: WorkerType;
  name: string;
  level: number;
  xp: number;
  assigned_to?: string;
  status: WorkerStatus;
  efficiency_bonus: number;
  created_at?: string;
}

export interface Hero {
  id: string;
  telegram_id: number;
  hero_key: string;
  rarity: Rarity;
  level: number;
  xp: number;
  xp_to_next?: number;
  is_active: boolean;
  bond_hero_id?: string;
  acquired_at: string;
  // Pioneer fields
  profession: Profession;
  traits?: string[];
  title?: string;
  bio?: string;
  hp: number;
  atk: number;
  def: number;
  spd: number;
  equipment_head?: string;
  equipment_body?: string;
  equipment_hands?: string;
  equipment_feet?: string;
  equipment_accessory?: string;
  skill_name?: string;
  skill_description?: string;
  profession_bonus?: Record<string, number>;
  // computed from static data
  name?: string;
  element?: string;
  color?: string;
  bg?: string;
  power?: number;
}

export interface Pioneer extends Hero {
  name: string;
  power: number;
  profession_config: ProfessionConfig;
  equipment?: PioneerEquipment[];
  trait_details?: PioneerTrait[];
  xp_history?: XpLogEntry[];
}

export interface ProfessionConfig {
  name: string;
  description: string;
  icon: string;
  color: string;
  baseHp: number;
  baseAtk: number;
  baseDef: number;
  baseSpd: number;
  bonus: Record<string, number>;
}

export interface PioneerTrait {
  trait_key: string;
  name: string;
  description: string;
  category: TraitCategory;
  rarity_modifier: number;
  stat_bonus: Record<string, number>;
}

export interface PioneerEquipment {
  id: string;
  telegram_id: number;
  pioneer_id?: string;
  equipment_key: string;
  name: string;
  slot_type: EquipmentSlot;
  rarity: Rarity;
  level: number;
  stats: Record<string, number>;
  equipped: boolean;
  acquired_at: string;
}

export interface XpLogEntry {
  id: string;
  telegram_id: number;
  pioneer_id: string;
  source: string;
  amount: number;
  level_up: boolean;
  created_at: string;
}

export interface Expedition {
  id: string;
  telegram_id: number;
  region_id: number;
  region_name: string;
  formation: string;
  status: ExpeditionStatus;
  started_at: string;
  estimated_return_at: string;
  returned_at?: string;
  reward_carbonance?: number;
  reward_crystals?: number;
  reward_hero_shard?: string;
  narrative_log: NarrativeEntry[];
  created_at?: string;
}

export interface NarrativeEntry {
  timestamp: string;
  text: string;
  type: "discovery" | "combat" | "event" | "return";
}

export interface FactionReputation {
  id: string;
  telegram_id: number;
  faction_key: string;
  reputation_points: number;
  tier: FactionTier;
  last_interaction_at: string;
}

export interface InventoryItem {
  id: string;
  telegram_id: number;
  item_key: string;
  item_type: string;
  item_name: string;
  quantity: number;
  rarity: Rarity;
  acquired_at: string;
}

export interface Achievement {
  id: string;
  telegram_id: number;
  achievement_key: string;
  progress: number;
  completed: boolean;
  completed_at?: string;
}

export interface Session {
  id: string;
  telegram_id: number;
  started_at: string;
  ended_at?: string;
  duration_seconds?: number;
  created_at?: string;
}

export interface DailyReward {
  id: string;
  telegram_id: number;
  day_number: number;
  claimed_at: string;
}

export interface GameState {
  player: Profile | null;
  resources: Resources | null;
  buildings: Building[];
  workers: Worker[];
  heroes: Pioneer[];
  expeditions: Expedition[];
  factions: FactionReputation[];
  inventory: InventoryItem[];
  loading: boolean;
  initialized: boolean;
}

// Static data types
export interface StaticHero {
  key: string;
  name: string;
  profession: string;
  element: string;
  color: string;
  bg: string;
  baseHp: number;
  baseAtk: number;
  baseDef: number;
  baseSpd: number;
  bio: string;
  skill: string;
  rarityWeight: Record<Rarity, number>;
}

export interface StaticBuilding {
  key: string;
  name: string;
  icon: string;
  description: string;
  color: string;
  glowColor: string;
  maxLevel: number;
  upgradeCosts: Array<{ carbonance: number; chitin: number; time_hours: number }>;
  productionPerLevel: Array<{ resource: string; amount: number }>;
}

export interface StaticRegion {
  id: number;
  name: string;
  layer: number;
  description: string;
  color: string;
  cx: number;
  cy: number;
  rx: number;
  ry: number;
  riskLevel: string;
  baseDurationHours: number;
  baseRewardCarb: number;
  baseRewardCrystals: number;
  minPower: number;
  locked: boolean;
  narrativeTemplates: string[];
}

export interface StaticFaction {
  key: string;
  name: string;
  subtitle: string;
  color: string;
  description: string;
  bonusTier: Record<FactionTier, string>;
}
