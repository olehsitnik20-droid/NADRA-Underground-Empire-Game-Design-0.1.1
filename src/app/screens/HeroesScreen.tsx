import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { X, ChevronLeft, Star, Heart, Swords, Shield, Zap, Package, Award, Activatable } from "lucide-react";
import { G, formatNumber, RARITY_COLORS } from "@/lib/constants";
import { GoldBtn, ProgressBar, RarityBadge, EmptyState, Toast } from "@/app/components/ui/GameUI";
import { StatRow } from "@/app/components/ui/GameUI";
import { useGame } from "@/context/GameContext";
import { pioneerGachaPull, loadResources, loadPioneers, setPioneerActive, getPioneerDetails } from "@/lib/api";
import { PROFESSIONS } from "@/lib/gameData";
import { haptic, hapticSuccess, hapticError } from "@/lib/telegram";
import type { Pioneer, Profession } from "@/types";

function PioneerDetailModal({ pioneer, onClose }: { pioneer: Pioneer; onClose: () => void }) {
  const { state, dispatch } = useGame();
  const [tab, setTab] = useState(0);
  const [loading, setLoading] = useState(false);

  const profession = PROFESSIONS[pioneer.profession] || PROFESSIONS.miner;
  const xpProgress = pioneer.xp_to_next ? ((pioneer.xp_to_next - pioneer.xp) / pioneer.xp_to_next) * 100 : 50;

  const handleSetActive = async () => {
    if (!state.player || loading) return;
    setLoading(true);
    haptic("medium");

    const result = await setPioneerActive(state.player.telegram_id, pioneer.id);
    if (result.success) {
      hapticSuccess();
      const pioneers = await loadPioneers(state.player.telegram_id);
      dispatch({ type: "SET_HEROES", payload: pioneers });
    } else {
      hapticError();
    }
    setLoading(false);
  };

  return (
    <div
      className="fixed inset-0 z-[100] flex items-end justify-center"
      style={{ background: "rgba(0,0,0,.75)" }}
      onClick={onClose}
    >
      <motion.div
        initial={{ y: 120, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 120, opacity: 0 }}
        className="glass w-full rounded-t-2xl"
        style={{ maxWidth: 420, maxHeight: "85vh", overflowY: "auto" }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="relative p-5 pb-0">
          <div
            className="absolute inset-0 rounded-t-2xl"
            style={{
              background: `linear-gradient(145deg, ${profession.color}22, #0B1020)`,
            }}
          />
          <div className="relative z-10 flex items-center justify-between mb-4">
            <button onClick={onClose} className="pressable" style={{ color: G.muted }}>
              <ChevronLeft size={20} />
            </button>
            <div className="flex items-center gap-2">
              <RarityBadge rarity={pioneer.rarity} />
              <span className="text-xs font-bold" style={{ color: G.gold }}>
                Lv.{pioneer.level}
              </span>
            </div>
          </div>
          <div className="relative z-10 flex flex-col items-center gap-3 mb-4">
            <div
              className="rounded-2xl flex items-center justify-center a-float text-3xl"
              style={{
                width: 80,
                height: 80,
                background: profession.color,
                color: "#fff",
                boxShadow: `0 0 30px ${profession.color}66`,
              }}
            >
              {profession.icon}
            </div>
            <div className="text-center">
              <h2 className="text-xl font-bold" style={{ color: G.text }}>
                {pioneer.name}
              </h2>
              <p className="text-sm" style={{ color: profession.color }}>
                {profession.name}
              </p>
            </div>
            <div className="flex items-center gap-1">
              <Star size={14} style={{ color: G.gold }} />
              <span className="text-sm font-bold" style={{ color: G.gold }}>
                {formatNumber(pioneer.power ?? 0)} PWR
              </span>
            </div>
            {pioneer.is_active && (
              <div
                className="px-3 py-1 rounded-full text-xs font-bold"
                style={{ background: `${G.success}22`, color: G.success }}
              >
                Active Pioneer
              </div>
            )}
          </div>
        </div>

        <div className="p-5 pt-0 space-y-4">
          <div className="flex gap-1">
            {["Stats", "Traits", "Info"].map((t, i) => (
              <button
                key={t}
                onClick={() => setTab(i)}
                className="pressable flex-1 rounded-xl py-2 text-xs font-semibold"
                style={{
                  background: tab === i ? `${G.info}22` : "rgba(255,255,255,.04)",
                  border: tab === i ? `1px solid ${G.info}55` : `1px solid ${G.border}`,
                  color: tab === i ? G.info : G.muted,
                }}
              >
                {t}
              </button>
            ))}
          </div>

          {tab === 0 && (
            <div className="space-y-0.5">
              <StatRow
                label="HP"
                value={formatNumber(pioneer.hp ?? 0)}
                icon={<Heart size={13} style={{ color: G.danger }} />}
                color={G.text}
              />
              <StatRow
                label="Attack"
                value={formatNumber(pioneer.atk ?? 0)}
                icon={<Swords size={13} style={{ color: "#FF6B35" }} />}
                color={G.text}
              />
              <StatRow
                label="Defense"
                value={formatNumber(pioneer.def ?? 0)}
                icon={<Shield size={13} style={{ color: G.success }} />}
                color={G.text}
              />
              <StatRow
                label="Speed"
                value={String(pioneer.spd ?? 0)}
                icon={<Zap size={13} style={{ color: G.info }} />}
                color={G.text}
              />
              <div className="pt-2">
                <div className="flex items-center justify-between text-xs mb-1">
                  <span style={{ color: G.muted }}>XP to Level {pioneer.level + 1}</span>
                  <span style={{ color: G.text }}>
                    {formatNumber(pioneer.xp)} / {formatNumber(pioneer.xp_to_next ?? 100)}
                  </span>
                </div>
                <ProgressBar
                  value={pioneer.xp}
                  max={pioneer.xp_to_next ?? 100}
                  color={profession.color}
                />
              </div>
            </div>
          )}

          {tab === 1 && (
            <div className="glass-dark rounded-xl p-4 space-y-2">
              <div className="flex items-center gap-2 mb-3">
                <Award size={14} style={{ color: G.gold }} />
                <span className="text-sm font-semibold" style={{ color: G.text }}>
                  Traits ({pioneer.traits?.length ?? 0})
                </span>
              </div>
              {(pioneer.traits || []).map((traitKey) => {
                const traitNames: Record<string, string> = {
                  iron_will: "Iron Will",
                  berserker: "Berserker",
                  dodge_master: "Dodge Master",
                  counter_strike: "Counter Strike",
                  last_stand: "Last Stand",
                  keen_eye: "Keen Eye",
                  swift_travel: "Swift Travel",
                  pathfinder: "Pathfinder",
                  treasure_hunter: "Treasure Hunter",
                  fearless: "Fearless",
                  hard_worker: "Hard Worker",
                  efficient: "Efficient",
                  resourceful: "Resourceful",
                  craftsman: "Craftsman",
                  night_owl: "Night Owl",
                  inspiring: "Inspiring",
                  medic: "Medic",
                  tactician: "Tactician",
                  lucky: "Lucky",
                  mentor: "Mentor",
                };
                return (
                  <div
                    key={traitKey}
                    className="flex items-center gap-2 p-2 rounded-lg"
                    style={{ background: "rgba(255,255,255,.04)" }}
                  >
                    <div
                      className="w-2 h-2 rounded-full"
                      style={{ background: G.gold }}
                    />
                    <span className="text-sm" style={{ color: G.text }}>
                      {traitNames[traitKey] || traitKey}
                    </span>
                  </div>
                );
              })}
            </div>
          )}

          {tab === 2 && (
            <div className="space-y-4">
              <div className="glass-dark rounded-xl p-4">
                <p className="text-xs font-semibold mb-1" style={{ color: G.muted }}>
                  Profession Bonus
                </p>
                <p className="text-sm leading-relaxed" style={{ color: G.text }}>
                  {profession.description}
                </p>
                {pioneer.profession_bonus && Object.entries(pioneer.profession_bonus).length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-2">
                    {Object.entries(pioneer.profession_bonus).map(([key, value]) => (
                      <span
                        key={key}
                        className="text-xs px-2 py-1 rounded-lg"
                        style={{ background: `${profession.color}22`, color: profession.color }}
                      >
                        +{value}% {key.replace(/_/g, " ")}
                      </span>
                    ))}
                  </div>
                )}
              </div>
              {pioneer.bio && (
                <div className="glass-dark rounded-xl p-4">
                  <p className="text-xs font-semibold mb-1" style={{ color: G.muted }}>
                    Background
                  </p>
                  <p className="text-sm leading-relaxed" style={{ color: G.muted }}>
                    {pioneer.bio}
                  </p>
                </div>
              )}
            </div>
          )}

          <div className="flex gap-2">
            {!pioneer.is_active && (
              <GoldBtn onClick={handleSetActive} disabled={loading}>
                {loading ? "Setting..." : "Set as Active"}
              </GoldBtn>
            )}
            <GoldBtn variant="outline" onClick={() => haptic()}>
              Level Up
            </GoldBtn>
          </div>
        </div>
      </motion.div>
    </div>
  );
}

