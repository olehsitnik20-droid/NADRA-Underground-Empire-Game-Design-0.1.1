export const G = {
  bg: "#0B1020",
  bg2: "#151B2F",
  card: "rgba(21,27,47,.9)",
  border: "rgba(255,255,255,.1)",
  gold: "#D4AF37",
  goldHi: "#FFD700",
  success: "#4CAF50",
  danger: "#FF5252",
  info: "#00C2FF",
  purple: "#9B59B6",
  pink: "#E91E8C",
  text: "#E8ECF4",
  muted: "#7A8299",
} as const;

export const RARITY_COLORS: Record<string, string> = {
  legendary: "#D4AF37",
  epic: "#9B59B6",
  rare: "#00C2FF",
  common: "#7A8299",
};

export const RARITY_LABELS: Record<string, string> = {
  legendary: "LEGENDARY",
  epic: "EPIC",
  rare: "RARE",
  common: "COMMON",
};

export const FACTION_TIER_COLORS: Record<string, string> = {
  hostile: "#FF5252",
  wary: "#FF9800",
  neutral: "#7A8299",
  trusted: "#4CAF50",
  bound: "#D4AF37",
};

export const FACTION_TIER_LABELS: Record<string, string> = {
  hostile: "Hostile",
  wary: "Wary",
  neutral: "Neutral",
  trusted: "Trusted",
  bound: "Bound",
};

export function formatNumber(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 10_000) return `${(n / 1_000).toFixed(1)}K`;
  return n.toLocaleString();
}

export function timeLeft(targetIso: string): string {
  const diff = new Date(targetIso).getTime() - Date.now();
  if (diff <= 0) return "Ready!";
  const h = Math.floor(diff / 3_600_000);
  const m = Math.floor((diff % 3_600_000) / 60_000);
  const s = Math.floor((diff % 60_000) / 1000);
  if (h > 0) return `${h}h ${m}m`;
  if (m > 0) return `${m}m ${s}s`;
  return `${s}s`;
}
