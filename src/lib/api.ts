import { supabase, getSupabase } from "./supabase";
import type {
  Profile, Resources, Building, BuildingQueueItem, OfflineProgress,
  Worker, Hero, Pioneer, Expedition, FactionReputation, InventoryItem,
  TelegramUser, Rarity, ProfessionConfig, PioneerTrait, PioneerEquipment,
} from "@/types";
import { BUILDINGS, FACTIONS, WORKER_NAMES, PROFESSIONS } from "./gameData";

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;

async function callColonyBuild(action: string, telegramId: number, data?: Record<string, unknown>) {
  const response = await fetch(`${SUPABASE_URL}/functions/v1/colony-build`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
      "x-telegram-id": String(telegramId),
    },
    body: JSON.stringify({ action, telegramId, ...data }),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || "Request failed");
  }

  return response.json();
}

async function callPioneerMgmt(action: string, telegramId: number, data?: Record<string, unknown>) {
  const response = await fetch(`${SUPABASE_URL}/functions/v1/pioneer-mgmt`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
      "x-telegram-id": String(telegramId),
    },
    body: JSON.stringify({ action, telegramId, ...data }),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || "Request failed");
  }

  return response.json();
}

// ─── Profile (new table name) ───────────────────────────────────────────────

export async function getOrCreateProfile(tgUser: TelegramUser): Promise<Profile | null> {
  const sb = getSupabase(tgUser.id);

  const { data: existing, error: fetchErr } = await sb
    .from("profiles")
    .select("*")
    .eq("telegram_id", tgUser.id)
    .maybeSingle();

  if (fetchErr) { console.error(fetchErr); return null; }

  if (existing) {
    await sb.from("profiles")
      .update({
        last_login_at: new Date().toISOString(),
        first_name: tgUser.first_name,
        username: tgUser.username ?? null,
      })
      .eq("telegram_id", tgUser.id);
    return existing as Profile;
  }

  const { data: newProfile, error: insertErr } = await sb
    .from("profiles")
    .insert({
      telegram_id: tgUser.id,
      first_name: tgUser.first_name,
      last_name: tgUser.last_name ?? null,
      username: tgUser.username ?? null,
      avatar_url: tgUser.photo_url ?? null,
      colony_name: `${tgUser.first_name}'s Colony`,
    })
    .select()
    .single();

  if (insertErr) { console.error(insertErr); return null; }
  return newProfile as Profile;
}

// ─── Init default data ──────────────────────────────────────────────────────

export async function initProfileData(telegramId: number) {
  const sb = getSupabase(telegramId);

  // Create default resources
  const { data: res } = await sb.from("resources").select("telegram_id").eq("telegram_id", telegramId).maybeSingle();
  if (!res) {
    await sb.from("resources").insert({ telegram_id: telegramId });
  }

  // Create default game_progress
  const { data: gp } = await sb.from("game_progress").select("telegram_id").eq("telegram_id", telegramId).maybeSingle();
  if (!gp) {
    await sb.from("game_progress").insert({ telegram_id: telegramId });
  }

  // Create default buildings
  const { data: bldgs } = await sb.from("buildings").select("building_key").eq("telegram_id", telegramId);
  const existingKeys = new Set((bldgs ?? []).map((b: { building_key: string }) => b.building_key));
  const newBldgs = BUILDINGS.filter(b => !existingKeys.has(b.key)).map(b => ({ telegram_id: telegramId, building_key: b.key }));
  if (newBldgs.length > 0) await sb.from("buildings").insert(newBldgs);

  // Create default factions
  const { data: facs } = await sb.from("factions").select("faction_key").eq("telegram_id", telegramId);
  const existingFacs = new Set((facs ?? []).map((f: { faction_key: string }) => f.faction_key));
  const newFacs = FACTIONS.filter(f => !existingFacs.has(f.key)).map(f => ({ telegram_id: telegramId, faction_key: f.key }));
  if (newFacs.length > 0) await sb.from("factions").insert(newFacs);

  // Create starter workers if none exist
  const { data: workers } = await sb.from("workers").select("id").eq("telegram_id", telegramId);
  if (!workers || workers.length === 0) {
    await sb.from("workers").insert([
      { telegram_id: telegramId, worker_type: "miner", name: "Gravel", assigned_to: "mine_shaft", status: "working" },
      { telegram_id: telegramId, worker_type: "miner", name: "Stoneback", assigned_to: "mine_shaft", status: "working" },
      { telegram_id: telegramId, worker_type: "scout", name: "Shadow-Sprint", status: "idle" },
    ]);
  }

  // Create starter hero if none exist
  const { data: heroes } = await sb.from("heroes").select("id").eq("telegram_id", telegramId);
  if (!heroes || heroes.length === 0) {
    await sb.from("heroes").insert({
      telegram_id: telegramId,
      hero_key: "brock_tan",
      rarity: "common",
      is_active: true,
    });
  }
}

