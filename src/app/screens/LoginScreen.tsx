import { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { ChevronRight, ChevronLeft } from "lucide-react";
import { GoldBtn } from "@/app/components/ui/GoldBtn";

export default function LoginScreen({ onLogin }: { onLogin: () => void }) {
  const [step, setStep] = useState(0);
  const [colonyName, setColonyName] = useState("");
  const [archetype, setArchetype] = useState<number | null>(null);

  const archetypes = [
    { icon: "M", title: "The Builder", desc: "You expand faster. Your colony grows into a fortress." },
    { icon: "S", title: "The Strategist", desc: "You plan deeper. Your expeditions yield rare artifacts." },
    { icon: "W", title: "The Warrior", desc: "You fight harder. Your heroes strike first and last." },
  ];

  return (
    <div style={{ background: "#0B1020", height: "100%" }} className="flex flex-col items-center relative overflow-hidden">
      <div className="grid-bg" style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0, opacity: 0.2, zIndex: 0 }} />

      <div className="z-10 flex flex-col items-center gap-8 w-full" style={{ padding: "40px 24px 0", maxWidth: 400 }}>
        <div className="relative" style={{ width: 80, height: 80 }}>
          <div className="a-spin-slow" style={{ position: "absolute", inset: 0, borderRadius: "50%", border: "2px solid rgba(0,194,255,0.2)", borderTopColor: "#00C2FF" }} />
          <div className="absolute inset-0 flex items-center justify-center">
            <div style={{ width: 6, height: 6, background: "#00C2FF", borderRadius: "50%", boxShadow: "0 0 10px rgba(0,194,255,0.8)" }} />
          </div>
        </div>

        <div className="flex flex-col items-center gap-1">
          <h1 className="text-xl font-bold" style={{ color: "#E8ECF4" }}>NADRA</h1>
          <p className="text-xs tracking-widest uppercase" style={{ color: "#D4AF37" }}>Underground Empire</p>
        </div>

        <AnimatePresence mode="wait">
          {step === 0 && (
            <motion.div
              key="step0"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="flex flex-col gap-5 w-full"
            >
              <p className="text-center text-sm leading-relaxed" style={{ color: "#7A8299" }}>
                The signal found you. The colony needs you. Go deeper.
              </p>
              <div className="flex flex-col gap-3 w-full">
                <GoldBtn size="lg" onClick={() => setStep(1)}>
                  <span className="flex items-center gap-2">
                    Begin Awakening <ChevronRight size={16} />
                  </span>
                </GoldBtn>
              </div>
            </motion.div>
          )}

          {step === 1 && (
            <motion.div
              key="step1"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="flex flex-col gap-5 w-full"
            >
              <p className="text-sm font-medium" style={{ color: "#E8ECF4" }}>Name your colony</p>
              <input
                value={colonyName}
                onChange={(e) => setColonyName(e.target.value)}
                placeholder="Enter colony name..."
                className="w-full rounded-xl px-4 py-3 text-sm outline-none"
                style={{ background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.1)", color: "#E8ECF4" }}
              />
              <div className="flex gap-2 w-full">
                <GoldBtn variant="ghost" onClick={() => setStep(0)}>
                  <ChevronLeft size={16} />
                </GoldBtn>
                <GoldBtn size="lg" onClick={() => setStep(2)} disabled={!colonyName.trim()}>
                  Continue <ChevronRight size={16} />
                </GoldBtn>
              </div>
            </motion.div>
          )}

          {step === 2 && (
            <motion.div
              key="step2"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="flex flex-col gap-5 w-full"
            >
              <p className="text-sm font-medium" style={{ color: "#E8ECF4" }}>Choose your path</p>
              <div className="flex flex-col gap-2">
                {archetypes.map((a, i) => (
                  <button
                    key={i}
                    onClick={() => setArchetype(i)}
                    className="pressable flex items-center gap-3 rounded-xl p-3 text-left w-full"
                    style={{
                      background: archetype === i ? "rgba(0,194,255,0.12)" : "rgba(255,255,255,0.04)",
                      border: archetype === i ? "1px solid rgba(0,194,255,0.4)" : "1px solid rgba(255,255,255,0.08)",
                    }}
                  >
                    <div
                      className="flex items-center justify-center rounded-lg font-bold text-xs"
                      style={{ width: 36, height: 36, background: "rgba(0,194,255,0.15)", color: "#00C2FF" }}
                    >
                      {a.icon}
                    </div>
                    <div className="flex flex-col">
                      <span className="text-sm font-semibold" style={{ color: "#E8ECF4" }}>{a.title}</span>
                      <span className="text-xs" style={{ color: "#7A8299" }}>{a.desc}</span>
                    </div>
                  </button>
                ))}
              </div>
              <div className="flex gap-2 w-full">
                <GoldBtn variant="ghost" onClick={() => setStep(1)}>
                  <ChevronLeft size={16} />
                </GoldBtn>
                <GoldBtn size="lg" onClick={onLogin} disabled={archetype === null}>
                  Enter the Deep <ChevronRight size={16} />
                </GoldBtn>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
