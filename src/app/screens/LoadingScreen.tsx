import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";

export default function LoadingScreen({ onComplete }: { onComplete: () => void }) {
  const [progress, setProgress] = useState(0);
  const tags = ["Awakening colony signal", "Connecting Hive-Mind", "Loading deep strata", "Synchronizing heroes"];
  const tag = tags[Math.min(Math.floor(progress / 25), 3)];

  useEffect(() => {
    const t = setInterval(() => {
      setProgress(p => {
        if (p >= 100) { clearInterval(t); setTimeout(onComplete, 400); return 100; }
        return p + 2;
      });
    }, 50);
    return () => clearInterval(t);
  }, [onComplete]);

  return (
    <div className="h-full flex flex-col items-center justify-center relative overflow-hidden"
      style={{ background: "#0B1020" }}>
      <div className="grid-bg absolute inset-0 opacity-20" />
      <div className="scan-overlay" />

      <motion.div initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.6 }} className="flex flex-col items-center gap-6 z-10 px-8 w-full">
        <div className="relative" style={{ width: 100, height: 100 }}>
          <div className="a-spin-slow absolute inset-0 rounded-full"
            style={{ border: "2px solid rgba(0,194,255,.2)", borderTopColor: "#00C2FF" }} />
          <div className="a-counter-spin absolute inset-3 rounded-full"
            style={{ border: "2px solid rgba(212,175,55,.2)", borderBottomColor: "#D4AF37" }} />
          <div className="absolute inset-0 flex items-center justify-center">
            <div style={{ width: 8, height: 8, borderRadius: "50%", background: "#00C2FF",
              boxShadow: "0 0 12px rgba(0,194,255,.8)" }} />
          </div>
        </div>

        <div className="text-center">
          <h1 className="text-2xl font-black tracking-tight mb-1" style={{ color: "#E8ECF4" }}>NADRA</h1>
          <p className="text-xs font-semibold tracking-widest uppercase" style={{ color: "#D4AF37" }}>Underground Empire</p>
        </div>

        <div className="w-full max-w-xs">
          <div style={{ background: "rgba(255,255,255,.06)", borderRadius: 8, height: 4, overflow: "hidden" }}>
            <div style={{ width: `${progress}%`, height: "100%",
              background: "linear-gradient(90deg,#00C2FF,#D4AF37)", transition: "width 0.15s linear",
              boxShadow: "0 0 8px rgba(0,194,255,.5)" }} />
          </div>
          <p className="text-xs text-center mt-2" style={{ color: "#7A8299" }}>{tag}</p>
        </div>
      </motion.div>
    </div>
  );
}
