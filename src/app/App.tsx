import { useState, useEffect } from "react";
import { AnimatePresence } from "motion/react";
import type { Tab, ModalT } from "@/types";
import { initTelegram } from "@/lib/telegram";
import { useGame } from "@/context/GameContext";

import { TopHUD, BottomNav } from "@/app/components/layout/Navigation";
import LoadingScreen from "@/app/screens/LoadingScreen";
import OnboardingScreen from "@/app/screens/OnboardingScreen";
import MineScreen from "@/app/screens/MineScreen";
import MapScreen from "@/app/screens/MapScreen";
import HeroesScreen from "@/app/screens/HeroesScreen";
import FactionsScreen from "@/app/screens/FactionsScreen";
import ProfileScreen from "@/app/screens/ProfileScreen";
import { ShopScreen } from "@/app/screens/ShopScreen";
import { DailyRewardModal } from "@/app/screens/DailyRewardModal";
import { InventoryScreen } from "@/app/screens/InventoryScreen";
import { SettingsScreen } from "@/app/screens/SettingsScreen";

const GAME_CSS = `
  @keyframes glow-pulse{0%,100%{opacity:.6;filter:brightness(.9)}50%{opacity:1;filter:brightness(1.4)}}
  @keyframes float{0%,100%{transform:translateY(0)}50%{transform:translateY(-5px)}}
  @keyframes scan-line{0%{top:-4px}100%{top:100%}}
  @keyframes shimmer{0%{background-position:-400px 0}100%{background-position:400px 0}}
  @keyframes spin-slow{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}
  @keyframes counter-spin{from{transform:rotate(0deg)}to{transform:rotate(-360deg)}}
  @keyframes portal-pulse{0%,100%{transform:scale(1);opacity:.7}50%{transform:scale(1.08);opacity:1}}
  @keyframes badge-pop{0%{transform:scale(0)}70%{transform:scale(1.2)}100%{transform:scale(1)}}
  @keyframes slide-up-in{from{transform:translateY(30px);opacity:0}to{transform:translateY(0);opacity:1}}
  @keyframes particle-rise{0%{transform:translateY(0) scale(1);opacity:.8}100%{transform:translateY(-90px) scale(0);opacity:0}}

  .a-glow{animation:glow-pulse 2.2s ease-in-out infinite}
  .a-float{animation:float 3s ease-in-out infinite}
  .a-spin-slow{animation:spin-slow 18s linear infinite}
  .a-counter-spin{animation:counter-spin 12s linear infinite}
  .a-portal-pulse{animation:portal-pulse 2.4s ease-in-out infinite}
  .a-badge-pop{animation:badge-pop .4s cubic-bezier(.36,.07,.19,.97) both}
  .a-slide-up{animation:slide-up-in .35s ease-out both}

  .scroll-hide::-webkit-scrollbar{display:none}
  .scroll-hide{scrollbar-width:none;-ms-overflow-style:none}

  .rarity-legendary{border:1.5px solid #D4AF37;box-shadow:0 0 14px rgba(212,175,55,.4),inset 0 0 20px rgba(212,175,55,.07)}
  .rarity-epic{border:1.5px solid #9B59B6;box-shadow:0 0 10px rgba(155,89,182,.35)}
  .rarity-rare{border:1.5px solid #00C2FF;box-shadow:0 0 10px rgba(0,194,255,.3)}
  .rarity-common{border:1.5px solid rgba(255,255,255,.15)}

  .gold-text{background:linear-gradient(135deg,#B8963E 0%,#FFD700 45%,#D4AF37 55%,#FFD700 100%);-webkit-background-clip:text;-webkit-text-fill-color:transparent;background-clip:text}
  .neon-blue{color:#00C2FF;text-shadow:0 0 10px rgba(0,194,255,.6)}

  .glass{background:rgba(21,27,47,.85);border:1px solid rgba(255,255,255,.1);backdrop-filter:blur(12px)}
  .glass-dark{background:rgba(11,16,32,.9);border:1px solid rgba(255,255,255,.08);backdrop-filter:blur(16px)}

  .pressable{transition:transform .12s ease,opacity .12s ease;cursor:pointer}
  .pressable:active{transform:scale(.96);opacity:.85}

  .scan-overlay{pointer-events:none;position:absolute;left:0;right:0;height:3px;
    background:linear-gradient(90deg,transparent,rgba(0,194,255,.4),transparent);animation:scan-line 3s linear infinite}

  .grid-bg{
    background-image:linear-gradient(rgba(0,194,255,.04) 1px,transparent 1px),
      linear-gradient(90deg,rgba(0,194,255,.04) 1px,transparent 1px);
    background-size:28px 28px}
`;

function GameApp() {
  const { state } = useGame();
  const [tab, setTab] = useState<Tab>("mine");
  const [modal, setModal] = useState<ModalT>(null);
  const [showOnboarding, setShowOnboarding] = useState(false);

  useEffect(() => {
    if (state.initialized && state.player && state.player.archetype === "builder" && !state.player.colony_name.includes("Colony")) {
      // Already onboarded
    }
  }, [state.initialized]);

  const closeModal = () => setModal(null);

  if (!state.initialized) {
    return <LoadingScreen onComplete={() => {}} />;
  }

  if (showOnboarding) {
    return <OnboardingScreen onComplete={() => setShowOnboarding(false)} />;
  }

  return (
    <div className="h-full relative overflow-hidden" style={{ background: "#0B1020" }}>
      <TopHUD onShop={() => setModal("shop")} onDaily={() => setModal("daily")} />

      <div className="h-full" style={{ paddingTop: 52, paddingBottom: 68 }}>
        {tab === "mine"     && <MineScreen onShop={() => setModal("shop")} onGacha={() => setModal("gacha")} />}
        {tab === "map"      && <MapScreen />}
        {tab === "heroes"   && <HeroesScreen />}
        {tab === "factions" && <FactionsScreen />}
        {tab === "profile"  && <ProfileScreen onShop={() => setModal("shop")} onSettings={() => setModal("settings")} />}
      </div>

      <BottomNav active={tab} onChange={t => { setTab(t); }} />

      <AnimatePresence>
        {modal === "shop"      && <ShopScreen key="shop" onClose={closeModal} />}
        {modal === "daily"     && <DailyRewardModal key="daily" onClose={closeModal} />}
        {modal === "inventory" && <InventoryScreen key="inv" onClose={closeModal} />}
        {modal === "settings"  && <SettingsScreen key="settings" onClose={closeModal} />}
      </AnimatePresence>
    </div>
  );
}

export default function App() {
  const [appReady, setAppReady] = useState(false);

  useEffect(() => {
    initTelegram();
    setTimeout(() => setAppReady(true), 100);
  }, []);

  return (
    <div className="h-full" style={{ fontFamily: "Inter, sans-serif", WebkitFontSmoothing: "antialiased" }}>
      <style>{GAME_CSS}</style>
      <AnimatePresence mode="wait">
        {!appReady ? (
          <LoadingScreen key="boot" onComplete={() => setAppReady(true)} />
        ) : (
          <GameApp key="game" />
        )}
      </AnimatePresence>
    </div>
  );
}