// ─── Load helpers ──────────────────────────────────────────────────────────

export async function loadResources(telegramId: number): Promise<Resources | null> {
  const { data } = await getSupabase(telegramId).from("resources").select("*").eq("telegram_id", telegramId).maybeSingle();
  return data as Resources | null;
}

export async function loadBuildings(telegramId: number): Promise<Building[]> {
  const { data } = await getSupabase(telegramId).from("buildings").select("*").eq("telegram_id", telegramId);
  return (data ?? []) as Building[];
}

export async function loadWorkers(telegramId: number): Promise<Worker[]> {
  const { data } = await getSupabase(telegramId).from("workers").select("*").eq("telegram_id", telegramId);
  return (data ?? []) as Worker[];
}

export async function loadHeroes(telegramId: number): Promise<Hero[]> {
  const { data } = await getSupabase(telegramId).from("heroes").select("*").eq("telegram_id", telegramId);
  if (!data) return [];
  return (data as Hero[]).map(h => enrichHero(h));
}

export async function loadExpeditions(telegramId: number): Promise<Expedition[]> {
  const { data } = await getSupabase(telegramId).from("expeditions").select("*").eq("telegram_id", telegramId).order("created_at", { ascending: false });
  return (data ?? []) as Expedition[];
}

export async function loadFactions(telegramId: number): Promise<FactionReputation[]> {
  const { data } = await getSupabase(telegramId).from("factions").select("*").eq("telegram_id", telegramId);
  return (data ?? []) as FactionReputation[];
}

export async function loadInventory(telegramId: number): Promise<InventoryItem[]> {
  const { data } = await getSupabase(telegramId).from("inventory").select("*").eq("telegram_id", telegramId);
  return (data ?? []) as InventoryItem[];
}

// ─── Passive income ─────────────────────────────────────────────────────────

export async function applyPassiveIncome(resources: Resources): Promise<Resources | null> {
  const now = new Date();
  const lastTick = new Date(resources.last_passive_tick);
  const hoursElapsed = Math.min((now.getTime() - lastTick.getTime()) / (1000 * 60 * 60), 8);
  if (hoursElapsed < 1 / 60) return resources;

  const earned = Math.floor(resources.carbonance_per_hour * hoursElapsed);
  const earnedEnergy = Math.floor(resources.energy_per_hour * hoursElapsed);

  const { data } = await getSupabase(resources.telegram_id)
    .from("resources")
    .update({
      carbonance: resources.carbonance + earned,
      energy: Math.min(resources.energy + earnedEnergy, 9999),
      last_passive_tick: now.toISOString(),
      updated_at: now.toISOString(),
    })
    .eq("telegram_id", resources.telegram_id)
    .select()
    .single();

  return data as Resources | null;
}

// ─── Building upgrade ───────────────────────────────────────────────────────

export async function upgradeBuilding(building: Building, resources: Resources): Promise<{ success: boolean; error?: string }> {
  const staticB = BUILDINGS.find(b => b.key === building.building_key);
  if (!staticB) return { success: false, error: "Unknown building" };

  const costIdx = Math.min(building.level - 1, staticB.upgradeCosts.length - 1);
  const cost = staticB.upgradeCosts[costIdx];

  if (resources.carbonance < cost.carbonance) return { success: false, error: "Insufficient Carbonance" };
  if (resources.chitin < cost.chitin) return { success: false, error: "Insufficient Chitin" };

  const sb = getSupabase(resources.telegram_id);

  await sb.from("resources").update({
    carbonance: resources.carbonance - cost.carbonance,
    chitin: resources.chitin - cost.chitin,
    updated_at: new Date().toISOString(),
  }).eq("telegram_id", resources.telegram_id);

  await sb.from("buildings").update({
    level: building.level + 1,
  }).eq("id", building.id);

  return { success: true };
}

// ─── Worker recruit ─────────────────────────────────────────────────────────

