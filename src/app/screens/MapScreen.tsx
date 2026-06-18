import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { X, Clock, AlertTriangle, ChevronRight, ChevronLeft, Swords } from "lucide-react";
import { G, formatNumber, timeLeft } from "@/lib/constants";
import { GoldBtn, ProgressBar, SectionHeader, EmptyState, Toast } from "@/app/components/ui/GameUI";
import { RarityBadge } from "@/app/components/ui/GameUI";
import { useGame } from "@/context/GameContext";
import { REGIONS } from "@/lib/gameData";
import { startExpedition, collectExpedition, loadResources, loadExpeditions } from "@/lib/api";
import { haptic, hapticSuccess, hapticError } from "@/lib/telegram";
import type { Expedition } from "@/types";

function MapSVG({ onRegionClick, unlockedIds }: { onRegionClick: (id: number) => void; unlockedIds: Set<number> }) {
  return (
    <svg viewBox="0 0 360 360" style={{ width: "100%", height: "100%", display: "block" }}>
      <defs>
        <radialGradient id="map-center" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#00C2FF" stopOpacity=".2" />
          <stop offset="100%" stopColor="#00C2FF" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="360" height="360" fill="none" />
      <ellipse cx="180" cy="180" rx="160" ry="155" fill="none" stroke="rgba(0,194,255,.08)" strokeWidth="1" strokeDasharray="4 8" />
      <ellipse cx="180" cy="180" rx="110" ry="105" fill="none" stroke="rgba(255,255,255,.04)" strokeWidth="1" />
      <ellipse cx="180" cy="180" rx="60" ry="55" fill="url(#map-center)" />

      {REGIONS.map(r => {
        const unlocked = unlockedIds.has(r.id);
        return (
          <g key={r.id} onClick={() => unlocked && onRegionClick(r.id)} className="pressable">
            <ellipse cx={r.cx} cy={r.cy} rx={r.rx * 0.9} ry={r.ry * 0.9}
              fill={unlocked ? `${r.color}22` : "rgba(255,255,255,.03)"}
              stroke={unlocked ? r.color : "rgba(255,255,255,.12)"}
              strokeWidth={unlocked ? 2 : 1}
              strokeDasharray={unlocked ? "none" : "4 4"} />
            <text x={r.cx} y={r.cy - 4} textAnchor="middle"
              fill={unlocked ? "#E8ECF4" : "#7A8299"} fontSize="10" fontWeight="700">{r.name}</text>
            <text x={r.cx} y={r.cy + 7} textAnchor="middle"
              fill={unlocked ? r.color : "#7A8299"} fontSize="8">
              {unlocked ? `L${r.layer} — ${r.riskLevel}` : "LOCKED"}
            </text>
          </g>
        );
      })}
      <circle cx="180" cy="180" r="5" fill={G.gold} className="a-glow" />
    </svg>
  );
}

