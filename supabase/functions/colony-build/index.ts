import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

interface BuildingCosts {
  carbonance: number;
  chitin: number;
  time_hours: number;
}

const BUILDING_CONFIG: Record<string, {
  maxLevel: number;
  baseCarbonance: number;
  baseChitin: number;
  baseTime: number;
  productionResource: string;
  baseProduction: number;
  unlockRequires: { hqLevel?: number; depth?: number };
}> = {
  headquarters: {
    maxLevel: 20,
    baseCarbonance: 800,
    baseChitin: 400,
    baseTime: 2,
    productionResource: "command",
    baseProduction: 10,
    unlockRequires: {},
  },
  mine_shaft: {
    maxLevel: 20,
    baseCarbonance: 500,
    baseChitin: 200,
    baseTime: 1,
    productionResource: "carbonance",
    baseProduction: 60,
    unlockRequires: {},
  },
  barracks: {
    maxLevel: 15,
    baseCarbonance: 600,
    baseChitin: 300,
    baseTime: 1,
    productionResource: "soldiers",
    baseProduction: 2,
    unlockRequires: { hqLevel: 2 },
  },
  workshop: {
    maxLevel: 15,
    baseCarbonance: 700,
    baseChitin: 350,
    baseTime: 1,
    productionResource: "parts",
    baseProduction: 30,
    unlockRequires: { hqLevel: 3 },
  },
  laboratory: {
    maxLevel: 15,
    baseCarbonance: 900,
    baseChitin: 500,
    baseTime: 2,
    productionResource: "research",
    baseProduction: 4,
    unlockRequires: { hqLevel: 4 },
  },
  warehouse: {
    maxLevel: 15,
    baseCarbonance: 400,
    baseChitin: 200,
    baseTime: 1,
    productionResource: "capacity",
    baseProduction: 5000,
    unlockRequires: { hqLevel: 2 },
  },
  infirmary: {
    maxLevel: 10,
    baseCarbonance: 550,
    baseChitin: 275,
    baseTime: 1,
    productionResource: "healing",
    baseProduction: 5,
    unlockRequires: { hqLevel: 5, depth: 2 },
  },
  power_station: {
    maxLevel: 10,
    baseCarbonance: 750,
    baseChitin: 375,
    baseTime: 2,
    productionResource: "power",
    baseProduction: 50,
    unlockRequires: { hqLevel: 6, depth: 3 },
  },
  expedition_center: {
    maxLevel: 10,
    baseCarbonance: 1000,
    baseChitin: 500,
    baseTime: 3,
    productionResource: "expedition_slots",
    baseProduction: 5,
    unlockRequires: { hqLevel: 7, depth: 4 },
  },
  mind_chamber: {
    maxLevel: 10,
    baseCarbonance: 1200,
    baseChitin: 700,
    baseTime: 3,
    productionResource: "pheromones",
    baseProduction: 8,
    unlockRequires: { hqLevel: 8, depth: 5 },
  },
};

function calculateUpgradeCost(buildingKey: string, currentLevel: number): BuildingCosts {
  const config = BUILDING_CONFIG[buildingKey];
  if (!config) {
    throw new Error(`Unknown building: ${buildingKey}`);
  }

  const levelMultiplier = Math.pow(1.5, currentLevel);

  return {
    carbonance: Math.floor(config.baseCarbonance * levelMultiplier),
    chitin: Math.floor(config.baseChitin * levelMultiplier * 0.85),
    time_hours: Math.floor(config.baseTime * (1 + (currentLevel - 1) * 0.5)),
  };
}

function calculateProduction(buildingKey: string, level: number): number {
  const config = BUILDING_CONFIG[buildingKey];
  if (!config) return 0;

  const baseProduction = config.baseProduction +
    (level - 1) * Math.floor(config.baseProduction * 0.4);

  let multiplier = 1;
  if (level > 10) {
    multiplier += (level - 10) * 0.08;
  }
  if (level > 15) {
    multiplier += (level - 15) * 0.05;
  }

  return Math.floor(baseProduction * multiplier);
}