export async function recruitWorker(telegramId: number, resources: Resources, workerType: Worker["worker_type"]): Promise<{ success: boolean; error?: string }> {
  const cost = 800;
  if (resources.carbonance < cost) return { success: false, error: "Need 800 Carbonance" };

  const names = WORKER_NAMES[workerType];
  const name = names[Math.floor(Math.random() * names.length)];

  const sb = getSupabase(telegramId);

  await sb.from("resources").update({
    carbonance: resources.carbonance - cost,
    updated_at: new Date().toISOString(),
  }).eq("telegram_id", telegramId);

  await sb.from("workers").insert({ telegram_id: telegramId, worker_type: workerType, name });
  return { success: true };
}

// ─── Expedition ───────────────────────────────────────────────────────────

export async function startExpedition(
  telegramId: number,
  regionId: number,
  regionName: string,
  formation: string,
  durationHours: number,
  heroIds: string[],
  resources: Resources,
): Promise<{ success: boolean; error?: string; expedition?: Expedition }> {
  const cost = 200;
  if (resources.energy < cost) return { success: false, error: "Need 200 Energy" };

  const now = new Date();
  const returnAt = new Date(now.getTime() + durationHours * 60 * 60 * 1000);

  const sb = getSupabase(telegramId);

  const { data: exp, error } = await sb.from("expeditions").insert({
    telegram_id: telegramId,
    region_id: regionId,
    region_name: regionName,
    formation,
    status: "active",
    started_at: now.toISOString(),
    estimated_return_at: returnAt.toISOString(),
    narrative_log: [{ timestamp: now.toISOString(), text: `Your party departed for ${regionName}.`, type: "event" }],
  }).select().single();

  if (error || !exp) return { success: false, error: "Failed to start expedition" };

  if (heroIds.length > 0) {
    await sb.from("expedition_heroes").insert(heroIds.map(hid => ({ expedition_id: exp.id, hero_id: hid })));
    await sb.from("heroes").update({ is_active: true }).in("id", heroIds);
  }

  await sb.from("resources").update({
    energy: resources.energy - cost,
    updated_at: new Date().toISOString(),
  }).eq("telegram_id", telegramId);

  return { success: true, expedition: exp as Expedition };
}

export async function collectExpedition(expedition: Expedition, resources: Resources): Promise<{ success: boolean }> {
  const rewardCarb = expedition.reward_carbonance ?? 0;
  const rewardCrystals = expedition.reward_crystals ?? 0;
  const sb = getSupabase(resources.telegram_id);

  await sb.from("resources").update({
    carbonance: resources.carbonance + rewardCarb,
    crystals: resources.crystals + rewardCrystals,
    updated_at: new Date().toISOString(),
  }).eq("telegram_id", resources.telegram_id);

  await sb.from("expeditions").update({ status: "completed" }).eq("id", expedition.id);
  return { success: true };
}

// ─── Gacha ──────────────────────────────────────────────────────────────────

export async function pullGacha(telegramId: number, resources: Resources, count: 1 | 10): Promise<{ success: boolean; heroes?: Hero[]; error?: string }> {
  const cost = count === 1 ? 160 : 1440;
  if (resources.crystals < cost) return { success: false, error: `Need ${cost} Crystals` };

  const rarity = rollRarity(count === 10);
  const pool = STATIC_HEROES.filter(h => {
    if (rarity === "legendary") return h.rarityWeight.legendary >= 30;
    if (rarity === "epic") return h.rarityWeight.epic >= 40;
    if (rarity === "rare") return h.rarityWeight.rare >= 30;
    return true;
  });
  const heroCount = count === 1 ? 1 : 10;
  const pulled: Hero[] = [];
  const sb = getSupabase(telegramId);

  for (let i = 0; i < heroCount; i++) {
    const staticH = pool[Math.floor(Math.random() * pool.length)];
    const thisRarity: Rarity = i === 9 ? (rarity === "common" ? "rare" : rarity) : rollRarity(false);

    const { data: h } = await sb.from("heroes").insert({
      telegram_id: telegramId,
      hero_key: staticH.key,
      rarity: thisRarity,
    }).select().single();

    if (h) pulled.push(enrichHero(h as Hero));
  }

  await sb.from("resources").update({
    crystals: resources.crystals - cost,
    updated_at: new Date().toISOString(),
  }).eq("telegram_id", telegramId);

  return { success: true, heroes: pulled };
}