function ExpeditionLaunchModal({ regionId, onClose, onStarted }: {
  regionId: number; onClose: () => void; onStarted: (e: Expedition) => void;
}) {
  const { state, dispatch } = useGame();
  const [formation, setFormation] = useState("vanguard");
  const [selectedHeroIds, setSelectedHeroIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const region = REGIONS.find(r => r.id === regionId)!;
  const availableHeroes = state.heroes.filter(h => !h.is_active);
  const riskColor = { Low: G.success, Medium: G.gold, High: "#FF6B35", "Very High": G.danger, Extreme: "#B00020" }[region.riskLevel] ?? G.muted;

  const toggleHero = (id: string) => {
    haptic();
    setSelectedHeroIds(prev => prev.includes(id) ? prev.filter(x => x !== id) : prev.length < 4 ? [...prev, id] : prev);
  };

  const handleStart = async () => {
    if (!state.player || !state.resources) return;
    setLoading(true);
    haptic("heavy");
    const result = await startExpedition(
      state.player.telegram_id, region.id, region.name, formation,
      region.baseDurationHours, selectedHeroIds, state.resources,
    );
    if (result.success && result.expedition) {
      hapticSuccess();
      const [newRes, newExp] = await Promise.all([
        loadResources(state.player.telegram_id),
        loadExpeditions(state.player.telegram_id),
      ]);
      if (newRes) dispatch({ type: "SET_RESOURCES", payload: newRes });
      dispatch({ type: "SET_EXPEDITIONS", payload: newExp });
      onStarted(result.expedition);
      onClose();
    } else {
      hapticError();
      setToast(result.error ?? "Failed to launch");
    }
    setLoading(false);
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-end justify-center" style={{ background: "rgba(0,0,0,.7)" }} onClick={onClose}>
      <AnimatePresence>{toast && <Toast message={toast} type="error" />}</AnimatePresence>
      <motion.div initial={{ y: 120, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 120, opacity: 0 }}
        className="glass w-full rounded-t-2xl p-5 space-y-4" style={{ maxWidth: 420, maxHeight: "85vh", overflowY: "auto" }}
        onClick={e => e.stopPropagation()}>
        <div className="flex items-center gap-3">
          <button onClick={onClose} className="pressable" style={{ color: G.muted }}><ChevronLeft size={20} /></button>
          <div>
            <h3 className="font-bold" style={{ color: G.text }}>{region.name}</h3>
            <p className="text-xs" style={{ color: G.muted }}>Layer {region.layer} — {region.baseDurationHours}h expedition</p>
          </div>
        </div>

        <div className="glass-dark rounded-xl p-4 space-y-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2"><Clock size={13} style={{ color: G.info }} />
              <span className="text-sm" style={{ color: G.text }}>{region.baseDurationHours}h</span>
            </div>
            <div className="flex items-center gap-2"><AlertTriangle size={13} style={{ color: riskColor }} />
              <span className="text-sm font-bold" style={{ color: riskColor }}>{region.riskLevel}</span>
            </div>
          </div>
          <p className="text-xs" style={{ color: G.muted }}>{region.description}</p>
          <div className="flex items-center gap-3 text-xs">
            <span style={{ color: G.gold }}>+{formatNumber(region.baseRewardCarb)} C</span>
            <span style={{ color: G.info }}>+{region.baseRewardCrystals} Crystals</span>
            <span style={{ color: G.muted }}>Cost: 200 Energy</span>
          </div>
        </div>

        <div>
          <p className="text-sm font-semibold mb-2" style={{ color: G.text }}>Formation</p>
          <div className="grid grid-cols-3 gap-2">
            {["vanguard", "scout", "ambush"].map(f => (
              <button key={f} onClick={() => { haptic(); setFormation(f); }}
                className="pressable rounded-xl py-2 text-xs font-semibold capitalize"
                style={{ background: formation === f ? `${G.info}22` : "rgba(255,255,255,.04)",
                  border: formation === f ? `1px solid ${G.info}55` : `1px solid ${G.border}`,
                  color: formation === f ? G.info : G.muted }}>
                {f}
              </button>
            ))}
          </div>
        </div>

        <div>
          <p className="text-sm font-semibold mb-2" style={{ color: G.text }}>
            Heroes ({selectedHeroIds.length}/4)
          </p>
          {availableHeroes.length === 0 ? (
            <p className="text-xs py-3 text-center" style={{ color: G.muted }}>All heroes are on expedition</p>
          ) : (
            <div className="space-y-2 max-h-40 overflow-y-auto scroll-hide">
              {availableHeroes.map(h => (
                <button key={h.id} onClick={() => toggleHero(h.id)}
                  className="pressable flex items-center gap-3 rounded-xl p-2.5 w-full text-left"
                  style={{ background: selectedHeroIds.includes(h.id) ? `${h.color ?? G.gold}22` : "rgba(255,255,255,.04)",
                    border: `1px solid ${selectedHeroIds.includes(h.id) ? (h.color ?? G.gold) + "55" : G.border}` }}>
                  <div className="rounded-lg flex items-center justify-center text-sm font-bold"
                    style={{ width: 32, height: 32, background: h.color ?? G.gold, color: "#fff" }}>
                    {h.name?.[0] ?? "H"}
                  </div>
                  <div className="flex-1">
                    <span className="text-sm font-semibold" style={{ color: G.text }}>{h.name}</span>
                    <p className="text-xs" style={{ color: G.muted }}>Lv.{h.level} — {h.power} PWR</p>
                  </div>
                  <RarityBadge rarity={h.rarity} />
                </button>
              ))}
            </div>
          )}
        </div>

        <GoldBtn onClick={handleStart} disabled={loading || (state.resources?.energy ?? 0) < 200}>
          {loading ? "Dispatching..." : "Dispatch Expedition"}
        </GoldBtn>
      </motion.div>
    </div>
  );
}

function ExpeditionCard({ expedition, onCollect }: { expedition: Expedition; onCollect: () => void }) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, []);

  const returnTime = new Date(expedition.estimated_return_at).getTime();
  const isReady = now >= returnTime;
  const progress = Math.min(100, ((now - new Date(expedition.started_at).getTime()) / (returnTime - new Date(expedition.started_at).getTime())) * 100);

  return (
    <div className="glass rounded-xl p-4 space-y-2" style={{ border: `1px solid ${isReady ? G.success + "55" : G.border}` }}>
      <div className="flex items-center justify-between">
        <div>
          <span className="text-sm font-bold" style={{ color: G.text }}>{expedition.region_name}</span>
          <p className="text-xs" style={{ color: G.muted }}>{expedition.formation} formation</p>
        </div>
        {isReady ? (
          <button onClick={onCollect} className="pressable px-3 py-1.5 rounded-xl text-xs font-bold"
            style={{ background: G.success, color: "#fff" }}>
            Collect!
          </button>
        ) : (
          <div className="flex items-center gap-1">
            <Clock size={12} style={{ color: G.muted }} />
            <span className="text-xs font-bold" style={{ color: G.muted }}>{timeLeft(expedition.estimated_return_at)}</span>
          </div>
        )}
      </div>
      <ProgressBar value={progress} max={100} color={isReady ? G.success : G.info} height={3} />
    </div>
  );
}