function GachaModal({ onClose }: { onClose: () => void }) {
  const { state, dispatch } = useGame();
  const [pulling, setPulling] = useState(false);
  const [results, setResults] = useState<Pioneer[] | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const doPull = async (count: 1 | 10) => {
    if (!state.player || !state.resources) return;

    const cost = count === 1 ? 160 : 1440;
    if (state.resources.crystals < cost) {
      hapticError();
      setToast(`Need ${cost} Crystals`);
      return;
    }

    setPulling(true);
    haptic("heavy");

    const result = await pioneerGachaPull(state.player.telegram_id, count);

    if (result.success && result.pioneers) {
      hapticSuccess();
      setResults(result.pioneers);

      // Update crystals locally (deducted by edge function)
      dispatch({
        type: "SET_RESOURCES",
        payload: {
          ...state.resources,
          crystals: state.resources.crystals - cost,
        },
      });

      const newPioneers = await loadPioneers(state.player.telegram_id);
      dispatch({ type: "SET_HEROES", payload: newPioneers });
    } else {
      hapticError();
      setToast(result.error ?? "Failed");
    }
    setPulling(false);
  };

  return (
    <div
      className="fixed inset-0 z-[100] flex flex-col"
      style={{ background: "linear-gradient(180deg,#0A1228 0%,#0B1020 100%)" }}
    >
      <AnimatePresence>
        {toast && <Toast message={toast} type="error" />}
      </AnimatePresence>
      <div className="flex items-center justify-between px-4 py-4">
        <div>
          <h3 className="font-bold" style={{ color: G.text }}>
            Pioneer Recruitment
          </h3>
          <p className="text-xs" style={{ color: G.muted }}>
            {formatNumber(state.resources?.crystals ?? 0)} Crystals
          </p>
        </div>
        <button onClick={onClose} className="pressable" style={{ color: G.muted }}>
          <X size={20} />
        </button>
      </div>

      <div className="flex-1 flex flex-col items-center justify-center px-6 gap-6">
        {!results && !pulling && (
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="flex flex-col items-center gap-6 w-full"
          >
            <div className="relative" style={{ width: 120, height: 120 }}>
              <div
                className="a-portal-pulse absolute inset-0 rounded-full"
                style={{
                  background:
                    "radial-gradient(circle,rgba(0,194,255,.2) 0%,rgba(212,175,55,.15) 60%,transparent 100%)",
                }}
              />
              <div
                className="a-spin-slow absolute inset-3 rounded-full"
                style={{ border: `2px solid rgba(212,175,55,.3)`, borderTopColor: G.gold }}
              />
              <div
                className="a-counter-spin absolute inset-6 rounded-full"
                style={{ border: `2px solid rgba(0,194,255,.3)`, borderBottomColor: G.info }}
              />
              <div className="absolute inset-0 flex items-center justify-center">
                <Star
                  size={28}
                  style={{ color: G.gold, filter: `drop-shadow(0 0 8px ${G.gold})` }}
                />
              </div>
            </div>

            <div className="flex flex-col gap-3 w-full max-w-xs">
              <button
                onClick={() => doPull(1)}
                className="pressable glass rounded-2xl p-4 flex items-center justify-between"
                style={{ border: `1px solid ${G.border}` }}
              >
                <div className="flex items-center gap-3">
                  <div
                    className="rounded-xl flex items-center justify-center"
                    style={{ width: 40, height: 40, background: `${G.info}22` }}
                  >
                    <Star size={18} style={{ color: G.info }} />
                  </div>
                  <div className="text-left">
                    <span className="text-sm font-bold block" style={{ color: G.text }}>
                      Single Pull
                    </span>
                    <span className="text-xs" style={{ color: G.muted }}>
                      1 pioneer recruit
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  <Star size={11} style={{ color: G.info }} />
                  <span className="text-sm font-bold" style={{ color: G.info }}>
                    160
                  </span>
                </div>
              </button>

              <button
                onClick={() => doPull(10)}
                className="pressable glass rounded-2xl p-4 flex items-center justify-between"
                style={{ border: `1.5px solid ${G.gold}55` }}
              >
                <div className="flex items-center gap-3">
                  <div
                    className="rounded-xl flex items-center justify-center"
                    style={{ width: 40, height: 40, background: `${G.gold}22` }}
                  >
                    <Package size={18} style={{ color: G.gold }} />
                  </div>
                  <div className="text-left">
                    <span className="text-sm font-bold block" style={{ color: G.text }}>
                      10x Pull
                    </span>
                    <span className="text-xs" style={{ color: G.gold }}>
                      1 guaranteed Rare+
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  <Star size={11} style={{ color: G.gold }} />
                  <span className="text-sm font-bold" style={{ color: G.gold }}>
                    1,440
                  </span>
                </div>
              </button>
            </div>

            <p className="text-xs" style={{ color: G.muted }}>
              8 unique professions • Random traits • Level 1 recruits
            </p>
          </motion.div>
        )}

        {pulling && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="flex flex-col items-center gap-4"
          >
            <div
              className="a-portal-pulse rounded-full"
              style={{
                width: 80,
                height: 80,
                background: `radial-gradient(circle,${G.gold}66 0%,transparent 70%)`,
              }}
            />
            <p className="text-sm font-semibold" style={{ color: G.gold }}>
              Recruiting...
            </p>
          </motion.div>
        )}

        {results && (
          <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            className="flex flex-col items-center gap-4 w-full"
          >
            <h4 className="font-bold" style={{ color: G.text }}>
              New Recruits
            </h4>
            <div className="flex flex-wrap justify-center gap-2 max-w-xs">
              {results.map((p, i) => {
                const prof = PROFESSIONS[p.profession] || PROFESSIONS.miner;
                return (
                  <motion.div
                    key={i}
                    initial={{ opacity: 0, scale: 0 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: i * 0.1 }}
                    className="rounded-xl p-2 text-center"
                    style={{
                      width: 72,
                      background: `${prof.color}22`,
                      border: `1.5px solid ${RARITY_COLORS[p.rarity]}55`,
                    }}
                  >
                    <div
                      className="rounded-lg flex items-center justify-center mx-auto mb-1 text-xl"
                      style={{ width: 36, height: 36, background: prof.color, color: "#fff" }}
                    >
                      {prof.icon}
                    </div>
                    <p
                      className="text-xs font-semibold leading-tight"
                      style={{ color: G.text }}
                    >
                      {p.name}
                    </p>
                    <RarityBadge rarity={p.rarity} />
                  </motion.div>
                );
              })}
            </div>
            <div className="flex gap-2 w-full max-w-xs">
              <GoldBtn variant="ghost" onClick={() => setResults(null)}>
                Pull Again
              </GoldBtn>
              <GoldBtn onClick={onClose}>Confirm</GoldBtn>
            </div>
          </motion.div>
        )}
      </div>
    </div>
  );
}

