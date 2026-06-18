import { G } from "@/lib/constants";

export function GoldBtn({
  children,
  onClick,
  size = "md",
  variant = "gold",
  disabled = false,
}: {
  children: React.ReactNode;
  onClick?: () => void;
  size?: "sm" | "md" | "lg";
  variant?: "gold" | "outline" | "danger" | "ghost";
  disabled?: boolean;
}) {
  const sz =
    size === "sm"
      ? "px-3 py-1.5 text-xs"
      : size === "lg"
      ? "px-6 py-3.5 text-base"
      : "px-4 py-2.5 text-sm";
  const v =
    variant === "gold"
      ? `background:linear-gradient(135deg,#B8963E,#FFD700,#B8963E);color:#0B1020;box-shadow:0 4px 15px rgba(212,175,55,.35)`
      : variant === "outline"
      ? `background:transparent;border:1.5px solid ${G.gold};color:${G.gold}`
      : variant === "danger"
      ? `background:linear-gradient(135deg,#C0392B,#FF5252);color:#fff;box-shadow:0 4px 15px rgba(255,82,82,.3)`
      : `background:rgba(255,255,255,.06);color:${G.text};border:1px solid rgba(255,255,255,.1)`;
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`${sz} rounded-xl font-semibold pressable select-none transition-all`}
      style={{ ...parseStyle(v), opacity: disabled ? 0.45 : 1 }}
    >
      {children}
    </button>
  );
}

function parseStyle(s: string): React.CSSProperties {
  const obj: Record<string, string> = {};
  s.split(";").forEach((p) => {
    const [k, v] = p.split(":");
    if (k && v) obj[k.trim()] = v.trim();
  });
  return obj as React.CSSProperties;
}
