import { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { ChevronRight, ChevronLeft } from "lucide-react";
import { G } from "@/lib/constants";
import { GoldBtn } from "@/app/components/ui/GameUI";
import { useGame } from "@/context/GameContext";
import { getSupabase } from "@/lib/supabase";
import { haptic, hapticSuccess } from "@/lib/telegram";

const ARCHETYPES = [
  { key: "builder", emoji: "🏗", title: "The Builder", desc: "+20% construction speed, wider colonies" },
  { key: "strategist", emoji: "📖", title: "The Strategist", desc: "+25% expedition rare rewards" },
  { key: "warrior", emoji: "⚔", title: "The Warrior", desc: "+20% hero combat power" },
];

export default function OnboardingScreen({ onComplete }: { onComplete: () => void }) {
  const { state, dispatch } = useGame();
  const [step, setStep] = useState(0);
  const [colonyName, setColonyName] = useState("");
  const [archetype, setArchetype] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const handleFinish = async () => {
    if (!state.player) return;
    setSaving(true);
    haptic("heavy");
    const sb = getSupabase(state.player.telegram_id);
    const { data } = await sb
      .from("profiles")
      .update({ colony_name: colonyName.trim() || `${state.player.first_name}'s Colony`, archetype: archetype ?? "builder" })
      .eq("telegram_id", state.player.telegram_id)
      .select()
      .single();
    if (data) dispatch({ type: "SET_PLAYER", payload: data });
    hapticSuccess();
    setSaving(false);
    onComplete();
  };

  return (
    <div className="h-full flex flex-col items-center relative overflow-hidden" style={{ background: "#0B1020" }}>
      <div className="grid-bg absolute inset-0 opacity-15" />

      <div className="z-10 w-full flex flex-col items-center gap-6 px-6 pt-12">
        <div className="relative" style={{ width: 64, height: 64 }}>
          <div className="a-spin-slow absolute inset-0 rounded-full" style={{ border: "2px solid rgba(0,194,255,.2)", borderTopColor: "#00C2FF" }} />
          <div className="absolute inset-0 flex items-center justify-center text-2xl">⛏</div>
        </div>
        <div className="text-center">
          <h1 className="text-xl font-black" style={{ color: G.text }}>NADRA</h1>
          <p className="text-xs tracking-widest uppercase" style={{ color: G.gold }}>Underground Empire</p>
        </div>

        <AnimatePresence mode="wait">
          {step === 0 && (
            <motion.div key="s0" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }}
              className="flex flex-col gap-4 w-full">
              <div className="text-center">
                <p className="text-sm" style={{ color: G.muted }}>
                  The signal found you. The colony needs you. Go deeper.
                </p>
              </div>
              <GoldBtn size="lg" onClick={() => { haptic(); setStep(1); }}>
                <span className="flex items-center justify-center gap-2">Begin Awakening <ChevronRight size={14} /></span>
              </GoldBtn>
            </motion.div>
          )}

          {step === 1 && (
            <motion.div key="s1" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }}
              className="flex flex-col gap-4 w-full">
              <p className="text-sm font-semibold" style={{ color: G.text }}>Name your colony</p>
              <input value={colonyName} onChange={e => setColonyName(e.target.value)}
                placeholder={`${state.player?.first_name ?? "Your"}'s Colony`}
                className="w-full rounded-xl px-4 py-3 text-sm outline-none"
                style={{ background: "rgba(255,255,255,.06)", border: `1px solid ${G.border}`, color: G.text }} />
              <div className="flex gap-2">
                <GoldBtn variant="ghost" onClick={() => setStep(0)}><ChevronLeft size={16} /></GoldBtn>
                <GoldBtn onClick={() => { haptic(); setStep(2); }}>
                  <span className="flex items-center justify-center gap-2">Continue <ChevronRight size={14} /></span>
                </GoldBtn>
              </div>
            </motion.div>
          )}

          {step === 2 && (
            <motion.div key="s2" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }}
              className="flex flex-col gap-4 w-full">
              <p className="text-sm font-semibold" style={{ color: G.text }}>Choose your path</p>
              <div className="space-y-2">
                {ARCHETYPES.map(a => (
                  <button key={a.key} onClick={() => { haptic(); setArchetype(a.key); }}
                    className="pressable flex items-center gap-3 rounded-xl p-3 w-full text-left"
                    style={{ background: archetype === a.key ? "rgba(0,194,255,.12)" : "rgba(255,255,255,.04)",
                      border: archetype === a.key ? `1px solid ${G.info}44` : `1px solid ${G.border}` }}>
                    <span className="text-2xl">{a.emoji}</span>
                    <div>
                      <p className="text-sm font-bold" style={{ color: G.text }}>{a.title}</p>
                      <p className="text-xs" style={{ color: G.muted }}>{a.desc}</p>
                    </div>
                  </button>
                ))}
              </div>
              <div className="flex gap-2">
                <GoldBtn variant="ghost" onClick={() => setStep(1)}><ChevronLeft size={16} /></GoldBtn>
                <GoldBtn onClick={handleFinish} disabled={!archetype || saving}>
                  <span className="flex items-center justify-center gap-2">
                    {saving ? "Entering..." : "Enter the Deep"} <ChevronRight size={14} />
                  </span>
                </GoldBtn>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
