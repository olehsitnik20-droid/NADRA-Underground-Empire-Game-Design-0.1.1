import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

interface ProfessionConfig {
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

const PROFESSIONS: Record<string, ProfessionConfig> = {
  miner: {
    name: "Miner",
    description: "Masters of resource extraction. Excel at carbonance production and mining operations.",
    icon: "⛏",
    color: "#D4AF37",
    baseHp: 850,
    baseAtk: 80,
    baseDef: 90,
    baseSpd: 60,
    bonus: { production: 25, carbonance_bonus: 25 },
  },
  geologist: {
    name: "Geologist",
    description: "Experts in crystal formation and rare resource detection.",
    icon: "💎",
    color: "#00C2FF",
    baseHp: 750,
    baseAtk: 90,
    baseDef: 70,
    baseSpd: 75,
    bonus: { rare_find: 40, crystal_bonus: 20 },
  },
  engineer: {
    name: "Engineer",
    description: "Skilled builders who accelerate construction and repairs.",
    icon: "🔧",
    color: "#FF9800",
    baseHp: 800,
    baseAtk: 100,
    baseDef: 85,
    baseSpd: 65,
    bonus: { build_speed: 15, repair_speed: 20 },
  },
  scout: {
    name: "Scout",
    description: "Fast explorers who excel at discovery and expeditions.",
    icon: "🔍",
    color: "#00E5FF",
    baseHp: 650,
    baseAtk: 110,
    baseDef: 60,
    baseSpd: 95,
    bonus: { expedition_speed: 30, discovery_rate: 20 },
  },
  archaeologist: {
    name: "Archaeologist",
    description: "Ancient relic hunters with bonus artifact and XP gains.",
    icon: "📜",
    color: "#9C27B0",
    baseHp: 700,
    baseAtk: 85,
    baseDef: 75,
    baseSpd: 70,
    bonus: { artifact_rate: 40, xp_bonus: 15 },
  },
  scientist: {
    name: "Scientist",
    description: "Research specialists who accelerate laboratory progress.",
    icon: "🔬",
    color: "#9B59B6",
    baseHp: 600,
    baseAtk: 120,
    baseDef: 55,
    baseSpd: 80,
    bonus: { research_speed: 25, lab_bonus: 30 },
  },
  guardian: {
    name: "Guardian",
    description: "Defensive specialists with high HP and protection abilities.",
    icon: "🛡",
    color: "#4CAF50",
    baseHp: 1100,
    baseAtk: 70,
    baseDef: 130,
    baseSpd: 50,
    bonus: { defense_bonus: 20, hp_bonus: 15 },
  },
  logistician: {
    name: "Logistician",
    description: "Support class that improves all production and capacity.",
    icon: "📦",
    color: "#607D8B",
    baseHp: 750,
    baseAtk: 75,
    baseDef: 80,
    baseSpd: 70,
    bonus: { production: 10, capacity: 20 },
  },
};

const RARITY_WEIGHTS = {
  common: { hp: 1.0, atk: 1.0, def: 1.0, spd: 1.0, trait_slots: 1 },
  rare: { hp: 1.15, atk: 1.15, def: 1.15, spd: 1.1, trait_slots: 2 },
  epic: { hp: 1.35, atk: 1.35, def: 1.35, spd: 1.2, trait_slots: 3 },
  legendary: { hp: 1.6, atk: 1.6, def: 1.6, spd: 1.3, trait_slots: 4 },
};

const TRAIT_POOL = {
  combat: ["iron_will", "berserker", "dodge_master", "counter_strike", "last_stand"],
  exploration: ["keen_eye", "swift_travel", "pathfinder", "treasure_hunter", "fearless"],
  production: ["hard_worker", "efficient", "resourceful", "craftsman", "night_owl"],
  support: ["inspiring", "medic", "tactician", "lucky", "mentor"],
};

function calculateXpForLevel(level: number): number {
  return Math.floor(100 * Math.pow(level, 1.5));
}

function calculateStats(
  profession: string,
  level: number,
  rarity: string
): { hp: number; atk: number; def: number; spd: number } {
  const config = PROFESSIONS[profession] || PROFESSIONS.miner;
  const rarityMult = RARITY_WEIGHTS[rarity as keyof typeof RARITY_WEIGHTS] || RARITY_WEIGHTS.common;

  const hp = Math.floor(config.baseHp * (1 + (level - 1) * 0.08) * rarityMult.hp);
  const atk = Math.floor(config.baseAtk * (1 + (level - 1) * 0.06) * rarityMult.atk);
  const def = Math.floor(config.baseDef * (1 + (level - 1) * 0.05) * rarityMult.def);
  const spd = Math.floor((config.baseSpd + (level - 1) * 2) * rarityMult.spd);

  return { hp, atk, def, spd };
}

function calculatePower(hp: number, atk: number, def: number, spd: number): number {
  return Math.floor(atk + def + spd * 10 + hp * 0.1);
}

function generateTraits(rarity: string, profession: string): string[] {
  const traitCount = RARITY_WEIGHTS[rarity as keyof typeof RARITY_WEIGHTS]?.trait_slots ?? 1;
  const traits: string[] = [];
  const categories = Object.keys(TRAIT_POOL) as (keyof typeof TRAIT_POOL)[];

  // Prefer profession-relevant traits
  const professionCategories: Record<string, keyof typeof TRAIT_POOL> = {
    miner: "production",
    geologist: "exploration",
    engineer: "production",
    scout: "exploration",
    archaeologist: "exploration",
    scientist: "support",
    guardian: "combat",
    logistician: "support",
  };

  const primaryCategory = professionCategories[profession] || "production";

  // Add primary trait
  const primaryTraits = TRAIT_POOL[primaryCategory];
  if (primaryTraits && primaryTraits.length > 0) {
    traits.push(primaryTraits[Math.floor(Math.random() * primaryTraits.length)]);
  }

  // Add additional traits from random categories
  while (traits.length < traitCount) {
    const category = categories[Math.floor(Math.random() * categories.length)];
    const pool = TRAIT_POOL[category];
    const trait = pool[Math.floor(Math.random() * pool.length)];
    if (!traits.includes(trait)) {
      traits.push(trait);
    }
  }

  return traits;
}

function generatePioneerName(): string {
  const prefixes = ["Ax", "Br", "Ch", "Dw", "Fl", "Gr", "Hv", "Ir", "Jx", "Kr", "Lx", "My", "Nx", "Or", "Pr", "Qz", "Ry", "Sr", "Tr", "Vx"];
  const middles = ["an", "en", "in", "on", "un", "ar", "or", "ur", "el", "il", "os", "us", "is", "as"];
  const suffixes = ["k", "n", "r", "s", "t", "x", "z", "m", "d", "th"];

  const prefix = prefixes[Math.floor(Math.random() * prefixes.length)];
  const middle = middles[Math.floor(Math.random() * middles.length)];
  const suffix = suffixes[Math.floor(Math.random() * suffixes.length)];

  return prefix + middle + suffix;
}

function rollRarity(): string {
  const roll = Math.random() * 100;
  if (roll < 2) return "legendary";
  if (roll < 15) return "epic";
  if (roll < 40) return "rare";
  return "common";
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const body = await req.json();
    const { action, telegramId, pioneerId, source, amount, count } = body;

    if (!telegramId) {
      return new Response(
        JSON.stringify({ error: "Missing telegram_id" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    switch (action) {
      case "recruit": {
        const professions = Object.keys(PROFESSIONS);
        const profession = professions[Math.floor(Math.random() * professions.length)];
        const rarity = rollRarity();
        const traits = generateTraits(rarity, profession);
        const stats = calculateStats(profession, 1, rarity);
        const name = generatePioneerName();
        const power = calculatePower(stats.hp, stats.atk, stats.def, stats.spd);

        const { data: pioneer, error: insertError } = await supabase
          .from("heroes")
          .insert({
            telegram_id: telegramId,
            hero_key: `pioneer_${Date.now()}`,
            profession,
            rarity,
            level: 1,
            xp: 0,
            xp_to_next: calculateXpForLevel(1),
            hp: stats.hp,
            atk: stats.atk,
            def: stats.def,
            spd: stats.spd,
            traits,
            title: `${PROFESSIONS[profession].name} Pioneer`,
            bio: `A ${rarity} ${PROFESSIONS[profession].name.toLowerCase()} who joined the colony.`,
            profession_bonus: PROFESSIONS[profession].bonus,
            is_active: false,
          })
          .select()
          .single();

        if (insertError) throw insertError;

        return new Response(
          JSON.stringify({
            success: true,
            pioneer: {
              ...pioneer,
              name,
              power,
              profession_config: PROFESSIONS[profession],
            },
          }),
          { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      case "gacha_pull": {
        const pullCount = count || 1;
        const results: unknown[] = [];

        for (let i = 0; i < pullCount; i++) {
          const guaranteedRare = i === pullCount - 1 && pullCount === 10;
          let rarity = rollRarity();
          if (guaranteedRare && rarity === "common") {
            rarity = "rare";
          }

          const professions = Object.keys(PROFESSIONS);
          const profession = professions[Math.floor(Math.random() * professions.length)];
          const traits = generateTraits(rarity, profession);
          const stats = calculateStats(profession, 1, rarity);
          const name = generatePioneerName();
          const power = calculatePower(stats.hp, stats.atk, stats.def, stats.spd);

          const { data: pioneer } = await supabase
            .from("heroes")
            .insert({
              telegram_id: telegramId,
              hero_key: `pioneer_${Date.now()}_${i}`,
              profession,
              rarity,
              level: 1,
              xp: 0,
              xp_to_next: calculateXpForLevel(1),
              hp: stats.hp,
              atk: stats.atk,
              def: stats.def,
              spd: stats.spd,
              traits,
              title: `${PROFESSIONS[profession].name} Pioneer`,
              bio: `A ${rarity} ${PROFESSIONS[profession].name.toLowerCase()} discovered in the deep.`,
              profession_bonus: PROFESSIONS[profession].bonus,
              is_active: false,
            })
            .select()
            .single();

          if (pioneer) {
            results.push({
              ...pioneer,
              name,
              power,
              profession_config: PROFESSIONS[profession],
            });
          }
        }

        return new Response(
          JSON.stringify({
            success: true,
            pioneers: results,
          }),
          { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      case "gain_xp": {
        if (!pioneerId || !amount || !source) {
          return new Response(
            JSON.stringify({ error: "Missing pioneerId, amount, or source" }),
            { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
          );
        }

        const { data: result, error: rpcError } = await supabase.rpc("gain_pioneer_xp", {
          p_telegram_id: telegramId,
          p_pioneer_id: pioneerId,
          p_amount: amount,
          p_source: source,
        });

        if (rpcError) throw rpcError;

        const xpResult = Array.isArray(result) ? result[0] : result;

        return new Response(
          JSON.stringify({
            success: true,
            xpResult,
          }),
          { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      case "get_all": {
        const { data: pioneers, error: fetchError } = await supabase
          .from("heroes")
          .select("*")
          .eq("telegram_id", telegramId)
          .order("acquired_at", { ascending: false });

        if (fetchError) throw fetchError;

        const enrichedPioneers = (pioneers || []).map((p) => {
          const config = PROFESSIONS[p.profession] || PROFESSIONS.miner;
          const power = calculatePower(p.hp, p.atk, p.def, p.spd);
          return {
            ...p,
            name: p.title?.replace(" Pioneer", "") || generatePioneerName(),
            power,
            profession_config: config,
          };
        });

        return new Response(
          JSON.stringify({
            success: true,
            pioneers: enrichedPioneers,
          }),
          { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      case "get_details": {
        if (!pioneerId) {
          return new Response(
            JSON.stringify({ error: "Missing pioneerId" }),
            { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
          );
        }

        const { data: pioneer, error: fetchError } = await supabase
          .from("heroes")
          .select("*")
          .eq("id", pioneerId)
          .eq("telegram_id", telegramId)
          .single();

        if (fetchError) throw fetchError;
        if (!pioneer) {
          return new Response(
            JSON.stringify({ error: "Pioneer not found" }),
            { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } }
          );
        }

        // Get equipment
        const { data: equipment } = await supabase
          .from("pioneer_equipment")
          .select("*")
          .eq("pioneer_id", pioneerId);

        // Get traits info
        const { data: traitsInfo } = await supabase
          .from("pioneer_traits")
          .select("*")
          .in("trait_key", pioneer.traits || []);

        // Get XP history
        const { data: xpHistory } = await supabase
          .from("pioneer_xp_log")
          .select("*")
          .eq("pioneer_id", pioneerId)
          .order("created_at", { ascending: false })
          .limit(10);

        const config = PROFESSIONS[pioneer.profession] || PROFESSIONS.miner;
        const power = calculatePower(pioneer.hp, pioneer.atk, pioneer.def, pioneer.spd);

        return new Response(
          JSON.stringify({
            success: true,
            pioneer: {
              ...pioneer,
              name: pioneer.title?.replace(" Pioneer", "") || generatePioneerName(),
              power,
              profession_config: config,
              equipment: equipment || [],
              trait_details: traitsInfo || [],
              xp_history: xpHistory || [],
            },
          }),
          { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      case "set_active": {
        if (!pioneerId) {
          return new Response(
            JSON.stringify({ error: "Missing pioneerId" }),
            { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
          );
        }

        // Deactivate all others
        await supabase
          .from("heroes")
          .update({ is_active: false })
          .eq("telegram_id", telegramId);

        // Activate selected
        const { data: pioneer, error: updateError } = await supabase
          .from("heroes")
          .update({ is_active: true })
          .eq("id", pioneerId)
          .eq("telegram_id", telegramId)
          .select()
          .single();

        if (updateError) throw updateError;

        return new Response(
          JSON.stringify({
            success: true,
            pioneer,
          }),
          { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      case "get_traits": {
        const { data: traits, error: traitsError } = await supabase
          .from("pioneer_traits")
          .select("*")
          .order("category, name");

        if (traitsError) throw traitsError;

        return new Response(
          JSON.stringify({
            success: true,
            traits,
          }),
          { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      case "get_professions": {
        return new Response(
          JSON.stringify({
            success: true,
            professions: PROFESSIONS,
          }),
          { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      case "equip_item": {
        const { itemId, slot } = body;

        if (!itemId || !slot || !pioneerId) {
          return new Response(
            JSON.stringify({ error: "Missing itemId, slot, or pioneerId" }),
            { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
          );
        }

        // Verify item ownership
        const { data: item, error: itemError } = await supabase
          .from("pioneer_equipment")
          .select("*")
          .eq("id", itemId)
          .eq("telegram_id", telegramId)
          .single();

        if (itemError || !item) {
          return new Response(
            JSON.stringify({ error: "Item not found or not owned" }),
            { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } }
          );
        }

        // Verify slot matches
        if (item.slot_type !== slot) {
          return new Response(
            JSON.stringify({ error: "Item does not fit this slot" }),
            { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
          );
        }

        // Unequip any existing item in slot
        await supabase
          .from("heroes")
          .update({ [`equipment_${slot}`]: null })
          .eq("id", pioneerId);

        // Equip new item
        const { error: equipError } = await supabase
          .from("heroes")
          .update({ [`equipment_${slot}`]: itemId })
          .eq("id", pioneerId)
          .eq("telegram_id", telegramId);

        if (equipError) throw equipError;

        // Mark item as equipped
        await supabase
          .from("pioneer_equipment")
          .update({ equipped: true, pioneer_id: pioneerId })
          .eq("id", itemId);

        return new Response(
          JSON.stringify({ success: true }),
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
