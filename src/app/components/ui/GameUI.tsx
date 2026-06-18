import type { ReactNode } from "react";
import { G, RARITY_COLORS, RARITY_LABELS } from "@/lib/constants";
import { ChevronRight } from "lucide-react";

export function GoldBtn({
  children, onClick, size = "md", variant = "gold", disabled = false, className = "",
}: {
  children: ReactNode; onClick?: () => void; size?: "sm" | "md" | "lg";
  variant?: "gold" | "outline" | "danger" | "ghost" | "info"; disabled?: boolean; className?: string;
}) {
  const sz = size === "sm" ? "px-3 py-1.5 text-xs" : size === "lg" ? "px-5 py-3 text-sm" : "px-4 py-2.5 text-sm";
  const styles: Record<string, React.CSSProperties> = {
    gold: { background: "linear-gradient(135deg,#B8963E,#FFD700,#B8963E)", color: "#0B1020", boxShadow: "0 4px 15px rgba(212,175,55,.35)" },
    outline: { background: "transparent", border: `1.5px solid ${G.gold}`, color: G.gold },
    danger: { background: "linear-gradient(135deg,#C0392B,#FF5252)", color: "#fff", boxShadow: "0 4px 15px rgba(255,82,82,.3)" },
    ghost: { background: "rgba(255,255,255,.06)", color: G.text, border: `1px solid rgba(255,255,255,.1)` },
    info: { background: "rgba(0,194,255,.15)", color: G.info, border: `1px solid rgba(0,194,255,.3)` },
  };
  return (
    <button onClick={onClick} disabled={disabled}
      className={`${sz} rounded-xl font-semibold pressable select-none transition-all w-full ${className}`}
      style={{ ...styles[variant], opacity: disabled ? 0.45 : 1 }}>
      {children}
    </button>
  );
}

export function ProgressBar({ value, max, color = G.gold, height = 6, glow = true }: {
  value: number; max: number; color?: string; height?: number; glow?: boolean;
}) {
  const pct = Math.min(100, max > 0 ? (value / max) * 100 : 0);
  return (
    <div style={{ height, background: "rgba(255,255,255,.08)", borderRadius: height, overflow: "hidden" }}>
      <div style={{ width: `${pct}%`, height: "100%", background: color, borderRadius: height,
        boxShadow: glow ? `0 0 8px ${color}88` : "none", transition: "width .6s ease" }} />
    </div>
  );
}

export function RarityBadge({ rarity }: { rarity: string }) {
  const color = RARITY_COLORS[rarity] ?? G.muted;
  const label = RARITY_LABELS[rarity] ?? rarity.toUpperCase();
  return (
    <span className="a-badge-pop" style={{ fontSize: 9, fontWeight: 700, letterSpacing: ".06em",
      color, background: `${color}22`, border: `1px solid ${color}55`, borderRadius: 4, padding: "1px 5px" }}>
      {label}
    </span>
  );
}

export function ResourcePill({ icon, value, color, onClick }: { icon: ReactNode; value: string; color: string; onClick?: () => void }) {
  return (
    <button onClick={onClick} className="flex items-center gap-1.5 pressable"
      style={{ background: "rgba(11,16,32,.8)", border: `1px solid ${color}44`, borderRadius: 20, padding: "4px 10px", boxShadow: `0 0 8px ${color}22` }}>
      <span style={{ color }}>{icon}</span>
      <span style={{ color: G.text, fontSize: 12, fontWeight: 700 }}>{value}</span>
    </button>
  );
}

export function SectionHeader({ title, action, onAction }: { title: string; action?: string; onAction?: () => void }) {
  return (
    <div className="flex items-center justify-between mb-3">
      <h3 style={{ color: G.text, fontWeight: 700, fontSize: 15 }}>{title}</h3>
      {action && (
        <button onClick={onAction} style={{ color: G.gold, fontSize: 12, fontWeight: 600 }}
          className="pressable flex items-center gap-1">{action}<ChevronRight size={12} /></button>
      )}
    </div>
  );
}

export function StatRow({ label, value, icon, color = G.muted }: { label: string; value: string; icon?: ReactNode; color?: string }) {
  return (
    <div className="flex items-center justify-between py-2" style={{ borderBottom: "1px solid rgba(255,255,255,.06)" }}>
      <span style={{ color: G.muted, fontSize: 12, fontWeight: 500 }} className="flex items-center gap-1.5">
        {icon}<span>{label}</span>
      </span>
      <span style={{ color, fontWeight: 700, fontSize: 13 }}>{value}</span>
    </div>
  );
}

export function Card({ children, className = "", style = {} }: { children: ReactNode; className?: string; style?: React.CSSProperties }) {
  return (
    <div className={`glass rounded-xl p-4 ${className}`} style={{ border: `1px solid ${G.border}`, ...style }}>
      {children}
    </div>
  );
}

export function Spinner() {
  return (
    <div className="flex items-center justify-center py-8">
      <div className="a-spin-slow" style={{ width: 32, height: 32, borderRadius: "50%", border: "2px solid rgba(0,194,255,.2)", borderTopColor: G.info }} />
    </div>
  );
}

export function EmptyState({ icon, title, subtitle }: { icon: ReactNode; title: string; subtitle?: string }) {
  return (
    <div className="flex flex-col items-center gap-3 py-12 text-center px-4">
      <div style={{ color: G.muted, opacity: 0.5 }}>{icon}</div>
      <p className="text-sm font-semibold" style={{ color: G.text }}>{title}</p>
      {subtitle && <p className="text-xs" style={{ color: G.muted }}>{subtitle}</p>}
    </div>
  );
}

export function Toast({ message, type = "info" }: { message: string; type?: "info" | "success" | "error" }) {
  const color = type === "success" ? G.success : type === "error" ? G.danger : G.info;
  return (
    <div className="fixed top-16 left-4 right-4 z-[200] flex items-center gap-3 rounded-xl px-4 py-3 a-slide-up"
      style={{ background: "rgba(11,16,32,.95)", border: `1px solid ${color}55`, boxShadow: `0 0 20px ${color}33` }}>
      <div style={{ width: 8, height: 8, borderRadius: "50%", background: color, boxShadow: `0 0 6px ${color}` }} />
      <span className="text-sm font-medium" style={{ color: G.text }}>{message}</span>
    </div>
  );
}
