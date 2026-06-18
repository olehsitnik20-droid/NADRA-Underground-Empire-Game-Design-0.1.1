import { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { ChevronRight, X } from "lucide-react";
import { G, FACTION_TIER_COLORS, FACTION_TIER_LABELS } from "@/lib/constants";
import { GoldBtn, ProgressBar, SectionHeader, Card } from "@/app/components/ui/GameUI";
import { useGame } from "@/context/GameContext";
import { FACTIONS } from "@/lib/gameData";
import { updateFactionReputation } from "@/lib/api";
import { haptic, hapticSuccess } from "@/lib/telegram";
import type { FactionReputation } from "@/types";

function FactionDetailModal({ factionKey, onClose }: { factionKey: string; onClose: () => void }) {
  const { state, reload } = useGame();
  const [loading, setLoading] = useState(false);

  const staticF = FACTIONS.find(f => f.key === factionKey)!;
  const repData = state.factions.find(f => f.faction_key === factionKey);
  const rep = repData?.reputation_points ?? 0;
  const tier = repData?.tier ?? "neutral";
  const tierColor = FACTION_TIER_COLORS[tier];

  const maxRep = 10000;
  const normalizedRep = ((rep + maxRep) / (maxRep * 2)) * 100;

  const tiers: Array<{ key: string; threshold: number }> = [
    { key: "hostile", threshold: -3000 },
    { key: "wary", threshold: -500 },
    { key: "neutral", threshold: 0 },
    { key: "trusted", threshold: 2000 },
    { key: "bound", threshold: 6000 },
  ];

  const handleDonate = async () => {
    if (!state.player) return;
    setLoading(true);
    haptic("medium");
    await updateFactionReputation(state.player.telegram_id, factionKey, 150);
    hapticSuccess();
    await reload();
    setLoading(false);
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-end justify-center" style={{ background: "rgba(0,0,0,.7)" }} onClick={onClose}>
      <motion.div initial={{ y: 120, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 120, opacity: 0 }}
        className="glass w-full rounded-t-2xl p-5 space-y-4" style={{ maxWidth: 420, maxHeight: "85vh", overflowY: "auto" }}
        onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="rounded-xl flex items-center justify-center text-lg"
              style={{ width: 44, height: 44, background: `${staticF.color}22`, border: `1px solid ${staticF.color}55` }}>
              F
            </div>
            <div>
              <h3 className="font-bold" style={{ color: G.text }}>{staticF.name}</h3>
              <p className="text-xs" style={{ color: G.muted }}>{staticF.subtitle}</p>
            </div>
          </div>
          <button onClick={onClose} className="pressable" style={{ color: G.muted }}><X size={20} /></button>
        </div>

        <p className="text-sm leading-relaxed" style={{ color: G.muted }}>{staticF.description}</p>

        <div className="glass-dark rounded-xl p-4 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold" style={{ color: G.text }}>Reputation</span>
            <span className="text-sm font-bold" style={{ color: tierColor }}>
              {FACTION_TIER_LABELS[tier]} ({rep > 0 ? "+" : ""}{rep})
            </span>
          </div>
          <ProgressBar value={normalizedRep} max={100} color={tierColor} />
          <div className="flex justify-between text-xs" style={{ color: G.muted }}>
            <span>Hostile</span><span>Neutral</span><span>Bound</span>
          </div>
        </div>

        <div>
          <p className="text-sm font-semibold mb-2" style={{ color: G.text }}>Current Bonus</p>
          <div className="glass-dark rounded-xl p-3">
            <p className="text-sm" style={{ color: staticF.color }}>{staticF.bonusTier[tier as keyof typeof staticF.bonusTier]}</p>
          </div>
        </div>

        <div>
          <p className="text-sm font-semibold mb-2" style={{ color: G.text }}>All Tiers</p>
          <div className="space-y-1.5">
            {tiers.map(t => {
              const isActive = tier === t.key;
              const tColor = FACTION_TIER_COLORS[t.key];
              return (
                <div key={t.key} className="flex items-start gap-2 p-2 rounded-xl"
                  style={{ background: isActive ? `${tColor}15` : "transparent", border: isActive ? `1px solid ${tColor}44` : "1px solid transparent" }}>
                  <div style={{ width: 8, height: 8, borderRadius: "50%", background: tColor, marginTop: 4, flexShrink: 0 }} />
                  <div>
                    <span className="text-xs font-bold" style={{ color: isActive ? tColor : G.muted }}>
                      {FACTION_TIER_LABELS[t.key]}
                    </span>
                    <p className="text-xs mt-0.5" style={{ color: G.muted }}>
                      {staticF.bonusTier[t.key as keyof typeof staticF.bonusTier]}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <GoldBtn onClick={handleDonate} disabled={loading} variant="outline">
          {loading ? "Donating..." : "Donate Carbonance (+150 Rep)"}
        </GoldBtn>
      </motion.div>
    </div>
  );
}

export default function FactionsScreen() {
  const { state } = useGame();
  const [selected, setSelected] = useState<string | null>(null);

  return (
    <div className="flex flex-col h-full" style={{ background: G.bg, paddingTop: 52, paddingBottom: 68 }}>
      <div className="flex-1 overflow-y-auto scroll-hide px-4 py-4 space-y-4">
        <div>
          <h2 className="text-lg font-bold" style={{ color: G.text }}>Factions</h2>
          <p className="text-xs" style={{ color: G.muted }}>Build alliances. Unlock bonuses. Shape the deep world.</p>
        </div>

        <div className="space-y-3">
          {FACTIONS.map((faction, idx) => {
            const repData = state.factions.find(f => f.faction_key === faction.key);
            const tier = repData?.tier ?? "neutral";
            const rep = repData?.reputation_points ?? 0;
            const tierColor = FACTION_TIER_COLORS[tier];
            const normalizedRep = ((rep + 10000) / 20000) * 100;

            return (
              <motion.div key={faction.key} initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.06 }}
                onClick={() => { haptic(); setSelected(faction.key); }}
                className="pressable rounded-xl p-4 space-y-3"
                style={{ background: G.card, border: `1px solid ${G.border}` }}>
                <div className="flex items-center gap-3">
                  <div className="rounded-xl flex items-center justify-center text-base font-bold"
                    style={{ width: 44, height: 44, background: `${faction.color}22`, color: faction.color, border: `1px solid ${faction.color}44` }}>
                    {faction.name[0]}
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-bold" style={{ color: G.text }}>{faction.name}</span>
                      <span className="text-xs font-bold px-2 py-0.5 rounded-full"
                        style={{ background: `${tierColor}22`, color: tierColor }}>
                        {FACTION_TIER_LABELS[tier]}
                      </span>
                    </div>
                    <p className="text-xs" style={{ color: G.muted }}>{faction.subtitle}</p>
                  </div>
                  <ChevronRight size={14} style={{ color: G.muted }} />
                </div>
                <ProgressBar value={normalizedRep} max={100} color={tierColor} height={3} />
                <p className="text-xs" style={{ color: faction.color }}>
                  {faction.bonusTier[tier as keyof typeof faction.bonusTier]}
                </p>
              </motion.div>
            );
          })}
        </div>
      </div>

      <AnimatePresence>
        {selected && <FactionDetailModal factionKey={selected} onClose={() => setSelected(null)} />}
      </AnimatePresence>
    </div>
  );
}