function canUnlock(
  config: typeof BUILDING_CONFIG[string]["unlockRequires"],
  hqLevel: number,
  depth: number
): boolean {
  if (config.hqLevel && hqLevel < config.hqLevel) return false;
  if (config.depth && depth < config.depth) return false;
  return true;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(
        JSON.stringify({ error: "Missing authorization" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const body = await req.json();
    const { action, telegramId, buildingKey, buildingId } = body;

    if (!telegramId) {
      return new Response(
        JSON.stringify({ error: "Missing telegram_id" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    switch (action) {
      case "start_upgrade": {
        if (!buildingKey) {
          return new Response(
            JSON.stringify({ error: "Missing building_key" }),
            { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
          );
        }

        const config = BUILDING_CONFIG[buildingKey];
        if (!config) {
          return new Response(
            JSON.stringify({ error: "Unknown building type" }),
            { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
          );
        }

        // Get building
        const { data: building, error: buildingError } = await supabase
          .from("buildings")
          .select("*")
          .eq("telegram_id", telegramId)
          .eq("building_key", buildingKey)
          .maybeSingle();

        if (buildingError) throw buildingError;

        if (!building) {
          return new Response(
            JSON.stringify({ error: "Building not found" }),
            { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } }
          );
        }

        const currentLevel = building.level;

        if (currentLevel >= config.maxLevel) {
          return new Response(
            JSON.stringify({ error: "Building is at max level" }),
            { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
          );
        }

        // Check for existing upgrade in queue
        const { data: existingQueue, error: queueError } = await supabase
          .from("building_queue")
          .select("*")
          .eq("telegram_id", telegramId)
          .eq("building_key", buildingKey)
          .eq("status", "pending")
          .maybeSingle();

        if (queueError) throw queueError;

        if (existingQueue) {
          return new Response(
            JSON.stringify({ error: "Upgrade already in progress" }),
            { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
          );
        }

        // Calculate costs
        const costs = calculateUpgradeCost(buildingKey, currentLevel);

        // Get resources
        const { data: resources, error: resourcesError } = await supabase
          .from("resources")
          .select("*")
          .eq("telegram_id", telegramId)
          .single();

        if (resourcesError) throw resourcesError;

        if (resources.carbonance < costs.carbonance) {
          return new Response(
            JSON.stringify({ error: `Insufficient carbonance. Need ${costs.carbonance}` }),
            { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
          );
        }

        if (resources.chitin < costs.chitin) {
          return new Response(
            JSON.stringify({ error: `Insufficient chitin. Need ${costs.chitin}` }),
            { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
          );
        }

        // Deduct resources
        await supabase
          .from("resources")
          .update({
            carbonance: resources.carbonance - costs.carbonance,
            chitin: resources.chitin - costs.chitin,
            updated_at: new Date().toISOString(),
          })
          .eq("telegram_id", telegramId);

        // Calculate finish time
        const startTime = new Date();
        const finishTime = new Date(startTime.getTime() + costs.time_hours * 60 * 60 * 1000);

        // Add to queue
        const { data: queueEntry, error: insertError } = await supabase
          .from("building_queue")
          .insert({
            telegram_id: telegramId,
            building_key: buildingKey,
            from_level: currentLevel,
            to_level: currentLevel + 1,
            cost_carbonance: costs.carbonance,
            cost_chitin: costs.chitin,
            started_at: startTime.toISOString(),
            finish_at: finishTime.toISOString(),
            status: "pending",
          })
          .select()
          .single();

        if (insertError) throw insertError;

        return new Response(
          JSON.stringify({
            success: true,
            queueEntry,
            costs,
            finishAt: finishTime.toISOString(),
          }),
          { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      case "collect_production": {
        if (!buildingKey) {
          return new Response(
            JSON.stringify({ error: "Missing building_key" }),
            { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
          );
        }

        // Get building
        const { data: building, error: buildingError } = await supabase
          .from("buildings")
          .select("*")
          .eq("telegram_id", telegramId)
          .eq("building_key", buildingKey)
          .single();

        if (buildingError) throw buildingError;

        if (!building) {
          return new Response(
            JSON.stringify({ error: "Building not found" }),
            { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } }
          );
        }

        const config = BUILDING_CONFIG[buildingKey];
        const productionRate = calculateProduction(buildingKey, building.level);

        // Calculate hours since last collection
        const lastCollected = new Date(building.last_collected_at || building.last_production_at);
        const hoursPassed = Math.min((Date.now() - lastCollected.getTime()) / (1000 * 60 * 60), 24);

        const amount = Math.floor(productionRate * hoursPassed);

        // Only credit resources that are tracked
        const creditableResources = ["carbonance", "energy", "crystals", "amber", "chitin", "pheromones"];
        const resourceType = config?.productionResource || "carbonance";

        if (amount > 0 && creditableResources.includes(resourceType)) {
          // Get current resources
          const { data: resources } = await supabase
            .from("resources")
            .select("*")
            .eq("telegram_id", telegramId)
            .single();

          if (resources) {
            const currentAmount = resources[resourceType] || 0;
            await supabase
              .from("resources")
              .update({
                [resourceType]: currentAmount + amount,
                updated_at: new Date().toISOString(),
              })
              .eq("telegram_id", telegramId);
          }
        }

        // Update last collection time
        await supabase
          .from("buildings")
          .update({
            last_collected_at: new Date().toISOString(),
            last_production_at: new Date().toISOString(),
          })
          .eq("id", building.id);

        return new Response(
          JSON.stringify({
            success: true,
            resourceType,
            amount,
            productionRate,
          }),
          { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      case "get_queue": {
        const { data: queue, error: queueError } = await supabase
          .from("building_queue")
          .select("*")
          .eq("telegram_id", telegramId)
          .eq("status", "pending")
          .order("finish_at", { ascending: true });

        if (queueError) throw queueError;

        // Process completed upgrades
        const now = new Date();
        const completed = (queue || []).filter((q) => new Date(q.finish_at) <= now);

        for (const q of completed) {
          // Update building level
          await supabase
            .from("buildings")
            .update({
              level: q.to_level,
              production_rate: calculateProduction(q.building_key, q.to_level),
              last_production_at: now.toISOString(),
            })
            .eq("telegram_id", telegramId)
            .eq("building_key", q.building_key);

          // Update player total production if it's a production building
          if (q.building_key === "mine_shaft") {
            const { data: resources } = await supabase
              .from("resources")
              .select("carbonance_per_hour")
              .eq("telegram_id", telegramId)
              .single();

            if (resources) {
              const newRate = calculateProduction("mine_shaft", q.to_level);
              await supabase
                .from("resources")
                .update({ carbonance_per_hour: newRate })
                .eq("telegram_id", telegramId);
            }
          }

          // Mark queue as completed
          await supabase
            .from("building_queue")
            .update({ status: "completed", completed_at: now.toISOString() })
            .eq("id", q.id);
        }

        // Get updated queue
        const { data: updatedQueue } = await supabase
          .from("building_queue")
          .select("*")
          .eq("telegram_id", telegramId)
          .eq("status", "pending")
          .order("finish_at", { ascending: true });

        return new Response(
          JSON.stringify({
            success: true,
            queue: updatedQueue || [],
            completedCount: completed.length,
          }),
          { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      case "get_offline_earnings": {
        // Calculate offline earnings
        const { data: colonyStats } = await supabase
          .from("colony_stats")
          .select("*")
          .eq("telegram_id", telegramId)
          .maybeSingle();

        const lastOnline = colonyStats?.last_offline_at
          ? new Date(colonyStats.last_offline_at)
          : new Date(Date.now() - 60 * 60 * 1000);

        const hoursOffline = Math.min(
          (Date.now() - lastOnline.getTime()) / (1000 * 60 * 60),
          colonyStats?.offline_earnings_cap_hours || 24
        );

        const { data: resources } = await supabase
          .from("resources")
          .select("*")
          .eq("telegram_id", telegramId)
          .single();

        const carbRate = resources?.carbonance_per_hour || 0;
        const energyRate = resources?.energy_per_hour || 0;

        const offlineMultiplier = 0.85;
        const carbonanceEarned = Math.floor(carbRate * hoursOffline * offlineMultiplier);
        const energyEarned = Math.floor(energyRate * hoursOffline * offlineMultiplier);

        // Record offline progress
        await supabase.from("offline_progress").insert({
          telegram_id: telegramId,
          started_at: lastOnline.toISOString(),
          returned_at: new Date().toISOString(),
          minutes_offline: Math.floor(hoursOffline * 60),
          carbonance_earned: carbonanceEarned,
          energy_earned: energyEarned,
          claimed: false,
        });

        // Award resources
        if (carbonanceEarned > 0 || energyEarned > 0) {
          await supabase
            .from("resources")
            .update({
              carbonance: (resources?.carbonance || 0) + carbonanceEarned,
              energy: Math.min((resources?.energy || 0) + energyEarned, 9999),
              last_passive_tick: new Date().toISOString(),
              updated_at: new Date().toISOString(),
            })
            .eq("telegram_id", telegramId);
        }

        // Update colony stats
        await supabase
          .from("colony_stats")
          .update({ last_offline_at: new Date().toISOString() })
          .eq("telegram_id", telegramId);

        return new Response(
          JSON.stringify({
            success: true,
            hoursOffline: Math.floor(hoursOffline * 10) / 10,
            carbonanceEarned,
            energyEarned,
          }),
          { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      case "unlock_building": {
        if (!buildingKey) {
          return new Response(
            JSON.stringify({ error: "Missing building_key" }),
            { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
          );
        }

        const config = BUILDING_CONFIG[buildingKey];
        if (!config) {
          return new Response(
            JSON.stringify({ error: "Unknown building type" }),
            { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
          );
        }

        // Check if already unlocked
        const { data: existingUnlock } = await supabase
          .from("building_unlocks")
          .select("*")
          .eq("telegram_id", telegramId)
          .eq("building_key", buildingKey)
          .maybeSingle();

        if (existingUnlock) {
          return new Response(
            JSON.stringify({ error: "Building already unlocked" }),
            { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
          );
        }

        // Get HQ level
        const { data: hqBuilding } = await supabase
          .from("buildings")
          .select("level")
          .eq("telegram_id", telegramId)
          .eq("building_key", "headquarters")
          .single();

        // Get colony depth
        const { data: profile } = await supabase
          .from("profiles")
          .select("colony_depth")
          .eq("telegram_id", telegramId)
          .single();

        const hqLevel = hqBuilding?.level || 1;
        const depth = profile?.colony_depth || 1;

        if (!canUnlock(config.unlockRequires, hqLevel, depth)) {
          return new Response(
            JSON.stringify({
              error: "Requirements not met",
              requirements: config.unlockRequires,
              current: { hqLevel, depth },
            }),
            { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
          );
        }

        // Create unlock record
        await supabase.from("building_unlocks").insert({
          telegram_id: telegramId,
          building_key: buildingKey,
          requirements_met: { hqLevel, depth },
        });

        // Create building record
        const { data: newBuilding, error: buildingError } = await supabase
          .from("buildings")
          .insert({
            telegram_id: telegramId,
            building_key: buildingKey,
            level: 1,
            unlocked: true,
            production_rate: calculateProduction(buildingKey, 1),
            last_production_at: new Date().toISOString(),
          })
          .select()
          .single();

        if (buildingError) throw buildingError;

        return new Response(
          JSON.stringify({
            success: true,
            building: newBuilding,
          }),
          { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      case "get_all_buildings": {
        // Process completed upgrades first
        const { error: rpcError } = await supabase.rpc("process_completed_upgrades", {
          p_telegram_id: telegramId,
        });

        if (rpcError) console.error("RPC error:", rpcError);

        // Get all buildings
        const { data: buildings, error: buildingsError } = await supabase
          .from("buildings")
          .select("*")
          .eq("telegram_id", telegramId);

        if (buildingsError) throw buildingsError;

        // Get queue
        const { data: queue } = await supabase
          .from("building_queue")
          .select("*")
          .eq("telegram_id", telegramId)
          .eq("status", "pending");

        // Get unlocks
        const { data: unlocks } = await supabase
          .from("building_unlocks")
          .select("*")
          .eq("telegram_id", telegramId);

        // Enrich buildings with computed data
        const enrichedBuildings = (buildings || []).map((b) => {
          const config = BUILDING_CONFIG[b.building_key];
          const queueItem = (queue || []).find((q) => q.building_key === b.building_key);
          const costs = queueItem
            ? null
            : calculateUpgradeCost(b.building_key, b.level);

          return {
            ...b,
            canUpgrade: b.level < (config?.maxLevel || 20) && !queueItem,
            upgradeCost: costs,
            productionRate: calculateProduction(b.building_key, b.level),
            maxLevel: config?.maxLevel || 20,
            queueItem,
          };
        });

        return new Response(
          JSON.stringify({
            success: true,
            buildings: enrichedBuildings,
            queue: queue || [],
          }),
          { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      default:
        return new Response(
          JSON.stringify({ error: "Unknown action" }),
          { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
    }
  } catch (error) {
    console.error("Error:", error);
    return new Response(
      JSON.stringify({ error: error.message || "Internal server error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
