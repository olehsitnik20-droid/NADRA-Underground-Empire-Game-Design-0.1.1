import { useState } from "react";
import { motion } from "motion/react";
import { X, Gem, Star, Package } from "lucide-react";
import { G } from "@/lib/constants";
import { GoldBtn } from "@/app/components/ui/GoldBtn";
import { RarityBadge } from "@/app/components/ui/RarityBadge";
import { HEROES } from "@/lib/gameData";

export function GachaScreen({ onClose }: { onClose: () => void }) {
  const [pulling, setPulling] = useState(false);
  const [results, setResults] = useState<typeof HEROES | null>(null);

  const doPull = (count: 1 | 10) => {
    setPulling(true);
    setTimeout(() => {
      const pool = [...HEROES];
      const pulled = Array.from({ length: count }, () => pool[Math.floor(Math.random() * pool.length)]);
      setResults(pulled);
      setPulling(false);
    }, 1500);
  };

  return (
    <div
      className="fixed inset-0 z-[100] flex flex-col"
      style={{ background: "linear-gradient(180deg,#0A1228 0%,#0B1020 100%)" }}
    >
      <div className="flex items-center justify-between px-4 py-4">
        <div>
          <h3 className="text-base font-bold" style={{ color: G.text }}>Hive Vault</h3>
          <p className="text-xs" style={{ color: G.muted }}>Hero Summoning</p>
        </div>
        <button onClick={onClose} className="pressable" style={{ color: G.muted }}>
          <X size={20} />
        </button>
      </div>

      <div className="flex-1 flex flex-col items-center justify-center px-4 gap-8">
        {!results && !pulling && (
          <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            className="flex flex-col items-center gap-6"
          >
            <div className="relative" style={{ width: 140, height: 140 }}>
              <div className="a-portal-pulse" style={{ position: "absolute", inset: 0, borderRadius: "50%", background: "radial-gradient(circle,rgba(0,194,255,.2) 0%,rgba(212,175,55,.15) 50%,transparent 70%)" }} />
              <div className="a-spin-slow" style={{ position: "absolute", inset: 10, borderRadius: "50%", border: "2px solid rgba(212,175,55,.3)", borderTopColor: G.gold }} />
              <div className="a-counter-spin" style={{ position: "absolute", inset: 20, borderRadius: "50%", border: "2px solid rgba(0,194,255,.3)", borderBottomColor: G.info }} />
              <div className="absolute inset-0 flex items-center justify-center">
                <Star size={32} style={{ color: G.gold, filter: `drop-shadow(0 0 10px ${G.gold}88)` }} />
              </div>
            </div>

            <div className="text-center">
              <h4 className="text-lg font-bold" style={{ color: G.text }}>Hive Contract</h4>
              <p className="text-sm" style={{ color: G.muted }}>Current pool: 47 heroes available</p>
            </div>

            <div className="flex flex-col gap-3 w-full max-w-xs">
              <button
                onClick={() => doPull(1)}
                className="pressable rounded-2xl p-4 flex items-center justify-between"
                style={{ background: G.card, border: `1px solid ${G.border}` }}
              >
                <div className="flex items-center gap-3">
                  <div className="rounded-xl flex items-center justify-center" style={{ width: 40, height: 40, background: "rgba(0,194,255,.15)" }}>
                    <Gem size={20} style={{ color: G.info }} />
                  </div>
                  <div>
                    <span className="text-sm font-bold" style={{ color: G.text }}>Single Pull</span>
                    <p className="text-xs" style={{ color: G.muted }}>1 hero contract</p>
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  <Gem size={12} style={{ color: G.info }} />
                  <span className="text-sm font-bold" style={{ color: G.info }}>160</span>
                </div>
              </button>

              <button
                onClick={() => doPull(10)}
                className="pressable rounded-2xl p-4 flex items-center justify-between"
                style={{ background: G.card, border: `1.5px solid ${G.gold}66` }}
              >
                <div className="flex items-center gap-3">
                  <div className="rounded-xl flex items-center justify-center" style={{ width: 40, height: 40, background: "rgba(212,175,55,.15)" }}>
                    <Package size={20} style={{ color: G.gold }} />
                  </div>
                  <div>
                    <span className="text-sm font-bold" style={{ color: G.text }}>10x Pull</span>
                    <p className="text-xs" style={{ color: G.gold }}>1 guaranteed Rare+</p>
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  <Gem size={12} style={{ color: G.gold }} />
                  <span className="text-sm font-bold" style={{ color: G.gold }}>1,440</span>
                </div>
              </button>
            </div>

            <p className="text-xs" style={{ color: G.muted }}>
              Pity system: Legendary guaranteed at 90 pulls (Soft pity: 60)
            </p>
          </motion.div>
        )}

        {pulling && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="flex flex-col items-center gap-4"
          >
            <div className="a-portal-pulse" style={{ width: 100, height: 100, borderRadius: "50%", background: "radial-gradient(circle,rgba(212,175,55,.4) 0%,transparent 70%)" }} />
            <p className="text-sm font-semibold" style={{ color: G.gold }}>Summoning...</p>
          </motion.div>
        )}

        {results && !pulling && (
          <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            className="flex flex-col items-center gap-4 w-full"
          >
            <h4 className="text-base font-bold" style={{ color: G.text }}>Results</h4>
            <div className="flex flex-wrap justify-center gap-2 max-w-xs">
              {results.map((hero, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, scale: 0 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: i * 0.1 }}
                  className={`rounded-xl p-2 text-center rarity-${hero.rarity}`}
                  style={{ width: 72, background: hero.bg }}
                >
                  <div className="rounded-lg flex items-center justify-center mx-auto mb-1" style={{ width: 36, height: 36, background: hero.color, color: "#fff", fontWeight: 700, fontSize: 16 }}>
                    {hero.name[0]}
                  </div>
                  <p className="text-xs font-semibold leading-tight" style={{ color: G.text }}>{hero.name}</p>
                  <RarityBadge rarity={hero.rarity} />
                </motion.div>
              ))}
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