function rollRarity(guaranteedRare: boolean): Rarity {
  const roll = Math.random() * 100;
  if (roll < 2) return "legendary";
  if (roll < 15) return "epic";
  if (roll < 40 || guaranteedRare) return "rare";
  return "common";
}

export function enrichHero(hero: Hero): Hero {
  const staticH = STATIC_HEROES.find(h => h.key === hero.hero_key);
  if (!staticH) return hero;
  const mult = 1 + (hero.level - 1) * 0.1;
  return {
    ...hero,
    name: staticH.name,
    profession: staticH.profession,
    element: staticH.element,
    color: staticH.color,
    bg: staticH.bg,
    power: Math.floor((staticH.baseAtk + staticH.baseDef + staticH.baseSpd * 10) * mult),
    hp: Math.floor(staticH.baseHp * mult),
    atk: Math.floor(staticH.baseAtk * mult),
    def: Math.floor(staticH.baseDef * mult),
    spd: Math.floor(staticH.baseSpd * mult),
    bio: staticH.bio,
    skill: staticH.skill,
  };
}

// ─── Faction reputation ─────────────────────────────────────────────────────

export async function updateFactionReputation(telegramId: number, factionKey: string, points: number): Promise<void> {
  const sb = getSupabase(telegramId);
  const { data } = await sb.from("factions").select("*").eq("telegram_id", telegramId).eq("faction_key", factionKey).maybeSingle();
  if (!data) return;

  const newPoints = Math.max(-10000, Math.min(10000, data.reputation_points + points));
  const tier = calcFactionTier(newPoints);

  await sb.from("factions").update({
    reputation_points: newPoints,
    tier,
    last_interaction_at: new Date().toISOString(),
  }).eq("id", data.id);
}

function calcFactionTier(points: number): string {
  if (points < -3000) return "hostile";
  if (points < -500) return "wary";
  if (points < 2000) return "neutral";
  if (points < 6000) return "trusted";
  return "bound";
}

// ─── Colony Building System ────────────────────────────────────────────────

export interface BuildingWithMeta extends Building {
  canUpgrade: boolean;
  upgradeCost?: { carbonance: number; chitin: number; time_hours: number };
  productionRate: number;
  maxLevel: number;
  queueItem?: BuildingQueueItem;
}

export async function startBuildingUpgrade(
  telegramId: number,
  buildingKey: string,
): Promise<{ success: boolean; queueEntry?: BuildingQueueItem; error?: string; finishAt?: string }> {
  try {
    const result = await callColonyBuild("start_upgrade", telegramId, { buildingKey });
    return result;
  } catch (err) {
    return { success: false, error: (err as Error).message };
  }
}

export async function collectBuildingProduction(
  telegramId: number,
  buildingKey: string,
): Promise<{ success: boolean; resourceType?: string; amount?: number; error?: string }> {
  try {
    const result = await callColonyBuild("collect_production", telegramId, { buildingKey });
    return result;
  } catch (err) {
    return { success: false, error: (err as Error).message };
  }
}

export async function getBuildingQueue(telegramId: number): Promise<{
  success: boolean;
  queue?: BuildingQueueItem[];
  completedCount?: number;
  error?: string;
}> {
  try {
    const result = await callColonyBuild("get_queue", telegramId);
    return result;
  } catch (err) {
    return { success: false, error: (err as Error).message };
  }
}

export async function getAllBuildings(telegramId: number): Promise<{
  success: boolean;
  buildings?: BuildingWithMeta[];
  queue?: BuildingQueueItem[];
  error?: string;
}> {
  try {
    const result = await callColonyBuild("get_all_buildings", telegramId);
    return result;
  } catch (err) {
    return { success: false, error: (err as Error).message };
  }
}

export async function getOfflineEarnings(telegramId: number): Promise<{
  success: boolean;
  hoursOffline?: number;
  carbonanceEarned?: number;
  energyEarned?: number;
  error?: string;
}> {
  try {
    const result = await callColonyBuild("get_offline_earnings", telegramId);
    return result;
  } catch (err) {
    return { success: false, error: (err as Error).message };
  }
}

export async function unlockBuilding(
  telegramId: number,
  buildingKey: string,
): Promise<{ success: boolean; building?: Building; error?: string }> {
  try {
    const result = await callColonyBuild("unlock_building", telegramId, { buildingKey });
    return result;
  } catch (err) {
    return { success: false, error: (err as Error).message };
  }
}

