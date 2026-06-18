import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Clock, X, ChevronUp, Check, AlertTriangle } from "lucide-react";
import { G, formatNumber, timeLeft } from "@/lib/constants";
import { BUILDINGS } from "@/lib/gameData";
import type { BuildingQueueItem } from "@/types";

interface BuildingQueueProps {
  queue: BuildingQueueItem[];
  onCancel?: (itemId: string) => void;
  onSpeedUp?: (itemId: string) => void;
}

export function BuildingQueue({ queue, onCancel, onSpeedUp }: BuildingQueueProps) {
  if (queue.length === 0) return null;

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2 mb-2">
        <Clock size={14} style={{ color: G.info }} />
        <span className="text-sm font-semibold" style={{ color: G.text }}>
          Upgrade Queue ({queue.length})
        </span>
      </div>
      {queue.map((item) => (
        <QueueItem
          key={item.id}
          item={item}
          onCancel={onCancel ? () => onCancel(item.id) : undefined}
          onSpeedUp={onSpeedUp ? () => onSpeedUp(item.id) : undefined}
        />
      ))}
    </div>
  );
}

function QueueItem({
  item,
  onCancel,
  onSpeedUp,
}: {
  item: BuildingQueueItem;
  onCancel?: () => void;
  onSpeedUp?: () => void;
}) {
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    const interval = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(interval);
  }, []);

  const building = BUILDINGS.find((b) => b.key === item.building_key);
  const finishTime = new Date(item.finish_at).getTime();
  const isComplete = now >= finishTime;
  const remaining = timeLeft(item.finish_at);

  const startTime = new Date(item.started_at).getTime();
  const progress = Math.min(
    100,
    ((now - startTime) / (finishTime - startTime)) * 100
  );

  const progressColor = isComplete ? G.success : G.info;

  return (
    <motion.div
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 20 }}
      className="glass rounded-xl p-3"
      style={{
        border: isComplete
          ? `1px solid ${G.success}44`
          : `1px solid ${G.border}`,
      }}
    >
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          <div
            className="rounded-lg flex items-center justify-center text-sm font-bold"
            style={{
              width: 32,
              height: 32,
              background: `${building?.glowColor ?? G.info}22`,
              color: building?.glowColor ?? G.info,
            }}
          >
            {building?.icon ?? "B"}
          </div>
          <div>
            <span className="text-sm font-semibold" style={{ color: G.text }}>
              {building?.name ?? item.building_key}
            </span>
            <p className="text-xs" style={{ color: G.muted }}>
              Lv.{item.from_level} → Lv.{item.to_level}
            </p>
          </div>
        </div>
        {isComplete ? (
          <div
            className="flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-bold"
            style={{ background: `${G.success}22`, color: G.success }}
          >
            <Check size={12} /> Done
          </div>
        ) : (
          <div className="flex items-center gap-2">
            <span
              className="text-xs font-bold font-mono"
              style={{ color: G.muted }}
            >
              {remaining}
            </span>
            {onCancel && (
              <button onClick={onCancel} className="pressable" style={{ color: G.danger }}>
                <X size={14} />
              </button>
            )}
          </div>
        )}
      </div>

      {/* Progress bar */}
      <div
        className="h-2 rounded-full overflow-hidden"
        style={{ background: "rgba(255,255,255,.06)" }}
      >
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${progress}%` }}
          transition={{ duration: 0.5 }}
          className="h-full rounded-full"
          style={{ background: progressColor }}
        />
      </div>

      {/* Cost info */}
      <div className="flex items-center gap-3 mt-2 text-xs" style={{ color: G.muted }}>
        <span style={{ color: G.gold }}>
          {formatNumber(item.cost_carbonance)} C
        </span>
        <span style={{ color: G.info }}>
          {formatNumber(item.cost_chitin)} Chitin
        </span>
      </div>
    </motion.div>
  );
}

interface OfflineEarningsModalProps {
  hoursOffline: number;
  carbonanceEarned: number;
  energyEarned: number;
  onClaim: () => void;
}

export function OfflineEarningsModal({
  hoursOffline,
  carbonanceEarned,
  energyEarned,
  onClaim,
}: OfflineEarningsModalProps) {
  if (carbonanceEarned <= 0 && energyEarned <= 0) return null;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      className="glass rounded-xl p-4 mb-4"
      style={{ border: `1px solid ${G.success}33` }}
    >
      <div className="flex items-center gap-2 mb-3">
        <Clock size={16} style={{ color: G.success }} />
        <span className="text-sm font-semibold" style={{ color: G.success }}>
          While You Were Away
        </span>
      </div>
      <p className="text-xs mb-3" style={{ color: G.muted }}>
        Your colony produced for {hoursOffline.toFixed(1)} hours
      </p>
      <div className="flex items-center gap-4 mb-3">
        {carbonanceEarned > 0 && (
          <div className="flex items-center gap-1.5">
            <span className="text-xs" style={{ color: G.gold }}>C</span>
            <span className="text-sm font-bold" style={{ color: G.text }}>
              +{formatNumber(carbonanceEarned)}
            </span>
          </div>
        )}
        {energyEarned > 0 && (
          <div className="flex items-center gap-1.5">
            <span className="text-xs" style={{ color: "#FF6B35" }}>E</span>
            <span className="text-sm font-bold" style={{ color: G.text }}>
              +{formatNumber(energyEarned)}
            </span>
          </div>
        )}
      </div>
      <button
        onClick={onClaim}
        className="pressable w-full py-2 rounded-xl text-sm font-bold"
        style={{ background: G.success, color: "#fff" }}
      >
        Collect
      </button>
    </motion.div>
  );
}

interface BuildingUnlockModalProps {
  buildingKey: string;
  requirements: { hqLevel?: number; depth?: number };
  currentHqLevel: number;
  currentDepth: number;
  onUnlock: () => void;
  onClose: () => void;
  loading?: boolean;
}

export function BuildingUnlockModal({
  buildingKey,
  requirements,
  currentHqLevel,
  currentDepth,
  onUnlock,
  onClose,
  loading,
}: BuildingUnlockModalProps) {
  const building = BUILDINGS.find((b) => b.key === buildingKey);
  const meetsHq = !requirements.hqLevel || currentHqLevel >= requirements.hqLevel;
  const meetsDepth = !requirements.depth || currentDepth >= requirements.depth;
  const canUnlock = meetsHq && meetsDepth;

  return (
    <div
      className="fixed inset-0 z-[100] flex items-end justify-center"
      style={{ background: "rgba(0,0,0,.7)" }}
      onClick={onClose}
    >
      <motion.div
        initial={{ y: 120, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 120, opacity: 0 }}
        className="glass w-full rounded-t-2xl p-5 space-y-4"
        style={{ maxWidth: 420 }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div
              className="rounded-xl flex items-center justify-center text-lg font-bold"
              style={{
                width: 48,
                height: 48,
                background: `${building?.glowColor ?? G.info}22`,
                color: building?.glowColor ?? G.info,
              }}
            >
              {building?.icon ?? "B"}
            </div>
            <div>
              <h3 className="font-bold" style={{ color: G.text }}>
                {building?.name ?? buildingKey}
              </h3>
              <p className="text-xs" style={{ color: G.muted }}>
                Unlock Building
              </p>
            </div>
          </div>
          <button onClick={onClose} className="pressable" style={{ color: G.muted }}>
            <X size={20} />
          </button>
        </div>

        <p className="text-sm" style={{ color: G.muted }}>
          {building?.description}
        </p>

        <div className="glass-dark rounded-xl p-4 space-y-3">
          <div className="flex items-center gap-2">
            <AlertTriangle size={14} style={{ color: G.gold }} />
            <span className="text-sm font-semibold" style={{ color: G.text }}>
              Requirements
            </span>
          </div>

          {requirements.hqLevel && (
            <div className="flex items-center justify-between">
              <span className="text-sm" style={{ color: G.muted }}>
                Headquarters Level
              </span>
              <div className="flex items-center gap-1">
                {meetsHq ? (
                  <Check size={14} style={{ color: G.success }} />
                ) : (
                  <X size={14} style={{ color: G.danger }} />
                )}
                <span
                  className="text-sm font-bold"
                  style={{ color: meetsHq ? G.success : G.danger }}
                >
                  {currentHqLevel} / {requirements.hqLevel}
                </span>
              </div>
            </div>
          )}

          {requirements.depth && (
            <div className="flex items-center justify-between">
              <span className="text-sm" style={{ color: G.muted }}>
                Colony Depth
              </span>
              <div className="flex items-center gap-1">
                {meetsDepth ? (
                  <Check size={14} style={{ color: G.success }} />
                ) : (
                  <X size={14} style={{ color: G.danger }} />
                )}
                <span
                  className="text-sm font-bold"
                  style={{ color: meetsDepth ? G.success : G.danger }}
                >
                  {currentDepth} / {requirements.depth}
                </span>
              </div>
            </div>
          )}
        </div>

        <button
          onClick={onUnlock}
          disabled={!canUnlock || loading}
          className="pressable w-full py-3 rounded-xl text-sm font-bold"
          style={{
            background: canUnlock ? G.success : "rgba(255,255,255,.06)",
            color: canUnlock ? "#fff" : G.muted,
          }}
        >
          {loading ? "Unlocking..." : canUnlock ? "Unlock Building" : "Requirements Not Met"}
        </button>
      </motion.div>
    </div>
  );
}
