export function ProgressBar({
  value,
  max,
  color = "#D4AF37",
  height = 6,
  glow = true,
}: {
  value: number;
  max: number;
  color?: string;
  height?: number;
  glow?: boolean;
}) {
  const pct = Math.min(100, (value / max) * 100);
  return (
    <div
      style={{
        height,
        background: "rgba(255,255,255,.08)",
        borderRadius: height,
        overflow: "hidden",
      }}
    >
      <div
        style={{
          width: `${pct}%`,
          height: "100%",
          background: color,
          borderRadius: height,
          boxShadow: glow ? `0 0 8px ${color}88` : "none",
          transition: "width .6s ease",
        }}
      />
    </div>
  );
}
