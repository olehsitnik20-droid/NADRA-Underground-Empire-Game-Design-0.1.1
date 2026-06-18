import { createContext, useContext, useEffect, useReducer, useRef, type ReactNode } from "react";
import type { GameState, Profile, Resources, Building, Worker, Hero, Expedition, FactionReputation, InventoryItem } from "@/types";
import {
  getOrCreateProfile, initProfileData, loadResources, loadBuildings,
  loadWorkers, loadHeroes, loadExpeditions, loadFactions, loadInventory, applyPassiveIncome,
} from "@/lib/api";
import { getTelegramUser, getMockTelegramUser, isTelegramContext } from "@/lib/telegram";

type Action =
  | { type: "SET_LOADING"; payload: boolean }
  | { type: "SET_INITIALIZED" }
  | { type: "SET_PLAYER"; payload: Profile }
  | { type: "SET_RESOURCES"; payload: Resources }
  | { type: "SET_BUILDINGS"; payload: Building[] }
  | { type: "SET_WORKERS"; payload: Worker[] }
  | { type: "SET_HEROES"; payload: Hero[] }
  | { type: "SET_EXPEDITIONS"; payload: Expedition[] }
  | { type: "SET_FACTIONS"; payload: FactionReputation[] }
  | { type: "SET_INVENTORY"; payload: InventoryItem[] }
  | { type: "UPDATE_RESOURCE"; payload: Partial<Resources> }
  | { type: "UPDATE_BUILDING"; payload: Building }
  | { type: "ADD_HERO"; payload: Hero }
  | { type: "ADD_EXPEDITION"; payload: Expedition }
  | { type: "UPDATE_EXPEDITION"; payload: Expedition };

const initialState: GameState = {
  player: null,
  resources: null,
  buildings: [],
  workers: [],
  heroes: [],
  expeditions: [],
  factions: [],
  inventory: [],
  loading: true,
  initialized: false,
};

function reducer(state: GameState, action: Action): GameState {
  switch (action.type) {
    case "SET_LOADING": return { ...state, loading: action.payload };
    case "SET_INITIALIZED": return { ...state, initialized: true, loading: false };
    case "SET_PLAYER": return { ...state, player: action.payload };
    case "SET_RESOURCES": return { ...state, resources: action.payload };
    case "SET_BUILDINGS": return { ...state, buildings: action.payload };
    case "SET_WORKERS": return { ...state, workers: action.payload };
    case "SET_HEROES": return { ...state, heroes: action.payload };
    case "SET_EXPEDITIONS": return { ...state, expeditions: action.payload };
    case "SET_FACTIONS": return { ...state, factions: action.payload };
    case "SET_INVENTORY": return { ...state, inventory: action.payload };
    case "UPDATE_RESOURCE":
      return state.resources ? { ...state, resources: { ...state.resources, ...action.payload } } : state;
    case "UPDATE_BUILDING":
      return { ...state, buildings: state.buildings.map(b => b.id === action.payload.id ? action.payload : b) };
    case "ADD_HERO": return { ...state, heroes: [...state.heroes, action.payload] };
    case "ADD_EXPEDITION": return { ...state, expeditions: [action.payload, ...state.expeditions] };
    case "UPDATE_EXPEDITION":
      return { ...state, expeditions: state.expeditions.map(e => e.id === action.payload.id ? action.payload : e) };
    default: return state;
  }
}

interface GameContextValue {
  state: GameState;
  dispatch: React.Dispatch<Action>;
  reload: () => Promise<void>;
}

const GameContext = createContext<GameContextValue | null>(null);

export function GameProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, initialState);
  const tickRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const loadAll = async (telegramId: number) => {
    const [resources, buildings, workers, heroes, expeditions, factions, inventory] = await Promise.all([
      loadResources(telegramId),
      loadBuildings(telegramId),
      loadWorkers(telegramId),
      loadHeroes(telegramId),
      loadExpeditions(telegramId),
      loadFactions(telegramId),
      loadInventory(telegramId),
    ]);
    if (resources) dispatch({ type: "SET_RESOURCES", payload: resources });
    dispatch({ type: "SET_BUILDINGS", payload: buildings });
    dispatch({ type: "SET_WORKERS", payload: workers });
    dispatch({ type: "SET_HEROES", payload: heroes });
    dispatch({ type: "SET_EXPEDITIONS", payload: expeditions });
    dispatch({ type: "SET_FACTIONS", payload: factions });
    dispatch({ type: "SET_INVENTORY", payload: inventory });
  };

  const reload = async () => {
    if (state.player) await loadAll(state.player.telegram_id);
  };

  useEffect(() => {
    const init = async () => {
      const tgUser = isTelegramContext() ? getTelegramUser() : getMockTelegramUser();
      if (!tgUser) { dispatch({ type: "SET_INITIALIZED" }); return; }

      const player = await getOrCreateProfile(tgUser);
      if (!player) { dispatch({ type: "SET_INITIALIZED" }); return; }

      dispatch({ type: "SET_PLAYER", payload: player });
      await initProfileData(player.telegram_id);
      await loadAll(player.telegram_id);
      dispatch({ type: "SET_INITIALIZED" });
    };
    init();
  }, []);

  // Passive income tick every 30s
  useEffect(() => {
    if (!state.initialized || !state.resources) return;
    if (tickRef.current) clearInterval(tickRef.current);
    tickRef.current = setInterval(async () => {
      if (!state.resources) return;
      const updated = await applyPassiveIncome(state.resources);
      if (updated) dispatch({ type: "SET_RESOURCES", payload: updated });
    }, 30_000);
    return () => { if (tickRef.current) clearInterval(tickRef.current); };
  }, [state.initialized, state.resources?.id]);

  return <GameContext.Provider value={{ state, dispatch, reload }}>{children}</GameContext.Provider>;
}

export function useGame() {
  const ctx = useContext(GameContext);
  if (!ctx) throw new Error("useGame must be used inside GameProvider");
  return ctx;
}