export async function loadBuildingQueue(telegramId: number): Promise<BuildingQueueItem[]> {
  const { data } = await getSupabase(telegramId)
    .from("building_queue")
    .select("*")
    .eq("telegram_id", telegramId)
    .eq("status", "pending")
    .order("finish_at", { ascending: true });
  return (data ?? []) as BuildingQueueItem[];
}

export async function loadOfflineProgress(telegramId: number): Promise<OfflineProgress | null> {
  const { data } = await getSupabase(telegramId)
    .from("offline_progress")
    .select("*")
    .eq("telegram_id", telegramId)
    .eq("claimed", false)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  return data as OfflineProgress | null;
}

export async function claimOfflineProgress(telegramId: number, progressId: string): Promise<void> {
  await getSupabase(telegramId)
    .from("offline_progress")
    .update({ claimed: true })
    .eq("id", progressId);
}

// ─── Pioneer System ───────────────────────────────────────────────────────────

export async function recruitPioneer(telegramId: number): Promise<{
  success: boolean;
  pioneer?: Pioneer;
  error?: string;
}> {
  try {
    const result = await callPioneerMgmt("recruit", telegramId);
    return result;
  } catch (err) {
    return { success: false, error: (err as Error).message };
  }
}

export async function pioneerGachaPull(
  telegramId: number,
  count: 1 | 10
): Promise<{ success: boolean; pioneers?: Pioneer[]; error?: string }> {
  try {
    const result = await callPioneerMgmt("gacha_pull", telegramId, { count });
    return result;
  } catch (err) {
    return { success: false, error: (err as Error).message };
  }
}

export async function gainPioneerXp(
  telegramId: number,
  pioneerId: string,
  amount: number,
  source: string
): Promise<{
  success: boolean;
  xpResult?: { new_xp: number; level_up: boolean; new_level: number; xp_remaining: number };
  error?: string;
}> {
  try {
    const result = await callPioneerMgmt("gain_xp", telegramId, {
      pioneerId,
      amount,
      source,
    });
    return result;
  } catch (err) {
    return { success: false, error: (err as Error).message };
  }
}

export async function getAllPioneers(telegramId: number): Promise<Pioneer[]> {
  try {
    const result = await callPioneerMgmt("get_all", telegramId);
    return result.pioneers || [];
  } catch {
    return [];
  }
}

export async function getPioneerDetails(
  telegramId: number,
  pioneerId: string
): Promise<Pioneer | null> {
  try {
    const result = await callPioneerMgmt("get_details", telegramId, { pioneerId });
    return result.pioneer || null;
  } catch {
    return null;
  }
}

export async function setPioneerActive(
  telegramId: number,
  pioneerId: string
): Promise<{ success: boolean; pioneer?: Hero; error?: string }> {
  try {
    const result = await callPioneerMgmt("set_active", telegramId, { pioneerId });
    return result;
  } catch (err) {
    return { success: false, error: (err as Error).message };
  }
}

export async function getAllTraits(telegramId: number): Promise<PioneerTrait[]> {
  try {
    const result = await callPioneerMgmt("get_traits", telegramId);
    return result.traits || [];
  } catch {
    return [];
  }
}

export async function getProfessions(): Promise<Record<string, ProfessionConfig>> {
  try {
    const result = await callPioneerMgmt("get_professions", 0);
    return result.professions || {};
  } catch {
    return PROFESSIONS;
  }
}

export async function equipPioneerItem(
  telegramId: number,
  pioneerId: string,
  itemId: string,
  slot: string
): Promise<{ success: boolean; error?: string }> {
  try {
    const result = await callPioneerMgmt("equip_item", telegramId, {
      pioneerId,
      itemId,
      slot,
    });
    return result;
  } catch (err) {
    return { success: false, error: (err as Error).message };
  }
}

export async function loadPioneers(telegramId: number): Promise<Pioneer[]> {
  return getAllPioneers(telegramId);
}

export function enrichPioneer(pioneer: Hero): Pioneer {
  const config = PROFESSIONS[pioneer.profession] || PROFESSIONS.miner;
  const power = Math.floor(
    pioneer.atk + pioneer.def + pioneer.spd * 10 + pioneer.hp * 0.1
  );

  return {
    ...pioneer,
    name: pioneer.title?.replace(" Pioneer", "") || "Unknown",
    power,
    profession_config: config,
  };
}
