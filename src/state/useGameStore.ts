import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { OutfitId, RegionId } from "../data/worldLayout";

export type AppScreen = "landing" | "quickview" | "world";
export type PlayMode = "explorer" | "survival";
export type QualityTier = "high" | "medium" | "low";

export type ActivePanel =
  | null
  | { type: "about" }
  | { type: "project"; projectId: string }
  | { type: "skills"; clusterId?: string }
  | { type: "experience" }
  | { type: "education" }
  | { type: "credentials"; itemId?: string }
  | { type: "profiles" }
  | { type: "contact" }
  | { type: "wardrobe" }
  | { type: "inventory" }
  | { type: "crafting" }
  | { type: "map" }
  | { type: "menu" }
  | { type: "completion" };

export interface HotbarSlot {
  id: string;
  name: string;
  icon: string;
  level: number;
  count: number;
}

export interface RadioMessage {
  id: string;
  sender: string;
  text: string;
  time: string;
}

interface GameState {
  screen: AppScreen;
  playMode: PlayMode;
  quality: QualityTier;
  soundEnabled: boolean;
  autoOutfit: boolean;
  outfit: OutfitId;
  activeHotbar: number;
  hotbar: HotbarSlot[];

  // Live player telemetry (not persisted as rapid ticks, updated cleanly)
  playerPos: [number, number, number];
  playerYaw: number;
  currentRegion: RegionId;
  activeWaypointId: string;
  activePanel: ActivePanel;
  nearestInteractableId: string | null;
  targetedEnemy: { name: string; hp: number; maxHp: number } | null;

  // Pending fast travel / respawn request consumed by PlayerRig
  teleportQueue: { position: [number, number, number]; yaw?: number; nonce: number } | null;

  // Touch input bridge
  touchMove: { x: number; y: number; sprint: boolean };
  touchLookDelta: { dx: number; dy: number };
  touchAction: { jump: boolean; strike: boolean; interact: boolean; crouch: boolean };

  // RPG Survival & Portfolio Progression (persisted)
  health: number;
  food: number;
  water: number;
  radiation: number;
  xp: number;
  level: number;
  visitedRegions: RegionId[];
  discoveredProjects: string[];
  minedSkills: string[];
  collectedLore: string[];
  inspectedCredentials: string[];
  visitedClassrooms: string[];
  visitedStations: string[];
  contactSent: boolean;
  radioLog: RadioMessage[];

  // Actions
  enterWorld: (mode: PlayMode) => void;
  enterQuickView: () => void;
  setScreen: (screen: AppScreen) => void;
  setPlayMode: (mode: PlayMode) => void;
  setQuality: (q: QualityTier) => void;
  toggleSound: () => void;
  setOutfit: (outfit: OutfitId) => void;
  setAutoOutfit: (auto: boolean) => void;
  setActiveHotbar: (slot: number) => void;
  setPlayerTransform: (pos: [number, number, number], yaw: number, region: RegionId) => void;
  setNearestInteractable: (id: string | null) => void;
  setTargetedEnemy: (enemy: { name: string; hp: number; maxHp: number } | null) => void;
  openPanel: (panel: ActivePanel) => void;
  closePanel: () => void;
  setWaypoint: (id: string) => void;
  requestTeleport: (position: [number, number, number], yaw?: number) => void;
  consumeTeleport: () => void;
  setTouchMove: (x: number, y: number, sprint: boolean) => void;
  addTouchLookDelta: (dx: number, dy: number) => void;
  consumeTouchLookDelta: () => { dx: number; dy: number };
  triggerTouchAction: (action: keyof GameState["touchAction"], pressed: boolean) => void;
  updateSurvivalVitals: (dt: number, inRadiationWater: boolean) => void;
  damagePlayer: (amount: number) => void;
  healFromHotbar: (slotIndex: number) => void;
  markProjectDiscovered: (id: string) => void;
  markSkillMined: (id: string) => void;
  markLoreCollected: (id: string) => void;
  markCredentialInspected: (id: string) => void;
  markClassroomVisited: (id: string) => void;
  markStationVisited: (id: string) => void;
  markContactSent: () => void;
  pushRadio: (sender: string, text: string) => void;
  resetProgress: () => void;
}

