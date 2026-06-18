import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  ChevronRight,
  ChevronUp,
  Zap,
  Users,
  Clock,
  X,
  TrendingUp,
  Pickaxe,
  Plus,
  Lock,
  Check,
  Package,
} from "lucide-react";
import { G, formatNumber, timeLeft } from "@/lib/constants";
import { GoldBtn, ProgressBar, SectionHeader, Toast } from "@/app/components/ui/GameUI";
import { BuildingQueue, OfflineEarningsModal } from "@/app/components/ui/BuildingQueue";
import { useGame } from "@/context/GameContext";
import { BUILDINGS, BUILDING_UNLOCK_REQUIREMENTS } from "@/lib/gameData";
import {
  startBuildingUpgrade,
  collectBuildingProduction,
  getBuildingQueue,
  getAllBuildings,
  getOfflineEarnings,
  unlockBuilding,
  loadResources,
  loadBuildings,
  recruitWorker,
} from "@/lib/api";
import { getSupabase } from "@/lib/supabase";
import { haptic, hapticSuccess, hapticError } from "@/lib/telegram";
import type { Building, BuildingQueueItem, BuildingWithMeta, Worker } from "@/types";

function ColonySVG({
  buildings,
  onBuildingClick,
}: {
  buildings: Building[];
  onBuildingClick: (key: string) => void;
}) {
  const getLevel = (key: string) => buildings.find((b) => b.building_key === key)?.level ?? 0;

  const nodes = [
    { key: "headquarters", label: "HQ", color: "#00C2FF", x: 90, y: 80 },
    { key: "mine_shaft", label: "MINE", color: "#D4AF37", x: 270, y: 80 },
    { key: "barracks", label: "BRK", color: "#FF5252", x: 70, y: 220 },
    { key: "workshop", label: "WS", color: "#FF9800", x: 170, y: 155 },
    { key: "laboratory", label: "LAB", color: "#9B59B6", x: 290, y: 220 },
    { key: "warehouse", label: "WRH", color: "#4CAF50", x: 50, y: 155 },
    { key: "infirmary", label: "INF", color: "#00E5FF", x: 170, y: 300 },
    { key: "power_station", label: "PWR", color: "#FFD700", x: 90, y: 340 },
    { key: "expedition_center", label: "EXP", color: "#E91E8C", x: 250, y: 340 },
    { key: "mind_chamber", label: "MIND", color: "#9C27B0", x: 290, y: 300 },
  ];

  return (
    <svg viewBox="0 0 360 400" style={{ width: "100%", height: "100%", display: "block" }}>
      <defs>
        {nodes.map((n) => (
          <radialGradient key={n.key} id={`glow-${n.key}`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor={n.color} stopOpacity=".3" />
            <stop offset="100%" stopColor={n.color} stopOpacity="0" />
          </radialGradient>
        ))}
      </defs>

      {/* Grid */}
      <rect width="360" height="400" fill="none" />
      <ellipse
        cx="180"
        cy="200"
        rx="155"
        ry="180"
        fill="rgba(21,27,47,.4)"
        stroke="rgba(0,194,255,.08)"
        strokeWidth="1"
      />
      <ellipse
        cx="180"
        cy="200"
        rx="100"
        ry="120"
        fill="none"
        stroke="rgba(0,194,255,.05)"
        strokeWidth="1"
        strokeDasharray="4 8"
      />

      {/* Connections */}
      {[
        [90, 80, 170, 155],
        [270, 80, 170, 155],
        [70, 220, 170, 155],
        [290, 220, 170, 155],
        [170, 155, 170, 300],
        [170, 300, 90, 340],
        [170, 300, 290, 300],
        [90, 340, 250, 340],
        [290, 300, 290, 340],
      ].map(([x1, y1, x2, y2], i) => (
        <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke="rgba(255,255,255,.07)" strokeWidth="1.5" />
      ))}

      {/* Building nodes */}
      {nodes.map((n) => {
        const lv = getLevel(n.key);
        const unlocked = lv > 0;
        return (
          <g key={n.key} onClick={() => unlocked && onBuildingClick(n.key)} className={unlocked ? "pressable" : ""}>
            <circle cx={n.x} cy={n.y} r={28} fill={`url(#glow-${n.key})`} opacity={unlocked ? 1 : 0.3} />
            <rect
              x={n.x - 18}
              y={n.y - 18}
              width={36}
              height={36}
              rx={8}
              fill={`rgba(11,16,32,.9)`}
              stroke={unlocked ? n.color : "rgba(255,255,255,.15)"}
              strokeWidth="1.5"
            />
            <text
              x={n.x}
              y={n.y - 2}
              textAnchor="middle"
              fill={unlocked ? n.color : "#555"}
              fontSize="11"
              fontWeight="700"
            >
              {unlocked ? n.label : "??"}
            </text>
            {unlocked && (
              <text x={n.x} y={n.y + 9} textAnchor="middle" fill="rgba(255,255,255,.5)" fontSize="8">
                Lv.{lv}
              </text>
            )}
            {!unlocked && (
              <text x={n.x} y={n.y + 9} textAnchor="middle" fill="rgba(255,255,255,.3)" fontSize="8">
                <tspan>🔒</tspan>
              </text>
            )}
          </g>
        );
      })}

      {/* Center pulse */}
      <circle cx="180" cy="200" r="6" fill={G.gold} className="a-glow" />
    </svg>
  );
}

function BuildingModal({
  building,
  queueItem,
  onClose,
  onUpgrade,
  onCollect,
}: {
  building: BuildingWithMeta;
  queueItem?: BuildingQueueItem;
  onClose: () => void;
  onUpgrade: () => void;
  onCollect: () => void;
}) {
  const staticB = BUILDINGS.find((b) => b.key === building.building_key);
  if (!staticB) return null;

  const isUpgrading = !!queueItem;
  const canUpgrade = building.canUpgrade && !isUpgrading;

  return (
    <div
      className="fixed inset-0 z-[100] flex items-end justify-center"
      style={{ background: "rgba(0,0,0,.7)" }}
      onClick={onClose}
    >
      <AnimatePresence>
        <motion.div
          initial={{ y: 120, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 120, opacity: 0 }}
          className="glass w-full rounded-t-2xl p-5"
          style={{ maxWidth: 420, maxHeight: "75vh", overflowY: "auto" }}
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <div
                className="rounded-xl flex items-center justify-center font-bold text-lg"
                style={{
                  width: 48,
                  height: 48,
                  background: `${staticB.glowColor}22`,
                  color: staticB.glowColor,
                }}
              >
                {staticB.icon}
              </div>
              <div>
                <h3 className="font-bold" style={{ color: G.text }}>{staticB.name}</h3>
                <p className="text-xs" style={{ color: G.muted }}>
                  Level {building.level} / {building.maxLevel}
                </p>
              </div>
            </div>
            <button onClick={onClose} className="pressable" style={{ color: G.muted }}>
              <X size={20} />
            </button>
          </div>

          <p className="text-sm mb-4 leading-relaxed" style={{ color: G.muted }}>
            {staticB.description}
          </p>

          {/* Production info */}
          <div className="glass-dark rounded-xl p-4 mb-4">
            <div className="flex items-center gap-2 mb-2">
              <TrendingUp size={14} style={{ color: G.success }} />
              <span className="text-sm font-semibold" style={{ color: G.text }}>
                Production Rate
              </span>
            </div>
            <p className="text-lg font-bold" style={{ color: G.gold }}>
              +{formatNumber(building.productionRate)} {staticB.productionPerLevel[0]?.resource ?? "resources"}/hr
            </p>
          </div>

          {/* Upgrade progress */}
          {isUpgrading && queueItem && (
            <div
              className="glass-dark rounded-xl p-4 mb-4"
              style={{ border: `1px solid ${G.info}44` }}
            >
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-semibold" style={{ color: G.text }}>
                  Upgrading to Level {queueItem.to_level}
                </span>
                <div className="flex items-center gap-1">
                  <Clock size={12} style={{ color: G.info }} />
                  <span className="text-xs font-bold" style={{ color: G.info }}>
                    {timeLeft(queueItem.finish_at)}
                  </span>
                </div>
              </div>
              <ProgressBar
                value={Math.min(100, ((Date.now() - new Date(queueItem.started_at).getTime()) / (new Date(queueItem.finish_at).getTime() - new Date(queueItem.started_at).getTime())) * 100)}
                max={100}
                color={G.info}
              />
            </div>
          )}

          {/* Upgrade cost */}
          {canUpgrade && building.upgradeCost && (
            <div className="glass-dark rounded-xl p-4 mb-4">
              <div className="flex items-center gap-2 mb-3">
                <ChevronUp size={14} style={{ color: G.gold }} />
                <span className="text-sm font-semibold" style={{ color: G.text }}>
                  Upgrade to Level {building.level + 1}
                </span>
              </div>
              <div className="flex gap-4 mb-3">
                <div className="flex items-center gap-1.5">
                  <span className="text-xs" style={{ color: G.gold }}>C</span>
                  <span className="text-sm font-bold" style={{ color: G.text }}>
                    {formatNumber(building.upgradeCost.carbonance)}
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="text-xs" style={{ color: G.info }}>Chitin</span>
                  <span className="text-sm font-bold" style={{ color: G.text }}>
                    {formatNumber(building.upgradeCost.chitin)}
                  </span>
                </div>
                {building.upgradeCost.time_hours > 0 && (
                  <div className="flex items-center gap-1.5">
                    <Clock size={12} style={{ color: G.muted }} />
                    <span className="text-xs" style={{ color: G.muted }}>
                      {building.upgradeCost.time_hours}h
                    </span>
                  </div>
                )}
              </div>
            </div>
          )}

          <div className="flex gap-2">
            {staticB.productionPerLevel[0]?.resource &&
              ["carbonance", "energy", "pheromones"].includes(staticB.productionPerLevel[0].resource) && (
                <GoldBtn variant="outline" onClick={onCollect} disabled={isUpgrading}>
                  <Package size={14} className="mr-1" /> Collect
                </GoldBtn>
              )}
            {canUpgrade ? (
              <GoldBtn onClick={onUpgrade} disabled={building.level >= building.maxLevel}>
                {building.level >= building.maxLevel ? "Max Level" : "Upgrade"}
              </GoldBtn>
            ) : isUpgrading ? (
              <GoldBtn disabled>Upgrading...</GoldBtn>
            ) : (
              <GoldBtn disabled>Max Level</GoldBtn>
            )}
          </div>
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

function WorkerCard({ worker, onAssign }: { worker: Worker; onAssign: () => void }) {
  const statusColor =
    worker.status === "working"
      ? G.success
      : worker.status === "on_expedition"
        ? G.info
        : G.muted;
  const typeEmoji = { miner: "⛏", soldier: "⚔", scholar: "📚", scout: "🔍" }[worker.worker_type] ?? "W";

  return (
    <div
      className="flex items-center gap-3 rounded-xl p-3 pressable"
      style={{ background: G.card, border: `1px solid ${G.border}` }}
      onClick={onAssign}
    >
      <div
        className="rounded-xl flex items-center justify-center text-base"
        style={{ width: 40, height: 40, background: "rgba(255,255,255,.06)" }}
      >
        {typeEmoji}
      </div>
      <div className="flex-1">
        <div className="flex items-center justify-between">
          <span className="text-sm font-semibold" style={{ color: G.text }}>
            {worker.name}
          </span>
          <span className="text-xs font-bold" style={{ color: statusColor }}>
            {worker.status}
          </span>
        </div>
        <p className="text-xs" style={{ color: G.muted }}>
          Lv.{worker.level} {worker.worker_type} — {worker.assigned_to ?? "Unassigned"}
        </p>
      </div>
    </div>
  );
}

function RecruitModal({ onClose }: { onClose: () => void }) {
  const { state, dispatch } = useGame();
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const types = [
    { key: "miner" as const, emoji: "⛏", label: "Miner", desc: "+Carbonance/hr" },
    { key: "soldier" as const, emoji: "⚔", label: "Soldier", desc: "+Combat power" },
    { key: "scholar" as const, emoji: "📚", label: "Scholar", desc: "+Research speed" },
    { key: "scout" as const, emoji: "🔍", label: "Scout", desc: "+Expedition speed" },
  ];

  const handleRecruit = async (type: Worker["worker_type"]) => {
    if (!state.player || !state.resources) return;
    setLoading(true);
    haptic("medium");
    const result = await recruitWorker(state.player.telegram_id, state.resources, type);
    if (result.success) {
      hapticSuccess();
      setToast("Worker recruited!");
      const [newRes, newWorkers] = await Promise.all([
        loadResources(state.player.telegram_id),
        recruitWorker(
          state.player.telegram_id,
          state.resources,
          type,
        ).then(() =>
          state.player
            ? getSupabase(state.player.telegram_id)
                .from("workers")
                .select("*")
                .eq("telegram_id", state.player.telegram_id)
            : null,
        ),
      ]);
      if (newRes) dispatch({ type: "SET_RESOURCES", payload: newRes });
      const workersData = await getSupabase(state.player.telegram_id)
        .from("workers")
        .select("*")
        .eq("telegram_id", state.player.telegram_id);
      if (workersData.data)
        dispatch({ type: "SET_WORKERS", payload: workersData.data as Worker[] });
      setTimeout(onClose, 1200);
    } else {
      hapticError();
      setToast(result.error ?? "Failed");
    }
    setLoading(false);
  };

  return (
    <div
      className="fixed inset-0 z-[100] flex items-end justify-center"
      style={{ background: "rgba(0,0,0,.7)" }}
      onClick={onClose}
    >
      <AnimatePresence>
        {toast && <Toast message={toast} type={toast.includes("!") ? "success" : "error"} />}
      </AnimatePresence>
      <motion.div
        initial={{ y: 120, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 120, opacity: 0 }}
        className="glass w-full rounded-t-2xl p-5"
        style={{ maxWidth: 420 }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="font-bold" style={{ color: G.text }}>
              Recruit Worker
            </h3>
            <p className="text-xs" style={{ color: G.muted }}>
              Cost: 800 Carbonance each
            </p>
          </div>
          <button onClick={onClose} className="pressable" style={{ color: G.muted }}>
            <X size={20} />
          </button>
        </div>
        <div className="grid grid-cols-2 gap-2">
          {types.map((t) => (
            <button
              key={t.key}
              onClick={() => handleRecruit(t.key)}
              disabled={loading}
              className="pressable rounded-xl p-4 text-center flex flex-col items-center gap-2"
              style={{ background: "rgba(255,255,255,.04)", border: `1px solid ${G.border}` }}
            >
              <span className="text-2xl">{t.emoji}</span>
              <span className="text-sm font-bold" style={{ color: G.text }}>
                {t.label}
              </span>
              <span className="text-xs" style={{ color: G.muted }}>
                {t.desc}
              </span>
            </button>
          ))}
        </div>
      </motion.div>
    </div>
  );
}

export default function MineScreen({
  onShop,
  onGacha,
}: {
  onShop: () => void;
  onGacha: () => void;
}) {
  const { state, dispatch } = useGame();
  const [selectedBuilding, setSelectedBuilding] = useState<BuildingWithMeta | null>(null);
  const [showRecruit, setShowRecruit] = useState(false);
  const [queue, setQueue] = useState<BuildingQueueItem[]>([]);
  const [offlineEarnings, setOfflineEarnings] = useState<{
    hoursOffline: number;
    carbonanceEarned: number;
    energyEarned: number;
  } | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [enrichedBuildings, setEnrichedBuildings] = useState<BuildingWithMeta[]>([]);

  const res = state.resources;
  const workers = state.workers;
  const workingCount = workers.filter((w) => w.status === "working").length;

  // Initial load - fetch offline earnings and building queue
  useEffect(() => {
    if (!state.player || !state.initialized) return;

    const init = async () => {
      // Get offline earnings
      const offline = await getOfflineEarnings(state.player!.telegram_id);
      if (offline.success && offline.carbonanceEarned && offline.carbonanceEarned > 0) {
        setOfflineEarnings({
          hoursOffline: offline.hoursOffline ?? 0,
          carbonanceEarned: offline.carbonanceEarned ?? 0,
          energyEarned: offline.energyEarned ?? 0,
        });
      }

      // Get building queue
      const queueResult = await getBuildingQueue(state.player!.telegram_id);
      if (queueResult.success && queueResult.queue) {
        setQueue(queueResult.queue);
      }

      // Get enriched buildings
      const buildingsResult = await getAllBuildings(state.player!.telegram_id);
      if (buildingsResult.success && buildingsResult.buildings) {
        setEnrichedBuildings(buildingsResult.buildings);
      }
    };

    init();
  }, [state.player?.telegram_id, state.initialized]);

  // Queue update interval
  useEffect(() => {
    if (!state.player) return;

    const interval = setInterval(async () => {
      const queueResult = await getBuildingQueue(state.player.telegram_id);
      if (queueResult.success && queueResult.queue) {
        setQueue(queueResult.queue);
      }

      // Check if buildings were updated
      if (queueResult.completedCount && queueResult.completedCount > 0) {
        const buildingsResult = await getAllBuildings(state.player.telegram_id);
        if (buildingsResult.success && buildingsResult.buildings) {
          setEnrichedBuildings(buildingsResult.buildings);
          dispatch({ type: "SET_BUILDINGS", payload: buildingsResult.buildings });

          // Reload resources
          const newRes = await loadResources(state.player.telegram_id);
          if (newRes) dispatch({ type: "SET_RESOURCES", payload: newRes });
        }
      }
    }, 5000);

    return () => clearInterval(interval);
  }, [state.player?.telegram_id]);

  const handleUpgrade = useCallback(async () => {
    if (!selectedBuilding || !state.player || !state.resources) return;

    setLoading(true);
    haptic("medium");

    const result = await startBuildingUpgrade(state.player.telegram_id, selectedBuilding.building_key);

    if (result.success) {
      hapticSuccess();
      setToast(`${BUILDINGS.find((b) => b.key === selectedBuilding.building_key)?.name} upgrade started!`);

      // Refresh data
      const [newRes, buildingsResult] = await Promise.all([
        loadResources(state.player.telegram_id),
        getAllBuildings(state.player.telegram_id),
      ]);

      if (newRes) dispatch({ type: "SET_RESOURCES", payload: newRes });
      if (buildingsResult.success && buildingsResult.buildings) {
        setEnrichedBuildings(buildingsResult.buildings);
        dispatch({ type: "SET_BUILDINGS", payload: buildingsResult.buildings });
      }
      if (buildingsResult.success && buildingsResult.queue) {
        setQueue(buildingsResult.queue);
      }

      setTimeout(() => setSelectedBuilding(null), 800);
    } else {
      hapticError();
      setToast(result.error ?? "Upgrade failed");
    }

    setLoading(false);
  }, [selectedBuilding, state.player, state.resources]);

  const handleCollect = useCallback(async () => {
    if (!selectedBuilding || !state.player) return;

    haptic("medium");

    const result = await collectBuildingProduction(state.player.telegram_id, selectedBuilding.building_key);

    if (result.success && result.amount && result.amount > 0) {
      hapticSuccess();
      setToast(`+${formatNumber(result.amount)} ${result.resourceType ?? "resources"} collected!`);

      // Refresh resources
      const newRes = await loadResources(state.player.telegram_id);
      if (newRes) dispatch({ type: "SET_RESOURCES", payload: newRes });
    } else {
      hapticError();
      setToast("Nothing to collect yet");
    }
  }, [selectedBuilding, state.player]);

  const handleClaimOffline = useCallback(() => {
    if (!offlineEarnings) return;

    hapticSuccess();
    setOfflineEarnings(null);
  }, [offlineEarnings]);

  const passivePerMin = Math.floor((res?.carbonance_per_hour ?? 0) / 60);

  // Merge local buildings with enriched data
  const displayBuildings = state.buildings.map((b) => {
    const enriched = enrichedBuildings.find((e) => e.id === b.id);
    const queueItem = queue.find((q) => q.building_key === b.building_key);
    return (
      enriched ?? {
        ...b,
        canUpgrade: b.level < 20,
        productionRate: 0,
        maxLevel: 20,
        queueItem,
      }
    );
  });

  return (
    <div
      className="flex flex-col h-full"
      style={{ background: G.bg, paddingTop: 52, paddingBottom: 68 }}
    >
      <AnimatePresence>
        {toast && <Toast message={toast} type={toast.includes("!") ? "success" : "error"} />}
      </AnimatePresence>

      <div className="flex-1 overflow-y-auto scroll-hide px-4 py-4 space-y-4">
        {/* Colony Header */}
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold" style={{ color: G.text }}>
              {state.player?.colony_name ?? "Colony"}
            </h2>
            <div className="flex items-center gap-2 mt-0.5">
              <span className="text-xs" style={{ color: G.muted }}>
                Level {state.player?.level ?? 1}
              </span>
              <span className="text-xs" style={{ color: G.gold }}>
                +{formatNumber(res?.carbonance_per_hour ?? 0)} C/hr
              </span>
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            <TrendingUp size={12} style={{ color: G.success }} />
            <span className="text-xs font-bold" style={{ color: G.success }}>
              +{passivePerMin}/min
            </span>
          </div>
        </div>

        {/* Offline Earnings */}
        <AnimatePresence>
          {offlineEarnings && (
            <OfflineEarningsModal
              hoursOffline={offlineEarnings.hoursOffline}
              carbonanceEarned={offlineEarnings.carbonanceEarned}
              energyEarned={offlineEarnings.energyEarned}
              onClaim={handleClaimOffline}
            />
          )}
        </AnimatePresence>

        {/* Building Queue */}
        {queue.length > 0 && (
          <BuildingQueue
            queue={queue}
            onCancel={(id) => {
              haptic();
              setToast("Upgrade cancelled - resources lost");
            }}
          />
        )}

        {/* Colony Map */}
        <div
          className="rounded-2xl overflow-hidden"
          style={{ height: 320, background: "rgba(21,27,47,.5)", border: `1px solid ${G.border}` }}
        >
          <ColonySVG
            buildings={displayBuildings}
            onBuildingClick={(k) => {
              haptic();
              const b = displayBuildings.find((x) => x.building_key === k);
              const q = queue.find((x) => x.building_key === k);
              if (b && b.level > 0) {
                setSelectedBuilding({ ...b, queueItem: q } as BuildingWithMeta);
              }
            }}
          />
        </div>

        {/* Buildings Quick List */}
        <SectionHeader title="Buildings" />
        <div className="space-y-2">
          {BUILDINGS.map((b) => {
            const dbB = displayBuildings.find((x) => x.building_key === b.key);
            const lv = dbB?.level ?? 0;
            const isUnlocked = lv > 0;
            const queueItem = queue.find((q) => q.building_key === b.key);

            if (!isUnlocked) {
              const req = BUILDING_UNLOCK_REQUIREMENTS[b.key];
              const hqLevel = displayBuildings.find((x) => x.building_key === "headquarters")?.level ?? 1;
              const meetsReq = (!req.hqLevel || hqLevel >= req.hqLevel) && (!req.depth || (state.player?.colony_depth ?? 1) >= req.depth);

              return (
                <motion.button
                  key={b.key}
                  onClick={() => {
                    if (meetsReq) {
                      haptic();
                      lockBuilding(b.key, state.player!.telegram_id);
                    }
                  }}
                  className="pressable flex items-center gap-3 rounded-xl p-3 w-full text-left opacity-60"
                  style={{ background: G.card, border: `1px solid ${meetsReq ? G.border : "rgba(255,255,255,.05)"}` }}
                >
                  <div
                    className="rounded-xl flex items-center justify-center font-bold text-base"
                    style={{ width: 40, height: 40, background: "rgba(255,255,255,.03)", color: G.muted }}
                  >
                    {meetsReq ? <Lock size={16} /> : "?"}
                  </div>
                  <div className="flex-1">
                    <span className="text-sm font-semibold" style={{ color: G.muted }}>{b.name}</span>
                    <p className="text-xs" style={{ color: G.muted }}>
                      {meetsReq ? "Click to unlock" : req.hqLevel ? `Requires HQ Lv.${req.hqLevel}` : "Locked"}
                    </p>
                  </div>
                </motion.button>
              );
            }

            const production = b.productionPerLevel[Math.min(lv - 1, b.productionPerLevel.length - 1)];
            const isUpgrading = !!queueItem;

            return (
              <motion.button
                key={b.key}
                onClick={() => {
                  haptic();
                  setSelectedBuilding({ ...dbB, queueItem } as BuildingWithMeta);
                }}
                className="pressable flex items-center gap-3 rounded-xl p-3 w-full text-left"
                style={{
                  background: G.card,
                  border: isUpgrading ? `1px solid ${G.info}44` : `1px solid ${G.border}`,
                }}
              >
                <div
                  className="rounded-xl flex items-center justify-center font-bold text-base"
                  style={{ width: 40, height: 40, background: b.color, color: b.glowColor }}
                >
                  {isUpgrading ? <Clock size={16} /> : b.icon}
                </div>
                <div className="flex-1">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold" style={{ color: G.text }}>{b.name}</span>
                    <div className="flex items-center gap-1">
                      {isUpgrading && <Clock size={12} style={{ color: G.info }} />}
                      <span
                        className="text-xs font-bold"
                        style={{ color: isUpgrading ? G.info : G.gold }}
                      >
                        Lv.{lv}
                      </span>
                    </div>
                  </div>
                  <p className="text-xs mt-0.5" style={{ color: G.muted }}>
                    {isUpgrading
                      ? `${timeLeft(queueItem.finish_at)} remaining`
                      : `${production?.amount ?? "?"} ${production?.resource ?? ""}/hr`}
                  </p>
                </div>
                <ChevronRight size={16} style={{ color: G.muted }} />
              </motion.button>
            );
          })}
        </div>

        {/* Workers */}
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <Users size={15} style={{ color: G.info }} />
            <h3 style={{ color: G.text, fontWeight: 700, fontSize: 15 }}>Workers</h3>
            <span
              className="text-xs px-2 py-0.5 rounded-full font-bold"
              style={{ background: `${G.info}22`, color: G.info }}
            >
              {workingCount}/{workers.length} active
            </span>
          </div>
          <button
            onClick={() => {
              haptic();
              setShowRecruit(true);
            }}
            className="pressable flex items-center gap-1 text-xs font-semibold"
            style={{ color: G.gold }}
          >
            <Plus size={12} />Recruit
          </button>
        </div>
        {workers.length === 0 ? (
          <p className="text-sm text-center py-4" style={{ color: G.muted }}>
            No workers yet. Recruit your first!
          </p>
        ) : (
          <div className="space-y-2">
            {workers.map((w) => (
              <WorkerCard key={w.id} worker={w} onAssign={() => haptic()} />
            ))}
          </div>
        )}
      </div>

      {/* Modals */}
      <AnimatePresence>
        {selectedBuilding && (
          <BuildingModal
            building={selectedBuilding}
            queueItem={queue.find((q) => q.building_key === selectedBuilding.building_key)}
            onClose={() => setSelectedBuilding(null)}
            onUpgrade={handleUpgrade}
            onCollect={handleCollect}
          />
        )}
        {showRecruit && <RecruitModal onClose={() => setShowRecruit(false)} />}
      </AnimatePresence>
    </div>
  );
}

async function lockBuilding(buildingKey: string, telegramId: number) {
  const result = await unlockBuilding(telegramId, buildingKey);
  return result;
}