export default function HeroesScreen() {
  const { state } = useGame();
  const [filter, setFilter] = useState("all");
  const [professionFilter, setProfessionFilter] = useState<string | null>(null);
  const [selectedPioneer, setSelectedPioneer] = useState<Pioneer | null>(null);
  const [showGacha, setShowGacha] = useState(false);

  const rarityFilters = ["all", "legendary", "epic", "rare", "common"];

  let filtered = state.heroes;

  if (filter !== "all") {
    filtered = filtered.filter((h) => h.rarity === filter);
  }

  if (professionFilter) {
    filtered = filtered.filter((h) => h.profession === professionFilter);
  }

  return (
    <div
      className="flex flex-col h-full"
      style={{ background: G.bg, paddingTop: 52, paddingBottom: 68 }}
    >
      <div className="flex-1 overflow-y-auto scroll-hide px-4 py-4 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold" style={{ color: G.text }}>
              Pioneers
            </h2>
            <p className="text-xs" style={{ color: G.muted }}>
              {state.heroes.length} recruited
            </p>
          </div>
          <button
            onClick={() => {
              haptic();
              setShowGacha(true);
            }}
            className="pressable px-3 py-1.5 rounded-xl text-xs font-bold"
            style={{ background: `${G.gold}22`, border: `1px solid ${G.gold}55`, color: G.gold }}
          >
            Recruit
          </button>
        </div>

        {/* Rarity filters */}
        <div className="flex gap-1.5 overflow-x-auto scroll-hide pb-1">
          {rarityFilters.map((f) => (
            <button
              key={f}
              onClick={() => {
                haptic();
                setFilter(f);
              }}
              className="pressable whitespace-nowrap rounded-xl px-3 py-1.5 text-xs font-semibold capitalize"
              style={{
                background: filter === f ? `${G.gold}22` : "rgba(255,255,255,.04)",
                border: filter === f ? `1px solid ${G.gold}55` : `1px solid ${G.border}`,
                color: filter === f ? G.gold : G.muted,
              }}
            >
              {f}
            </button>
          ))}
        </div>

        {/* Profession filters */}
        <div className="flex gap-1.5 overflow-x-auto scroll-hide pb-1">
          <button
            onClick={() => {
              haptic();
              setProfessionFilter(null);
            }}
            className="pressable whitespace-nowrap rounded-xl px-3 py-1.5 text-xs font-semibold"
            style={{
              background: !professionFilter ? `${G.info}22` : "rgba(255,255,255,.04)",
              border: !professionFilter ? `1px solid ${G.info}55` : `1px solid ${G.border}`,
              color: !professionFilter ? G.info : G.muted,
            }}
          >
            All
          </button>
          {Object.entries(PROFESSIONS).map(([key, prof]) => (
            <button
              key={key}
              onClick={() => {
                haptic();
                setProfessionFilter(key);
              }}
              className="pressable whitespace-nowrap rounded-xl px-3 py-1.5 text-xs font-semibold"
              style={{
                background: professionFilter === key ? `${prof.color}22` : "rgba(255,255,255,.04)",
                border:
                  professionFilter === key
                    ? `1px solid ${prof.color}55`
                    : `1px solid ${G.border}`,
                color: professionFilter === key ? prof.color : G.muted,
              }}
            >
              {prof.icon} {prof.name}
            </button>
          ))}
        </div>

        {filtered.length === 0 ? (
          <EmptyState
            icon={<Star size={32} />}
            title="No pioneers yet"
            subtitle="Recruit from the Pioneer Recruitment"
          />
        ) : (
          <div className="space-y-3">
            {filtered.map((pioneer, idx) => {
              const prof = PROFESSIONS[pioneer.profession] || PROFESSIONS.miner;
              return (
                <motion.div
                  key={pioneer.id}
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.04 }}
                  onClick={() => {
                    haptic();
                    setSelectedPioneer(pioneer);
                  }}
                  className="pressable flex items-center gap-3 rounded-xl p-3"
                  style={{ background: G.card, border: `1px solid ${G.border}` }}
                >
                  <div
                    className="rounded-xl flex items-center justify-center text-xl"
                    style={{
                      width: 52,
                      height: 52,
                      background: prof.color,
                      color: "#fff",
                    }}
                  >
                    {prof.icon}
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-sm font-bold" style={{ color: G.text }}>
                        {pioneer.name}
                      </span>
                      <RarityBadge rarity={pioneer.rarity} />
                      {pioneer.is_active && (
                        <span
                          className="text-xs px-1.5 py-0.5 rounded-full font-bold"
                          style={{ background: `${G.success}22`, color: G.success, fontSize: 8 }}
                        >
                          ACTIVE
                        </span>
                      )}
                    </div>
                    <p className="text-xs" style={{ color: G.muted }}>
                      {prof.name} · Lv.{pioneer.level} · {formatNumber(pioneer.power ?? 0)} PWR
                    </p>
                    <div className="mt-1.5">
                      <ProgressBar
                        value={pioneer.xp}
                        max={pioneer.xp_to_next ?? 100}
                        color={prof.color}
                        height={2}
                      />
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}
      </div>

      <AnimatePresence>
        {selectedPioneer && (
          <PioneerDetailModal
            pioneer={selectedPioneer}
            onClose={() => setSelectedPioneer(null)}
          />
        )}
        {showGacha && <GachaModal onClose={() => setShowGacha(false)} />}
      </AnimatePresence>
    </div>
  );
}
