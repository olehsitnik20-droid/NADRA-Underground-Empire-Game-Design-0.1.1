import { motion } from "motion/react";
import { Zap, Gem, Gift, ShoppingBag, Flame } from "lucide-react";
import { G, formatNumber } from "@/lib/constants";
import { ResourcePill } from "@/app/components/ui/GameUI";
import { useGame } from "@/context/GameContext";
import type { Tab } from "@/types";

const NAV_TABS: { id: Tab; label: string; emoji: string }[] = [
  { id: "mine",     label: "Mine",     emoji: "⛏" },
  { id: "map",      label: "Map",      emoji: "🗺" },
  { id: "heroes",   label: "Heroes",   emoji: "⚔" },
  { id: "factions", label: "Factions", emoji: "🏛" },
  { id: "profile",  label: "Profile",  emoji: "👤" },
];

export function TopHUD({ onShop, onDaily }: { onShop: () => void; onDaily: () => void }) {
  const { state } = useGame();
  const res = state.resources;

  return (
    <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: 52, zIndex: 40,
      background: `linear-gradient(180deg,rgba(11,16,32,.98),rgba(11,16,32,.7))`,
      borderBottom: `1px solid ${G.border}` }}
      className="flex items-center justify-between px-3 gap-2">
      <div className="flex items-center gap-1.5">
        <ResourcePill icon={<Zap size={11} />} value={formatNumber(res?.carbonance ?? 0)} color={G.gold} />
        <ResourcePill icon={<Flame size={11} />} value={formatNumber(res?.energy ?? 0)} color="#FF6B35" />
        <ResourcePill icon={<Gem size={11} />} value={formatNumber(res?.crystals ?? 0)} color={G.info} />
      </div>
      <div className="flex items-center gap-1.5">
        <button onClick={onDaily} className="pressable"
          style={{ background: `${G.gold}22`, border: `1px solid ${G.gold}55`, borderRadius: 8, padding: "4px 8px", color: G.gold, fontSize: 10, fontWeight: 700 }}>
          <Gift size={13} className="inline mr-1" />DAILY
        </button>
        <button onClick={onShop} className="pressable"
          style={{ background: `rgba(0,194,255,.12)`, border: `1px solid ${G.info}44`, borderRadius: 8, padding: "4px 8px", color: G.info, fontSize: 10, fontWeight: 700 }}>
          <ShoppingBag size={13} className="inline mr-1" />SHOP
        </button>
      </div>
    </div>
  );
}

export function BottomNav({ active, onChange }: { active: Tab; onChange: (t: Tab) => void }) {
  return (
    <div style={{ position: "absolute", bottom: 0, left: 0, right: 0, height: 68,
      background: "rgba(11,16,32,.97)", borderTop: `1px solid ${G.border}`,
      backdropFilter: "blur(20px)", zIndex: 50 }}
      className="flex items-center justify-around px-1">
      {NAV_TABS.map(t => {
        const isActive = t.id === active;
        return (
          <button key={t.id} onClick={() => onChange(t.id)}
            style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center",
              gap: 3, padding: "8px 4px", position: "relative",
              color: isActive ? G.gold : G.muted, transition: "all .2s ease" }}
            className="pressable">
            {isActive && (
              <motion.div layoutId="nav-ind"
                style={{ position: "absolute", top: 0, left: "20%", right: "20%", height: 2,
                  background: `linear-gradient(90deg,transparent,${G.gold},transparent)`, borderRadius: 2 }} />
            )}
            <span style={{ fontSize: 18, filter: isActive ? `drop-shadow(0 0 5px ${G.gold}88)` : "none",
              transform: isActive ? "scale(1.15)" : "scale(1)", transition: "all .2s ease" }}>
              {t.emoji}
            </span>
            <span style={{ fontSize: 9, fontWeight: 600, letterSpacing: ".03em" }}>{t.label}</span>
          </button>
        );
      })}
    </div>
  );
}
