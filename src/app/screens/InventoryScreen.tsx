import { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { X, Package, Star, Gem, Sword, Trash2 } from "lucide-react";
import { G, formatNumber } from "@/lib/constants";
import { SectionHeader, EmptyState, RarityBadge, Card } from "@/app/components/ui/GameUI";
import { useGame } from "@/context/GameContext";
import { haptic } from "@/lib/telegram";

const ITEM_TYPE_ICONS: Record<string, string> = {
  resource: "C",
  equipment: "E",
  shard: "S",
  relic: "R",
  cosmetic: "K",
};

const ITEM_TYPE_COLORS: Record<string, string> = {
  resource: "#D4AF37",
  equipment: "#FF6B35",
  shard: "#00C2FF",
  relic: "#9B59B6",
  cosmetic: "#E91E8C",
};

export function InventoryScreen({ onClose }: { onClose: () => void }) {
  const { state } = useGame();
  const [filter, setFilter] = useState("all");

  const types = ["all", "resource", "equipment", "shard", "relic", "cosmetic"];
  const filtered = filter === "all" ? state.inventory : state.inventory.filter(i => i.item_type === filter);

  return (
    <div className="fixed inset-0 z-[100] flex flex-col" style={{ background: G.bg }}>
      <div className="flex items-center justify-between px-4 py-4" style={{ borderBottom: `1px solid ${G.border}` }}>
        <div>
          <h3 className="font-bold" style={{ color: G.text }}>Inventory</h3>
          <p className="text-xs" style={{ color: G.muted }}>{state.inventory.length} items</p>
        </div>
        <button onClick={onClose} className="pressable" style={{ color: G.muted }}><X size={20} /></button>
      </div>

      <div className="flex gap-1.5 px-4 py-3 overflow-x-auto scroll-hide">
        {types.map(t => (
          <button key={t} onClick={() => { haptic(); setFilter(t); }}
            className="pressable whitespace-nowrap rounded-xl px-3 py-1.5 text-xs font-semibold capitalize"
            style={{ background: filter === t ? `${G.gold}22` : "rgba(255,255,255,.04)",
              border: filter === t ? `1px solid ${G.gold}55` : `1px solid ${G.border}`,
              color: filter === t ? G.gold : G.muted }}>
            {t}
          </button>
        ))}
      </div>

      <div className="flex-1 overflow-y-auto scroll-hide px-4 pb-4">
        {filtered.length === 0 ? (
          <EmptyState icon={<Package size={32} />} title="No items here" subtitle="Complete expeditions to find loot" />
        ) : (
          <div className="grid grid-cols-2 gap-2">
            {filtered.map(item => {
              const typeColor = ITEM_TYPE_COLORS[item.item_type] ?? G.muted;
              const typeIcon = ITEM_TYPE_ICONS[item.item_type] ?? "?";
              return (
                <motion.div key={item.id} initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }}
                  className="pressable rounded-xl p-3 flex flex-col gap-2"
                  style={{ background: G.card, border: `1px solid ${G.border}` }}
                  onClick={() => haptic()}>
                  <div className="flex items-start justify-between">
                    <div className="rounded-lg flex items-center justify-center font-bold text-sm"
                      style={{ width: 40, height: 40, background: `${typeColor}22`, color: typeColor }}>
                      {typeIcon}
                    </div>
                    <RarityBadge rarity={item.rarity} />
                  </div>
                  <div>
                    <p className="text-xs font-bold leading-tight" style={{ color: G.text }}>{item.item_name}</p>
                    <p className="text-xs mt-0.5" style={{ color: G.muted }}>×{item.quantity}</p>
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
