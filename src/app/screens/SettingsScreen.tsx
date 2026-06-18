import { useState } from "react";
import { motion } from "motion/react";
import { X, Bell, Volume2, Moon, Globe, Shield, Info, ChevronRight } from "lucide-react";
import { G } from "@/lib/constants";
import { useGame } from "@/context/GameContext";
import { haptic } from "@/lib/telegram";

export function SettingsScreen({ onClose }: { onClose: () => void }) {
  const { state } = useGame();
  const [notifications, setNotifications] = useState(true);
  const [sounds, setSounds] = useState(true);
  const [haptics, setHaptics] = useState(true);

  const Toggle = ({ value, onChange }: { value: boolean; onChange: () => void }) => (
    <button onClick={() => { haptic(); onChange(); }} className="pressable"
      style={{ width: 44, height: 24, borderRadius: 12, background: value ? G.gold : "rgba(255,255,255,.15)", transition: "background .2s ease", position: "relative" }}>
      <div style={{ position: "absolute", top: 2, left: value ? 22 : 2, width: 20, height: 20, borderRadius: "50%",
        background: value ? "#0B1020" : G.muted, transition: "left .2s ease" }} />
    </button>
  );

  const settingRows = [
    { icon: <Bell size={16} />, label: "Expedition Notifications", desc: "Alert when heroes return", value: notifications, onChange: () => setNotifications(v => !v) },
    { icon: <Volume2 size={16} />, label: "Sound Effects", desc: "Game audio feedback", value: sounds, onChange: () => setSounds(v => !v) },
    { icon: <Moon size={16} />, label: "Haptic Feedback", desc: "Vibration on interactions", value: haptics, onChange: () => setHaptics(v => !v) },
  ];

  const p = state.player;

  return (
    <div className="fixed inset-0 z-[100] flex flex-col" style={{ background: G.bg }}>
      <div className="flex items-center justify-between px-4 py-4" style={{ borderBottom: `1px solid ${G.border}` }}>
        <h3 className="font-bold" style={{ color: G.text }}>Settings</h3>
        <button onClick={onClose} className="pressable" style={{ color: G.muted }}><X size={20} /></button>
      </div>

      <div className="flex-1 overflow-y-auto scroll-hide px-4 py-4 space-y-6">
        {/* Account */}
        <div>
          <p className="text-xs font-semibold mb-2 uppercase tracking-wider" style={{ color: G.muted }}>Account</p>
          <div className="glass rounded-xl overflow-hidden">
            <div className="p-4 flex items-center gap-3" style={{ borderBottom: `1px solid ${G.border}` }}>
              <div className="rounded-xl flex items-center justify-center text-xl font-black"
                style={{ width: 44, height: 44, background: "rgba(0,194,255,.15)", color: G.info }}>
                {(p?.first_name?.[0] ?? "N").toUpperCase()}
              </div>
              <div>
                <p className="text-sm font-bold" style={{ color: G.text }}>{p?.first_name ?? "Overseer"}</p>
                <p className="text-xs" style={{ color: G.muted }}>
                  {p?.username ? `@${p.username}` : `ID: ${p?.telegram_id}`}
                </p>
              </div>
            </div>
            <div className="p-4 flex items-center gap-3">
              <Shield size={16} style={{ color: G.muted }} />
              <div className="flex-1">
                <p className="text-sm" style={{ color: G.text }}>Player ID</p>
                <p className="text-xs font-mono" style={{ color: G.muted }}>{p?.telegram_id ?? "—"}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Preferences */}
        <div>
          <p className="text-xs font-semibold mb-2 uppercase tracking-wider" style={{ color: G.muted }}>Preferences</p>
          <div className="glass rounded-xl overflow-hidden">
            {settingRows.map((row, i) => (
              <div key={i} className="p-4 flex items-center justify-between"
                style={{ borderBottom: i < settingRows.length - 1 ? `1px solid ${G.border}` : "none" }}>
                <div className="flex items-center gap-3">
                  <span style={{ color: G.muted }}>{row.icon}</span>
                  <div>
                    <p className="text-sm" style={{ color: G.text }}>{row.label}</p>
                    <p className="text-xs" style={{ color: G.muted }}>{row.desc}</p>
                  </div>
                </div>
                <Toggle value={row.value} onChange={row.onChange} />
              </div>
            ))}
          </div>
        </div>

        {/* About */}
        <div>
          <p className="text-xs font-semibold mb-2 uppercase tracking-wider" style={{ color: G.muted }}>About</p>
          <div className="glass rounded-xl overflow-hidden">
            {[
              { label: "Game Version", value: "0.1.0 Alpha" },
              { label: "Build", value: "2025.06.18" },
              { label: "Platform", value: "Telegram Mini App" },
            ].map((row, i, arr) => (
              <div key={i} className="p-4 flex items-center justify-between"
                style={{ borderBottom: i < arr.length - 1 ? `1px solid ${G.border}` : "none" }}>
                <span className="text-sm" style={{ color: G.muted }}>{row.label}</span>
                <span className="text-sm font-semibold" style={{ color: G.text }}>{row.value}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Colony name */}
        <div>
          <p className="text-xs font-semibold mb-2 uppercase tracking-wider" style={{ color: G.muted }}>Colony</p>
          <div className="glass rounded-xl p-4">
            <p className="text-xs mb-2" style={{ color: G.muted }}>Colony Name</p>
            <div className="rounded-xl px-4 py-3 font-semibold text-sm"
              style={{ background: "rgba(255,255,255,.06)", border: `1px solid ${G.border}`, color: G.text }}>
              {p?.colony_name ?? "—"}
            </div>
          </div>
        </div>

        <div className="pb-4">
          <p className="text-xs text-center" style={{ color: G.muted }}>
            NADRA: Underground Empire — All data saved in real-time
          </p>
        </div>
      </div>
    </div>
  );
}
