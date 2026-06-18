import { useState } from "react";
import { motion } from "motion/react";
import { Check, X } from "lucide-react";
import { G } from "@/lib/constants";
import { GoldBtn } from "@/app/components/ui/GameUI";
import { useGame } from "@/context/GameContext";
import { getSupabase } from "@/lib/supabase";
import { haptic, hapticSuccess } from "@/lib/telegram";

const DAILY_DEF = [
  { day: 1, reward: "200 Carbonance", icon: "C", color: G.gold },
  { day: 2, reward: "50 Energy", icon: "E", color: "#FF6B35" },
  { day: 3, reward: "3x Hero Shards", icon: "S", color: G.info },
  { day: 4, reward: "500 Crystals", icon: "X", color: G.info },
  { day: 5, reward: "Rare Chest", icon: "R", color: G.purple },
  { day: 6, reward: "1,000 Carbonance", icon: "C", color: G.gold },
  { day: 7, reward: "Epic Contract", icon: "H", color: "#FF9800" },
];

export function DailyRewardModal({ onClose }: { onClose: () => void }) {
  const { state, reload } = useGame();
  const [claiming, setClaiming] = useState(false);
  const [claimed, setClaimed] = useState(false);

  const streak = state.player?.login_streak ?? 1;
  const todayDay = Math.min((streak % 7) + 1, 7);

  const handleClaim = async () => {
    if (!state.player) return;
    setClaiming(true);
    haptic("heavy");

    const tgId = state.player.telegram_id;
    const sb = getSupabase(tgId);

    const { error } = await sb.from("daily_rewards").insert({
      telegram_id: tgId,
      day_number: todayDay,
    }).select();

    if (!error) {
      await sb.from("profiles").update({
        login_streak: state.player.login_streak + 1,
        last_login_at: new Date().toISOString(),
      }).eq("telegram_id", tgId);

      const todayDef = DAILY_DEF[todayDay - 1];
      if (todayDef.reward.includes("Carbonance") && state.resources) {
        await sb.from("resources").update({
          carbonance: state.resources.carbonance + 200,
          updated_at: new Date().toISOString(),
        }).eq("telegram_id", tgId);
      }

      hapticSuccess();
      setClaimed(true);
      await reload();
      setTimeout(onClose, 1500);
    }

    setClaiming(false);
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-end justify-center" style={{ background: "rgba(0,0,0,.7)" }} onClick={onClose}>
      <motion.div initial={{ y: 120, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 120, opacity: 0 }}
        className="glass w-full rounded-t-2xl p-5 space-y-4" style={{ maxWidth: 420 }}
        onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-bold" style={{ color: G.text }}>Daily Rewards</h3>
            <p className="text-xs" style={{ color: G.muted }}>Day {streak} streak — keep it up!</p>
          </div>
          <button onClick={onClose} className="pressable" style={{ color: G.muted }}><X size={20} /></button>
        </div>

        <div className="grid grid-cols-4 gap-2">
          {DAILY_DEF.map((r, i) => {
            const dayNum = i + 1;
            const isPast = dayNum < todayDay;
            const isToday = dayNum === todayDay;
            const isFuture = dayNum > todayDay;

            return (
              <div key={dayNum} className="rounded-xl p-2 text-center flex flex-col items-center gap-1"
                style={{ background: isToday ? `${G.gold}15` : "rgba(255,255,255,.04)",
                  border: isToday ? `1.5px solid ${G.gold}55` : isPast ? `1px solid ${G.success}33` : `1px solid ${G.border}`,
                  opacity: isFuture ? 0.5 : 1 }}>
                <div className="rounded-lg flex items-center justify-center text-sm font-bold"
                  style={{ width: 32, height: 32, background: isPast ? `${G.success}22` : isToday ? `${G.gold}22` : "rgba(255,255,255,.06)",
                    color: isPast ? G.success : isToday ? G.gold : G.muted }}>
                  {isPast ? <Check size={14} /> : r.icon}
                </div>
                <span className="text-xs font-bold" style={{ color: isPast ? G.success : isToday ? G.text : G.muted, fontSize: 9 }}>
                  Day {dayNum}
                </span>
                <span style={{ fontSize: 7, color: G.muted }}>{r.reward}</span>
              </div>
            );
          })}
        </div>

        <div className="glass-dark rounded-xl p-4">
          <div className="flex items-center gap-3">
            <div className="rounded-lg flex items-center justify-center font-bold text-lg"
              style={{ width: 44, height: 44, background: `${DAILY_DEF[todayDay - 1]?.color ?? G.gold}22`, color: DAILY_DEF[todayDay - 1]?.color ?? G.gold }}>
              {DAILY_DEF[todayDay - 1]?.icon ?? "?"}
            </div>
            <div>
              <p className="text-sm font-bold" style={{ color: G.text }}>Today: {DAILY_DEF[todayDay - 1]?.reward}</p>
              <p className="text-xs" style={{ color: G.muted }}>Day {todayDay} of 7</p>
            </div>
          </div>
        </div>

        <GoldBtn onClick={handleClaim} disabled={claiming || claimed}>
          {claimed ? "Claimed!" : claiming ? "Claiming..." : "Claim Daily Reward"}
        </GoldBtn>
      </motion.div>
    </div>
  );
}