const DEFAULT_HOTBAR: HotbarSlot[] = [
  { id: "club", name: "Spiked Club", icon: "club", level: 2, count: 1 },
  { id: "pick", name: "Quarry Pick", icon: "pick", level: 2, count: 1 },
  { id: "scanner", name: "Field Scanner", icon: "scanner", level: 3, count: 1 },
  { id: "medkit", name: "Field Medkit", icon: "medkit", level: 1, count: 3 },
  { id: "ration", name: "Trail Ration", icon: "ration", level: 1, count: 3 },
  { id: "radaway", name: "Anti-Rad Vial", icon: "vial", level: 1, count: 2 },
];

const INITIAL_RADIO: RadioMessage[] = [
  {
    id: "r1",
    sender: "Quartermaster",
    text: "Welcome to Base Camp. North leads to Greenwoods (Projects), West to Burlington (Education & Contact), East to Quarry (Skills & Experience).",
    time: "00:00",
  },
  {
    id: "r2",
    sender: "Field Log",
    text: "Press [M] anytime for Fast Travel, [E] near green outlines to inspect portfolio landmarks.",
    time: "00:01",
  },
];

function computeLevel(xp: number): number {
  return Math.max(1, Math.floor(xp / 100) + 1);
}

export const useGameStore = create<GameState>()(
  persist(
    (set, get) => ({
      screen: "landing",
      playMode: "explorer",
      quality: "high",
      soundEnabled: false,
      autoOutfit: true,
      outfit: "scavenger",
      activeHotbar: 0,
      hotbar: DEFAULT_HOTBAR,

      playerPos: [0, 1.5, 10],
      playerYaw: 0,
      currentRegion: "basecamp",
      activeWaypointId: "ft-greenwoods",
      activePanel: null,
      nearestInteractableId: null,
      targetedEnemy: null,
      teleportQueue: null,

      touchMove: { x: 0, y: 0, sprint: false },
      touchLookDelta: { dx: 0, dy: 0 },
      touchAction: { jump: false, strike: false, interact: false, crouch: false },

      health: 100,
      food: 92,
      water: 94,
      radiation: 0,
      xp: 40,
      level: 1,
      visitedRegions: ["basecamp"],
      discoveredProjects: [],
      minedSkills: [],
      collectedLore: [],
      inspectedCredentials: [],
      visitedClassrooms: [],
      visitedStations: [],
      contactSent: false,
      radioLog: INITIAL_RADIO,

      enterWorld: (mode) => set({ screen: "world", playMode: mode }),
      enterQuickView: () => set({ screen: "quickview" }),
      setScreen: (screen) => set({ screen }),
      setPlayMode: (playMode) => set({ playMode }),
      setQuality: (quality) => set({ quality }),
      toggleSound: () => set((s) => ({ soundEnabled: !s.soundEnabled })),
      setOutfit: (outfit) => set({ outfit }),
      setAutoOutfit: (autoOutfit) => set({ autoOutfit }),
      setActiveHotbar: (activeHotbar) => set({ activeHotbar }),

      setPlayerTransform: (playerPos, playerYaw, region) =>
        set((s) => {
          const updates: Partial<GameState> = { playerPos, playerYaw };
          if (region !== s.currentRegion) {
            updates.currentRegion = region;
            if (!s.visitedRegions.includes(region)) {
              const nextXp = s.xp + 35;
              updates.visitedRegions = [...s.visitedRegions, region];
              updates.xp = nextXp;
              updates.level = computeLevel(nextXp);
            }
            if (s.autoOutfit) {
              if (region === "burlington") updates.outfit = "scrap";
              else if (region === "quarry") updates.outfit = "raider";
              else updates.outfit = "scavenger";
            }
          }
          return updates;
        }),

      setNearestInteractable: (nearestInteractableId) => set({ nearestInteractableId }),
      setTargetedEnemy: (targetedEnemy) => set({ targetedEnemy }),
      openPanel: (activePanel) => set({ activePanel }),
      closePanel: () => set({ activePanel: null }),
      setWaypoint: (activeWaypointId) => set({ activeWaypointId }),
      requestTeleport: (position, yaw) =>
        set({
          teleportQueue: { position, yaw, nonce: Date.now() + Math.random() },
          activePanel: null,
        }),
      consumeTeleport: () => set({ teleportQueue: null }),

      setTouchMove: (x, y, sprint) => set({ touchMove: { x, y, sprint } }),
      addTouchLookDelta: (dx, dy) =>
        set((s) => ({ touchLookDelta: { dx: s.touchLookDelta.dx + dx, dy: s.touchLookDelta.dy + dy } })),
      consumeTouchLookDelta: () => {
        const d = get().touchLookDelta;
        if (d.dx !== 0 || d.dy !== 0) set({ touchLookDelta: { dx: 0, dy: 0 } });
        return d;
      },
      triggerTouchAction: (action, pressed) =>
        set((s) => ({ touchAction: { ...s.touchAction, [action]: pressed } })),

      updateSurvivalVitals: (dt, inRadiationWater) =>
        set((s) => {
          const radDelta = inRadiationWater ? dt * 6.5 : -dt * 4.5;
          const nextRad = Math.max(0, Math.min(100, s.radiation + radDelta));
          if (s.playMode === "explorer") {
            return nextRad !== s.radiation ? { radiation: nextRad } : s;
          }
          const nextFood = Math.max(10, s.food - dt * 0.08);
          const nextWater = Math.max(10, s.water - dt * 0.11);
          const radDamage = nextRad > 45 ? dt * 1.8 : 0;
          const nextHealth = Math.max(0, s.health - radDamage);
          if (nextHealth <= 0) {
            return {
              health: 100,
              food: 85,
              water: 85,
              radiation: 0,
              teleportQueue: { position: [0, 2, 10], yaw: 0, nonce: Date.now() },
              radioLog: [
                ...s.radioLog.slice(-14),
                {
                  id: `respawn-${Date.now()}`,
                  sender: "Medic",
                  text: "You collapsed in the wild and were evacuated safely back to Base Camp.",
                  time: "NOW",
                },
              ],
            };
          }
          return { radiation: nextRad, food: nextFood, water: nextWater, health: nextHealth };
        }),

      damagePlayer: (amount) =>
        set((s) => {
          if (s.playMode === "explorer") return s;
          const nextHealth = Math.max(0, s.health - amount);
          if (nextHealth <= 0) {
            return {
              health: 100,
              food: 85,
              water: 85,
              radiation: 0,
              teleportQueue: { position: [0, 2, 10], yaw: 0, nonce: Date.now() },
              radioLog: [
                ...s.radioLog.slice(-14),
                {
                  id: `ko-${Date.now()}`,
                  sender: "Medic",
                  text: "Evacuated back to Base Camp. All discovered projects and progress remain intact.",
                  time: "NOW",
                },
              ],
            };
          }
          return { health: nextHealth };
        }),

      healFromHotbar: (slotIndex) =>
        set((s) => {
          const slot = s.hotbar[slotIndex];
          if (!slot || slot.count <= 0) return s;
          if (slot.id === "medkit") {
            const nextBar = s.hotbar.map((it, idx) => (idx === slotIndex ? { ...it, count: it.count - 1 } : it));
            return { health: Math.min(100, s.health + 35), hotbar: nextBar };
          }
          if (slot.id === "ration") {
            const nextBar = s.hotbar.map((it, idx) => (idx === slotIndex ? { ...it, count: it.count - 1 } : it));
            return { food: Math.min(100, s.food + 35), water: Math.min(100, s.water + 25), hotbar: nextBar };
          }
          if (slot.id === "radaway") {
            const nextBar = s.hotbar.map((it, idx) => (idx === slotIndex ? { ...it, count: it.count - 1 } : it));
            return { radiation: Math.max(0, s.radiation - 50), hotbar: nextBar };
          }
          return s;
        }),

      markProjectDiscovered: (id) =>
        set((s) => {
          if (s.discoveredProjects.includes(id)) return s;
          const nextXp = s.xp + 60;
          return {
            discoveredProjects: [...s.discoveredProjects, id],
            xp: nextXp,
            level: computeLevel(nextXp),
          };
        }),

      markSkillMined: (id) =>
        set((s) => {
          if (s.minedSkills.includes(id)) return s;
          const nextXp = s.xp + 25;
          return {
            minedSkills: [...s.minedSkills, id],
            xp: nextXp,
            level: computeLevel(nextXp),
          };
        }),

      markLoreCollected: (id) =>
        set((s) => {
          if (s.collectedLore.includes(id)) return s;
          const nextXp = s.xp + 20;
          return {
            collectedLore: [...s.collectedLore, id],
            xp: nextXp,
            level: computeLevel(nextXp),
          };
        }),

      markCredentialInspected: (id) =>
        set((s) => {
          if (s.inspectedCredentials.includes(id)) return s;
          const nextXp = s.xp + 25;
          return {
            inspectedCredentials: [...s.inspectedCredentials, id],
            xp: nextXp,
            level: computeLevel(nextXp),
          };
        }),

      markClassroomVisited: (id) =>
        set((s) => {
          if (s.visitedClassrooms.includes(id)) return s;
          const nextXp = s.xp + 25;
          return {
            visitedClassrooms: [...s.visitedClassrooms, id],
            xp: nextXp,
            level: computeLevel(nextXp),
          };
        }),

      markStationVisited: (id) =>
        set((s) => {
          if (s.visitedStations.includes(id)) return s;
          const nextXp = s.xp + 40;
          return {
            visitedStations: [...s.visitedStations, id],
            xp: nextXp,
            level: computeLevel(nextXp),
          };
        }),

      markContactSent: () =>
        set((s) => {
          if (s.contactSent) return s;
          const nextXp = s.xp + 80;
          return { contactSent: true, xp: nextXp, level: computeLevel(nextXp) };
        }),

      pushRadio: (sender, text) =>
        set((s) => ({
          radioLog: [
            ...s.radioLog.slice(-14),
            { id: `r-${Date.now()}-${Math.random()}`, sender, text, time: "LOG" },
          ],
        })),

      resetProgress: () =>
        set({
          health: 100,
          food: 92,
          water: 94,
          radiation: 0,
          xp: 40,
          level: 1,
          visitedRegions: ["basecamp"],
          discoveredProjects: [],
          minedSkills: [],
          collectedLore: [],
          inspectedCredentials: [],
          visitedClassrooms: [],
          visitedStations: [],
          contactSent: false,
          hotbar: DEFAULT_HOTBAR,
          radioLog: INITIAL_RADIO,
        }),
    }),
    {
      name: "pavan-survival-rpg-v2",
      partialize: (s) => ({
        playMode: s.playMode,
        autoOutfit: s.autoOutfit,
        outfit: s.outfit,
        health: s.health,
        food: s.food,
        water: s.water,
        xp: s.xp,
        level: s.level,
        visitedRegions: s.visitedRegions,
        discoveredProjects: s.discoveredProjects,
        minedSkills: s.minedSkills,
        collectedLore: s.collectedLore,
        inspectedCredentials: s.inspectedCredentials,
        visitedClassrooms: s.visitedClassrooms,
        visitedStations: s.visitedStations,
        contactSent: s.contactSent,
      }),
    },
  ),
);