export default function MapScreen() {
  const { state, dispatch } = useGame();
  const [selectedRegionId, setSelectedRegionId] = useState<number | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const activeExpeditions = state.expeditions.filter(e => e.status === "active");
  const readyExpeditions = activeExpeditions.filter(e => new Date(e.estimated_return_at) <= new Date());

  const unlockedIds = new Set(
    REGIONS.filter(r => !r.locked || (state.player?.colony_depth ?? 1) >= r.layer).map(r => r.id)
  );

  const handleCollect = async (exp: Expedition) => {
    if (!state.resources) return;
    haptic("heavy");
    const result = await collectExpedition(exp, state.resources);
    if (result.success) {
      hapticSuccess();
      setToast(`+${formatNumber(exp.reward_carbonance ?? 0)} Carbonance collected!`);
      const [newRes, newExp] = await Promise.all([
        loadResources(state.player!.telegram_id),
        loadExpeditions(state.player!.telegram_id),
      ]);
      if (newRes) dispatch({ type: "SET_RESOURCES", payload: newRes });
      dispatch({ type: "SET_EXPEDITIONS", payload: newExp });
    }
  };

  return (
    <div className="flex flex-col h-full" style={{ background: G.bg, paddingTop: 52, paddingBottom: 68 }}>
      <AnimatePresence>{toast && <Toast message={toast} type="success" />}</AnimatePresence>
      <div className="flex-1 overflow-y-auto scroll-hide px-4 py-4 space-y-4">
        <div>
          <h2 className="text-lg font-bold" style={{ color: G.text }}>Deep Map</h2>
          <p className="text-xs" style={{ color: G.muted }}>Layer {state.player?.colony_depth ?? 1} reached</p>
        </div>

        <div className="rounded-2xl overflow-hidden" style={{ height: 300, background: "rgba(21,27,47,.5)", border: `1px solid ${G.border}` }}>
          <MapSVG unlockedIds={unlockedIds} onRegionClick={id => { haptic(); setSelectedRegionId(id); }} />
        </div>

        {readyExpeditions.length > 0 && (
          <div>
            <div className="flex items-center gap-2 mb-2">
              <div style={{ width: 8, height: 8, borderRadius: "50%", background: G.success, boxShadow: `0 0 6px ${G.success}` }} />
              <span className="text-sm font-bold" style={{ color: G.success }}>{readyExpeditions.length} Ready to Collect</span>
            </div>
            <div className="space-y-2">
              {readyExpeditions.map(e => <ExpeditionCard key={e.id} expedition={e} onCollect={() => handleCollect(e)} />)}
            </div>
          </div>
        )}

        <SectionHeader title="Active Expeditions" />
        {activeExpeditions.filter(e => !readyExpeditions.includes(e)).length === 0 ? (
          <EmptyState icon={<Swords size={32} />} title="No expeditions running" subtitle="Tap a region on the map to dispatch heroes" />
        ) : (
          <div className="space-y-2">
            {activeExpeditions.filter(e => !readyExpeditions.includes(e)).map(e =>
              <ExpeditionCard key={e.id} expedition={e} onCollect={() => handleCollect(e)} />
            )}
          </div>
        )}

        <SectionHeader title="Regions" />
        <div className="space-y-2">
          {REGIONS.map(r => {
            const unlocked = unlockedIds.has(r.id);
            return (
              <button key={r.id} onClick={() => { if (unlocked) { haptic(); setSelectedRegionId(r.id); } }}
                disabled={!unlocked}
                className="pressable flex items-center gap-3 rounded-xl p-3 w-full text-left"
                style={{ background: G.card, border: `1px solid ${G.border}`, opacity: unlocked ? 1 : 0.5 }}>
                <div className="rounded-lg flex items-center justify-center font-bold text-sm"
                  style={{ width: 36, height: 36, background: `${r.color}33`, color: r.color }}>
                  L{r.layer}
                </div>
                <div className="flex-1">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold" style={{ color: G.text }}>{r.name}</span>
                    <span className="text-xs font-bold" style={{ color: r.color }}>{r.riskLevel}</span>
                  </div>
                  <p className="text-xs" style={{ color: G.muted }}>{r.baseDurationHours}h — {formatNumber(r.baseRewardCarb)} C</p>
                </div>
                <ChevronRight size={14} style={{ color: G.muted }} />
              </button>
            );
          })}
        </div>
      </div>

      <AnimatePresence>
        {selectedRegionId && (
          <ExpeditionLaunchModal regionId={selectedRegionId} onClose={() => setSelectedRegionId(null)}
            onStarted={() => setSelectedRegionId(null)} />
        )}
      </AnimatePresence>
    </div>
  );
}
