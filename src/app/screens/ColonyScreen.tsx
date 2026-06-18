import { useState } from "react";
import { motion } from "motion/react";
import { ChevronRight, ChevronUp, Info } from "lucide-react";
import { G } from "@/lib/constants";
import { GoldBtn } from "@/app/components/ui/GoldBtn";
import { ProgressBar } from "@/app/components/ui/ProgressBar";
import { RarityBadge } from "@/app/components/ui/RarityBadge";
import { SectionHeader } from "@/app/components/ui/GameUI";
import { BUILDINGS, HEROES } from "@/lib/gameData";
import type { Building } from "@/types";

function ColonySVG({ onBuildingClick }: { onBuildingClick: (b: Building) => void }) {
  return (
    <svg viewBox="0 0 358 420" style={{ width: "100%", height: "100%", display: "block" }}>
      <defs>
        <radialGradient id="hq-glow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#00C2FF" stopOpacity=".25" />
          <stop offset="100%" stopColor="#00C2FF" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="barracks-glow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#FF5252" stopOpacity=".25" />
          <stop offset="100%" stopColor="#FF5252" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="workshop-glow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#4CAF50" stopOpacity=".25" />
          <stop offset="100%" stopColor="#4CAF50" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="lab-glow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#9B59B6" stopOpacity=".25" />
          <stop offset="100%" stopColor="#9B59B6" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="warehouse-glow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#D4AF37" stopOpacity=".25" />
          <stop offset="100%" stopColor="#D4AF37" stopOpacity="0" />
        </radialGradient>
      </defs>

      <rect width="358" height="420" fill="none" />

      <ellipse cx="179" cy="210" rx="160" ry="190" fill="rgba(21,27,47,.4)" stroke="rgba(0,194,255,.12)" strokeWidth="1" />
      <ellipse cx="179" cy="210" rx="130" ry="160" fill="none" stroke="rgba(0,194,255,.08)" strokeWidth="1" strokeDasharray="4 6" />
      <ellipse cx="179" cy="210" rx="100" ry="130" fill="none" stroke="rgba(255,255,255,.05)" strokeWidth="1" />

      <line x1="179" y1="30" x2="179" y2="390" stroke="rgba(0,194,255,.08)" strokeWidth="1" />
      <line x1="50" y1="210" x2="308" y2="210" stroke="rgba(0,194,255,.08)" strokeWidth="1" />

      <path d="M 179,210 L 130,80" stroke="rgba(255,255,255,.08)" strokeWidth="2" />
      <path d="M 179,210 L 240,100" stroke="rgba(255,255,255,.08)" strokeWidth="2" />
      <path d="M 179,210 L 100,280" stroke="rgba(255,255,255,.08)" strokeWidth="2" />
      <path d="M 179,210 L 260,280" stroke="rgba(255,255,255,.08)" strokeWidth="2" />
      <path d="M 179,210 L 179,350" stroke="rgba(255,255,255,.08)" strokeWidth="2" />

      <circle cx="130" cy="80" r="18" fill="rgba(0,194,255,.1)" stroke="rgba(0,194,255,.3)" strokeWidth="1" />
      <circle cx="130" cy="80" r="28" fill="url(#hq-glow)" />
      <g onClick={() => onBuildingClick(BUILDINGS[0])} className="pressable">
        <rect x="112" y="62" width="36" height="36" rx="8" fill="rgba(26,47,74,.9)" stroke="rgba(0,194,255,.4)" strokeWidth="1.5" />
        <text x="130" y="85" textAnchor="middle" fill="#00C2FF" fontSize="16" fontWeight="700">H</text>
      </g>

      <circle cx="240" cy="100" r="18" fill="rgba(255,82,82,.1)" stroke="rgba(255,82,82,.3)" strokeWidth="1" />
      <circle cx="240" cy="100" r="28" fill="url(#barracks-glow)" />
      <g onClick={() => onBuildingClick(BUILDINGS[1])} className="pressable">
        <rect x="222" y="82" width="36" height="36" rx="8" fill="rgba(58,26,26,.9)" stroke="rgba(255,82,82,.4)" strokeWidth="1.5" />
        <text x="240" y="105" textAnchor="middle" fill="#FF5252" fontSize="16" fontWeight="700">B</text>
      </g>

      <circle cx="100" cy="280" r="18" fill="rgba(76,175,80,.1)" stroke="rgba(76,175,80,.3)" strokeWidth="1" />
      <circle cx="100" cy="280" r="28" fill="url(#workshop-glow)" />
      <g onClick={() => onBuildingClick(BUILDINGS[2])} className="pressable">
        <rect x="82" y="262" width="36" height="36" rx="8" fill="rgba(18,34,21,.9)" stroke="rgba(76,175,80,.4)" strokeWidth="1.5" />
        <text x="100" y="285" textAnchor="middle" fill="#4CAF50" fontSize="16" fontWeight="700">W</text>
      </g>

      <circle cx="260" cy="280" r="18" fill="rgba(155,89,182,.1)" stroke="rgba(155,89,182,.3)" strokeWidth="1" />
      <circle cx="260" cy="280" r="28" fill="url(#lab-glow)" />
      <g onClick={() => onBuildingClick(BUILDINGS[3])} className="pressable">
        <rect x="242" y="262" width="36" height="36" rx="8" fill="rgba(26,16,40,.9)" stroke="rgba(155,89,182,.4)" strokeWidth="1.5" />
        <text x="260" y="285" textAnchor="middle" fill="#9B59B6" fontSize="16" fontWeight="700">L</text>
      </g>

      <circle cx="179" cy="350" r="18" fill="rgba(212,175,55,.1)" stroke="rgba(212,175,55,.3)" strokeWidth="1" />
      <circle cx="179" cy="350" r="28" fill="url(#warehouse-glow)" />
      <g onClick={() => onBuildingClick(BUILDINGS[4])} className="pressable">
        <rect x="161" y="332" width="36" height="36" rx="8" fill="rgba(42,31,10,.9)" stroke="rgba(212,175,55,.4)" strokeWidth="1.5" />
        <text x="179" y="355" textAnchor="middle" fill="#D4AF37" fontSize="16" fontWeight="700">S</text>
      </g>

      <circle cx="179" cy="210" r="8" fill="rgba(212,175,55,.5)" className="a-glow" />
      <circle cx="179" cy="210" r="40" fill="none" stroke="rgba(212,175,55,.15)" strokeWidth="1" strokeDasharray="2 4" className="a-spin-slow" />

      <text x="179" y="405" textAnchor="middle" fill="#7A8299" fontSize="10" fontWeight="600">NADRA PRIME — DEPTH 3</text>
    </svg>
  );
}

