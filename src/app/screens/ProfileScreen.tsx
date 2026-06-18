import { motion } from "motion/react";
import { Zap, Gem, Flame, Star, TrendingUp, Award, Clock, Shield, Settings, Package } from "lucide-react";
import { G, formatNumber, FACTION_TIER_COLORS } from "@/lib/constants";
import { GoldBtn, ProgressBar, SectionHeader, StatRow, Card } from "@/app/components/ui/GameUI";
import { useGame } from "@/context/GameContext";
import { FACTIONS } from "@/lib/gameData";
import { haptic } from "@/lib/telegram";

export default function ProfileScreen({ onShop, onSettings }: { onShop: () => void; onSettings: () => void }) {
  const { state } = useGame();
  const p = state.player;
  const res = state.resources;

  const xpPct = p ? (p.xp / p.xp_next) * 100 : 0;
  const topFaction = state.factions.sort((a, b) => b.reputation_points - a.reputation_points)[0];
  const topFactionStatic = topFaction ? FACTIONS.find(f => f.key === topFaction.faction_key) : null;

  return (
    <div className="flex flex-col h-full" style={{ background: G.bg, paddingTop: 52, paddingBottom: 68 }}>
      <div className="flex-1 overflow-y-auto scroll-hide px-4 py-4 space-y-4">
        {/* Profile Header */}
        <div className="flex items-center gap-4">
          <div className="relative">
            <div className="rounded-2xl flex items-center justify-center font-black text-3xl"
              style={{ width: 68, height: 68, background: "linear-gradient(145deg,#1A2F4A,#0D2A4A)", color: G.info,
                boxShadow: "0 0 20px rgba(0,194,255,.25)" }}>
              {(p?.first_name?.[0] ?? "N").toUpperCase()}
            </div>
            <div className="absolute -bottom-1 -right-1 rounded-lg flex items-center justify-center text-xs font-black"
              style={{ width: 22, height: 22, background: G.gold, color: "#0B1020" }}>
              {p?.level ?? 1}
            </div>
          </div>
          <div className="flex-1">
            <h2 className="text-base font-bold" style={{ color: G.text }}>
              {p?.first_name ?? "Overseer"}{p?.last_name ? ` ${p.last_name}` : ""}
            </h2>
            <p className="text-xs mb-1" style={{ color: G.muted }}>{p?.colony_name ?? "—"}</p>
            <div className="flex items-center justify-between text-xs mb-0.5">
              <span style={{ color: G.muted }}>XP</span>
              <span style={{ color: G.text }}>{formatNumber(p?.xp ?? 0)} / {formatNumber(p?.xp_next ?? 1000)}</span>
            </div>
            <ProgressBar value={p?.xp ?? 0} max={p?.xp_next ?? 1000} color={G.gold} height={3} />
          </div>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-3 gap-2">
          <Card style={{ padding: "10px 8px" }}>
            <div className="text-center">
              <Zap size={14} className="mx-auto mb-1" style={{ color: G.gold }} />
              <p className="text-sm font-bold" style={{ color: G.text }}>{formatNumber(res?.carbonance ?? 0)}</p>
              <p className="text-xs" style={{ color: G.muted }}>Carb</p>
            </div>
          </Card>
          <Card style={{ padding: "10px 8px" }}>
            <div className="text-center">
              <Star size={14} className="mx-auto mb-1" style={{ color: G.info }} />
              <p className="text-sm font-bold" style={{ color: G.text }}>{state.heroes.length}</p>
              <p className="text-xs" style={{ color: G.muted }}>Heroes</p>
            </div>
          </Card>
          <Card style={{ padding: "10px 8px" }}>
            <div className="text-center">
              <TrendingUp size={14} className="mx-auto mb-1" style={{ color: G.success }} />
              <p className="text-sm font-bold" style={{ color: G.text }}>Layer {p?.colony_depth ?? 1}</p>
              <p className="text-xs" style={{ color: G.muted }}>Depth</p>
            </div>
          </Card>
        </div>

        {/* Resources */}
        <SectionHeader title="Resources" />
        <Card>
          <div className="space-y-0.5">
            <StatRow label="Carbonance" value={formatNumber(res?.carbonance ?? 0)} icon={<Zap size={13} style={{ color: G.gold }} />} color={G.text} />
            <StatRow label="Energy" value={formatNumber(res?.energy ?? 0)} icon={<Flame size={13} style={{ color: "#FF6B35" }} />} color={G.text} />
            <StatRow label="Crystals" value={formatNumber(res?.crystals ?? 0)} icon={<Gem size={13} style={{ color: G.info }} />} color={G.text} />
            <StatRow label="Amber" value={formatNumber(res?.amber ?? 0)} icon={<Star size={13} style={{ color: "#FF9800" }} />} color={G.text} />
            <StatRow label="Chitin" value={formatNumber(res?.chitin ?? 0)} icon={<Shield size={13} style={{ color: G.muted }} />} color={G.text} />
            <StatRow label="Pheromones" value={formatNumber(res?.pheromones ?? 0)} icon={<Package size={13} style={{ color: G.purple }} />} color={G.text} />
          </div>
        </Card>

        {/* Telegram Info */}
        {p?.username && (
          <Card>
            <div className="flex items-center gap-2">
              <div className="rounded-lg flex items-center justify-center text-sm font-bold"
                style={{ width: 32, height: 32, background: "rgba(0,194,255,.15)", color: G.info }}>
                T
              </div>
              <div>
                <p className="text-sm font-semibold" style={{ color: G.text }}>@{p.username}</p>
                <p className="text-xs" style={{ color: G.muted }}>Telegram ID: {p.telegram_id}</p>
              </div>
            </div>
          </Card>
        )}

        {/* Colony Stats */}
        <SectionHeader title="Colony Stats" />
        <Card>
          <StatRow label="Login Streak" value={`${p?.login_streak ?? 0} days`} icon={<Clock size={13} style={{ color: "#FF6B35" }} />} />
          <StatRow label="Max Streak" value={`${p?.max_streak ?? 0} days`} icon={<Award size={13} style={{ color: G.gold }} />} />
          <StatRow label="Archetype" value={p?.archetype ?? "—"} icon={<Shield size={13} style={{ color: G.info }} />} />
          <StatRow label="Workers" value={String(state.workers.length)} icon={<TrendingUp size={13} style={{ color: G.success }} />} />
          <StatRow label="Expeditions" value={String(state.expeditions.length)} icon={<Package size={13} style={{ color: G.purple }} />} />
        </Card>

        {/* Top Faction */}
        {topFactionStatic && (
          <Card style={{ border: `1px solid ${topFactionStatic.color}44` }}>
            <div className="flex items-center gap-3">
              <div className="rounded-xl flex items-center justify-center text-base font-bold"
                style={{ width: 40, height: 40, background: `${topFactionStatic.color}22`, color: topFactionStatic.color }}>
                {topFactionStatic.name[0]}
              </div>
              <div>
                <p className="text-xs" style={{ color: G.muted }}>Highest Alliance</p>
                <p className="text-sm font-bold" style={{ color: topFactionStatic.color }}>{topFactionStatic.name}</p>
                <p className="text-xs" style={{ color: FACTION_TIER_COLORS[topFaction?.tier ?? "neutral"] }}>
                  {topFaction?.tier ?? "neutral"} — {topFaction?.reputation_points ?? 0} pts
                </p>
              </div>
            </div>
          </Card>
        )}

        <div className="flex flex-col gap-2">
          <GoldBtn onClick={() => { haptic(); onShop(); }}>
            <span className="flex items-center justify-center gap-2"><Gem size={14} /> Visit Shop</span>
          </GoldBtn>
          <GoldBtn variant="ghost" onClick={() => { haptic(); onSettings(); }}>
            <span className="flex items-center justify-center gap-2"><Settings size={14} /> Settings</span>
          </GoldBtn>
        </div>
      </div>
    </div>
  );
}
