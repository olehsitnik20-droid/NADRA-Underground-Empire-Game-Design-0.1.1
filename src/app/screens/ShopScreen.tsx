import { useState } from "react";
import { motion } from "motion/react";
import { X, Gem, Package, Star, Zap, Flame, ChevronRight } from "lucide-react";
import { G, formatNumber } from "@/lib/constants";
import { GoldBtn, Card } from "@/app/components/ui/GameUI";
import { useGame } from "@/context/GameContext";
import { haptic, hapticSuccess } from "@/lib/telegram";
import { supabase } from "@/lib/supabase";

const SHOP_TABS = ["featured", "crystals", "energy", "heroes", "cosmetics"] as const;

const SHOP_ITEMS = [
  { id: 1, tab: "featured", name: "Starter Pack", desc: "500C + 200 Crystals + 50 Energy", price: 0.99, icon: "S", color: "#9B59B6", tag: "One-time" },
  { id: 2, tab: "featured", name: "Hero Bundle", desc: "10 Hero Contracts + 2000 Crystals", price: 4.99, icon: "H", color: "#D4AF37", tag: "Best Value" },
  { id: 3, tab: "crystals", name: "Small Crystal Pack", desc: "500 Crystals", price: 0.99, icon: "X", color: "#00C2FF", tag: null },
  { id: 4, tab: "crystals", name: "Crystal Bundle", desc: "2,000 Crystals", price: 3.99, icon: "X", color: "#00C2FF", tag: "Popular" },
  { id: 5, tab: "crystals", name: "Crystal Vault", desc: "6,000 Crystals + 500 bonus", price: 9.99, icon: "X", color: "#00C2FF", tag: "Best Value" },
  { id: 6, tab: "energy", name: "Energy Flask", desc: "300 Energy", price: 0.99, icon: "E", color: "#FF6B35", tag: null },
  { id: 7, tab: "energy", name: "Energy Reserve", desc: "1,500 Energy", price: 3.99, icon: "E", color: "#FF6B35", tag: "Popular" },
  { id: 8, tab: "heroes", name: "Hero Contract x5", desc: "5 guaranteed pulls", price: 4.99, icon: "H", color: "#D4AF37", tag: null },
  { id: 9, tab: "heroes", name: "Legendary Contract", desc: "1 guaranteed Legendary", price: 9.99, icon: "L", color: "#D4AF37", tag: "Premium" },
  { id: 10, tab: "cosmetics", name: "Volcanic Skin", desc: "Colony biome: lava theme", price: 2.99, icon: "V", color: "#FF5252", tag: null },
  { id: 11, tab: "cosmetics", name: "Crystal Skin", desc: "Colony biome: crystal theme", price: 2.99, icon: "C", color: "#00C2FF", tag: null },
  { id: 12, tab: "featured", name: "Monthly Chronicle", desc: "Daily rewards for 30 days + exclusive hero", price: 9.99, icon: "P", color: "#E91E8C", tag: "Subscription" },
] as const;

export function ShopScreen({ onClose }: { onClose: () => void }) {
  const { state } = useGame();
  const [tab, setTab] = useState<typeof SHOP_TABS[number]>("featured");
  const [purchasedId, setPurchasedId] = useState<number | null>(null);

  const items = SHOP_ITEMS.filter(i => i.tab === tab || tab === "featured" && i.tab === "featured");

  const handleBuy = async (item: typeof SHOP_ITEMS[number]) => {
    haptic("heavy");
    setPurchasedId(item.id);
    // In production this would go through a payment processor
    setTimeout(() => setPurchasedId(null), 2000);
  };

  return (
    <div className="fixed inset-0 z-[100] flex flex-col" style={{ background: G.bg }}>
      <div className="flex items-center justify-between px-4 py-4" style={{ borderBottom: `1px solid ${G.border}` }}>
        <div>
          <h3 className="font-bold" style={{ color: G.text }}>Shop</h3>
          <p className="text-xs" style={{ color: G.muted }}>
            {formatNumber(state.resources?.crystals ?? 0)} Crystals · {formatNumber(state.resources?.amber ?? 0)} Amber
          </p>
        </div>
        <button onClick={onClose} className="pressable" style={{ color: G.muted }}><X size={20} /></button>
      </div>

      <div className="flex gap-1.5 px-4 py-3 overflow-x-auto scroll-hide">
        {SHOP_TABS.map(t => (
          <button key={t} onClick={() => { haptic(); setTab(t); }}
            className="pressable whitespace-nowrap rounded-xl px-3 py-1.5 text-xs font-semibold capitalize"
            style={{ background: tab === t ? `${G.gold}22` : "rgba(255,255,255,.04)",
              border: tab === t ? `1px solid ${G.gold}55` : `1px solid ${G.border}`,
              color: tab === t ? G.gold : G.muted }}>
            {t}
          </button>
        ))}
      </div>

      <div className="flex-1 overflow-y-auto scroll-hide px-4 pb-4 space-y-3">
        {items.map(item => (
          <motion.div key={item.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
            className="glass rounded-xl p-4" style={{ border: `1px solid ${G.border}` }}>
            <div className="flex items-start gap-3">
              <div className="rounded-xl flex items-center justify-center flex-shrink-0 font-bold text-lg"
                style={{ width: 52, height: 52, background: `${item.color}22`, color: item.color }}>
                {item.icon}
              </div>
              <div className="flex-1">
                <div className="flex items-center justify-between mb-0.5">
                  <span className="text-sm font-bold" style={{ color: G.text }}>{item.name}</span>
                  {item.tag && (
                    <span className="text-xs px-2 py-0.5 rounded-full font-semibold"
                      style={{ background: `${G.gold}22`, color: G.gold }}>{item.tag}</span>
                  )}
                </div>
                <p className="text-xs" style={{ color: G.muted }}>{item.desc}</p>
              </div>
            </div>
            <div className="flex items-center justify-between mt-3">
              <span className="text-lg font-black" style={{ color: G.text }}>${item.price}</span>
              <button onClick={() => handleBuy(item)}
                className="pressable px-4 py-2 rounded-xl text-sm font-bold"
                style={{ background: purchasedId === item.id ? G.success : "linear-gradient(135deg,#B8963E,#FFD700)",
                  color: purchasedId === item.id ? "#fff" : "#0B1020",
                  transition: "all .3s ease" }}>
                {purchasedId === item.id ? "Purchased!" : "Buy"}
              </button>
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );
}
