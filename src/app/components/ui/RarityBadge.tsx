import { RARITY_MAP } from "@/lib/constants";

export function RarityBadge({ rarity }: { rarity: string }) {
  const [color, label] = RARITY_MAP[rarity] || ["#7A8299", rarity.toUpperCase()];
  return (
    <span
      className="a-badge-pop"
      style={{
        fontSize: 9,
        fontWeight: 700,
        letterSpacing: ".06em",
        color,
        background: `${color}22`,
        border: `1px solid ${color}55`,
        borderRadius: 4,
        padding: "1px 5px",
      }}
    >
      {label}
    </span>
  );
}