export function BuildingModal({ building, onClose }: { building: Building; onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-[100] flex items-end justify-center" style={{ background: "rgba(0,0,0,.6)" }} onClick={onClose}>
      <motion.div
        initial={{ y: 100, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 100, opacity: 0 }}
        className="glass w-full rounded-t-2xl p-5"
        style={{ maxWidth: 420, maxHeight: "70vh" }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <div
              className="flex items-center justify-center rounded-xl"
              style={{ width: 44, height: 44, background: building.color, color: "#fff" }}
            >
              {building.icon}
            </div>
            <div>
              <h3 className="text-base font-bold" style={{ color: G.text }}>{building.name}</h3>
              <p className="text-xs" style={{ color: G.muted }}>Level {building.level}</p>
            </div>
          </div>
          <button onClick={onClose} className="pressable" style={{ color: G.muted }}>
            <Info size={20} />
          </button>
        </div>

        <p className="text-sm mb-4" style={{ color: G.muted }}>{building.desc}</p>

        <div className="glass-dark rounded-xl p-4 mb-4">
          <div className="flex items-center gap-2 mb-2">
            <ChevronUp size={16} style={{ color: G.gold }} />
            <span className="text-sm font-semibold" style={{ color: G.text }}>Upgrade</span>
          </div>
          <div className="flex items-center gap-3 mb-3">
            <div className="flex items-center gap-1">
              <span className="text-xs" style={{ color: G.gold }}>C</span>
              <span className="text-xs font-semibold" style={{ color: G.text }}>{building.upgradeGold}</span>
            </div>
            <div className="flex items-center gap-1">
              <span className="text-xs" style={{ color: G.info }}>E</span>
              <span className="text-xs font-semibold" style={{ color: G.text }}>{building.upgradeCarb}</span>
            </div>
          </div>
          <div className="flex items-center gap-2 text-xs" style={{ color: G.muted }}>
            <span className="font-medium">Current:</span>
            <span>{building.production}</span>
          </div>
          <div className="flex items-center gap-2 text-xs mt-1" style={{ color: G.success }}>
            <span className="font-medium">Next:</span>
            <span>
              {building.production.replace(/\d+/, (m) => String(Math.floor(parseInt(m) * 1.3)))}
            </span>
          </div>
        </div>

        <GoldBtn size="lg" onClick={() => {}}>
          Upgrade to Level {building.level + 1}
        </GoldBtn>
      </motion.div>
    </div>
  );
}

export default function ColonyScreen({ onBuildingClick, onGacha }: { onBuildingClick: (b: Building) => void; onGacha: () => void }) {
  const [activeHero, setActiveHero] = useState(0);
  const hero = HEROES[activeHero];

  return (
    <div className="flex flex-col h-full" style={{ background: G.bg, paddingTop: 52, paddingBottom: 68 }}>
      <div className="flex-1 overflow-y-auto scroll-hide px-4 py-4">
        <div className="flex items-center gap-3 mb-4">
          <div className="flex-1">
            <h2 className="text-lg font-bold" style={{ color: G.text }}>NADRA Prime</h2>
            <p className="text-xs" style={{ color: G.muted }}>Colony Level 7 — Depth 3</p>
          </div>
          <div className="flex items-center gap-1">
            <span className="text-xs font-semibold" style={{ color: G.gold }}>48,200</span>
            <span className="text-xs" style={{ color: G.muted }}>C</span>
          </div>
        </div>

        <div className="rounded-2xl overflow-hidden mb-5" style={{ height: 280, background: "rgba(21,27,47,.5)" }}>
          <ColonySVG onBuildingClick={onBuildingClick} />
        </div>

        <SectionHeader title="Buildings" />
        <div className="flex flex-col gap-2 mb-5">
          {BUILDINGS.map((b) => (
            <button
              key={b.id}
              onClick={() => onBuildingClick(b)}
              className="pressable flex items-center gap-3 rounded-xl p-3 w-full text-left"
              style={{ background: G.card, border: `1px solid ${G.border}` }}
            >
              <div className="flex items-center justify-center rounded-xl" style={{ width: 40, height: 40, background: b.color, color: "#fff" }}>
                {b.icon}
              </div>
              <div className="flex-1">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold" style={{ color: G.text }}>{b.name}</span>
                  <span className="text-xs font-bold" style={{ color: G.gold }}>Lv.{b.level}</span>
                </div>
                <div className="flex items-center gap-2 mt-1">
                  <span className="text-xs" style={{ color: G.muted }}>{b.production}</span>
                </div>
              </div>
              <ChevronRight size={16} style={{ color: G.muted }} />
            </button>
          ))}
        </div>

        <SectionHeader title="Active Hero" action="All Heroes" onAction={onGacha} />
        <div className="rounded-xl overflow-hidden mb-4" style={{ background: hero.bg, border: `1px solid ${G.border}` }}>
          <div className="flex items-center gap-3 p-4">
            <div className="rounded-xl flex items-center justify-center" style={{ width: 48, height: 48, background: hero.color, color: "#fff", fontWeight: 700, fontSize: 20 }}>
              {hero.name[0]}
            </div>
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-1">
                <span className="text-sm font-bold" style={{ color: G.text }}>{hero.name}</span>
                <RarityBadge rarity={hero.rarity} />
              </div>
              <div className="flex items-center gap-2 text-xs" style={{ color: G.muted }}>
                <span>{hero.profession}</span>
                <span>Lv.{hero.level}</span>
                <span>{hero.power} PWR</span>
              </div>
            </div>
          </div>
          <div className="px-4 pb-4">
            <div className="flex items-center justify-between text-xs mb-1">
              <span style={{ color: G.muted }}>Energy</span>
              <span style={{ color: G.text }}>85/100</span>
            </div>
            <ProgressBar value={85} max={100} color={hero.color} />
          </div>
        </div>

        <div className="flex gap-2">
          {HEROES.slice(0, 4).map((h, i) => (
            <button
              key={h.id}
              onClick={() => setActiveHero(i)}
              className="pressable flex-1 rounded-xl p-2 text-center"
              style={{
                background: activeHero === i ? `${h.color}22` : G.card,
                border: activeHero === i ? `1px solid ${h.color}55` : `1px solid ${G.border}`,
              }}
            >
              <div className="rounded-lg flex items-center justify-center mx-auto mb-1" style={{ width: 32, height: 32, background: h.color, color: "#fff", fontWeight: 700, fontSize: 14 }}>
                {h.name[0]}
              </div>
              <span className="text-xs font-medium" style={{ color: G.text }}>{h.name}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
