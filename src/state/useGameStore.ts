import { create } from "zustand";
import type { RegionId } from "../data/worldLayout";

export type ActivePanel =
  | null
  | { type: "about" }
  | { type: "project"; projectId: string }
  | { type: "skills"; clusterId: string }
  | { type: "experience"; expId: string }
  | { type: "education" }
  | { type: "credentials" }
  | { type: "profiles" }
  | { type: "contact" }
  | { type: "map" }
  | { type: "captcha" };

export type CostumeId = "armour" | "employee";

interface WorldState {
  playerPos: [number, number, number];
  playerYaw: number;
  currentRegion: RegionId;
  activePanel: ActivePanel;
  nearestInteractableId: string | null;
  pointerLocked: boolean;
  insideSupermarket: boolean;
  teleportQueue: { position: [number, number, number]; yaw?: number; nonce: number } | null;
  liftRiding: boolean;
  liftTargetFloor: number;
  liftCurrentFloor: number;
  costume: CostumeId;
  greenwoodsGatePassed: boolean;
  inRadWarningZone: boolean;

  // Survival vitals & inhaler (Section 5)
  hp: number;
  ep: number;
  inhalers: number;
  inhalerCooldown: number; // 0..60s countdown when inhalers < 3
  inRadiation: boolean;
  fadingOut: boolean;
  evacMessage: string | null;

  // Touch bridge
  touchMove: { x: number; y: number; sprint: boolean };
  touchLookDelta: { dx: number; dy: number };
  touchJump: boolean;

  setPlayerTransform: (pos: [number, number, number], yaw: number, region: RegionId, insideSupermarket: boolean) => void;
  setNearestInteractable: (id: string | null) => void;
  setPointerLocked: (locked: boolean) => void;
  openPanel: (panel: ActivePanel) => void;
  closePanel: () => void;
  requestTeleport: (position: [number, number, number], yaw?: number) => void;
  consumeTeleport: () => void;
  setLiftState: (riding: boolean, currentFloor: number, targetFloor: number) => void;
  setCostume: (costume: CostumeId) => void;
  setGreenwoodsGatePassed: (passed: boolean) => void;
  applyDamage: (amount: number) => void;
  stepVitals: (dt: number, inRad: boolean, isBoosting: boolean) => void;
  useInhaler: () => void;
  dismissEvacMessage: () => void;
  setTouchMove: (x: number, y: number, sprint: boolean) => void;
  addTouchLookDelta: (dx: number, dy: number) => void;
  consumeTouchLookDelta: () => { dx: number; dy: number };
  setTouchJump: (pressed: boolean) => void;
}

export const useGameStore = create<WorldState>((set, get) => ({
  playerPos: [0, 0.5, 8],
  playerYaw: 0,
  currentRegion: "basecamp",
  activePanel: null,
  nearestInteractableId: null,
  pointerLocked: false,
  insideSupermarket: false,
  teleportQueue: null,
  liftRiding: false,
  liftTargetFloor: 1,
  liftCurrentFloor: 1,
  costume: "armour",
  greenwoodsGatePassed: false,
  inRadWarningZone: false,

  hp: 100,
  ep: 100,
  inhalers: 3,
  inhalerCooldown: 0,
  inRadiation: false,
  fadingOut: false,
  evacMessage: null,

  touchMove: { x: 0, y: 0, sprint: false },
  touchLookDelta: { dx: 0, dy: 0 },
  touchJump: false,

  setPlayerTransform: (playerPos, playerYaw, region, insideSupermarket) =>
    set((s) => ({
      playerPos,
      playerYaw,
      insideSupermarket,
      currentRegion: region !== s.currentRegion ? region : s.currentRegion,
    })),

  setNearestInteractable: (nearestInteractableId) => set({ nearestInteractableId }),
  setPointerLocked: (pointerLocked) => set({ pointerLocked }),
  openPanel: (activePanel) => set({ activePanel }),
  closePanel: () => set({ activePanel: null }),

  requestTeleport: (position, yaw) =>
    set({
      teleportQueue: { position, yaw, nonce: Date.now() + Math.random() },
      activePanel: null,
    }),
  consumeTeleport: () => set({ teleportQueue: null }),
  setLiftState: (liftRiding, liftCurrentFloor, liftTargetFloor) =>
    set({ liftRiding, liftCurrentFloor, liftTargetFloor }),
  setCostume: (costume) => set({ costume }),
  setGreenwoodsGatePassed: (greenwoodsGatePassed) => set({ greenwoodsGatePassed }),
  applyDamage: (amount) => {
    const s = get();
    if (s.activePanel || s.fadingOut) return;
    const nextHp = Math.max(0, s.hp - amount);
    if (nextHp <= 0) {
      set({ hp: 0, fadingOut: true });
      setTimeout(() => {
        set({
          hp: 100,
          ep: 100,
          inRadiation: false,
          fadingOut: false,
          evacMessage: "HP dropped to 0. Returned safely to Base Camp.",
          teleportQueue: { position: [0, 0.5, 8], yaw: 0, nonce: Date.now() },
        });
      }, 650);
    } else {
      set({ hp: nextHp });
    }
  },

  stepVitals: (dt, inRad, isBoosting) => {
    const s = get();
    if (s.activePanel || s.fadingOut) return;

    // EP: always refills 10/s, boost uses 20/s
    let nextEp = s.ep + (10 - (isBoosting ? 20 : 0)) * dt;
    nextEp = Math.max(0, Math.min(100, nextEp));

    // HP: radiation damage depends on costume (4 HP/s in armour, 20 HP/s in employee clothes); +5/s regen outside
    let nextHp = s.hp;
    const radDps = s.costume === "armour" ? 4 : 20;
    if (inRad) {
      nextHp = Math.max(0, s.hp - radDps * dt);
    } else if (nextEp > 0 && s.hp < 100) {
      nextHp = Math.min(100, s.hp + 5 * dt);
    }

    // Inhaler refill: 1 every 60s when < 3
    let nextInhalers = s.inhalers;
    let nextCd = s.inhalerCooldown;
    if (nextInhalers < 3) {
      if (nextCd <= 0) nextCd = 60;
      nextCd -= dt;
      if (nextCd <= 0) {
        nextInhalers = Math.min(3, nextInhalers + 1);
        nextCd = nextInhalers < 3 ? 60 : 0;
      }
    } else {
      nextCd = 0;
    }

    // Skip store notification when vitals haven't changed (avoids 60Hz HUD re-renders!)
    if (
      Math.abs(nextHp - s.hp) < 0.001 &&
      Math.abs(nextEp - s.ep) < 0.001 &&
      nextInhalers === s.inhalers &&
      Math.abs(nextCd - s.inhalerCooldown) < 0.001 &&
      inRad === s.inRadiation
    ) {
      return;
    }

    // HP reaches 0 -> trigger fade-out and return to Base Camp
    if (nextHp <= 0) {
      set({
        hp: 0,
        ep: nextEp,
        inhalers: nextInhalers,
        inhalerCooldown: nextCd,
        inRadiation: inRad,
        fadingOut: true,
      });
      setTimeout(() => {
        set({
          hp: 100,
          ep: 100,
          inRadiation: false,
          fadingOut: false,
          evacMessage: "HP dropped to 0 in the Radiation Zone. Returned safely to Base Camp.",
          teleportQueue: { position: [0, 0.5, 8], yaw: 0, nonce: Date.now() },
        });
      }, 650);
      return;
    }

    set({
      hp: nextHp,
      ep: nextEp,
      inhalers: nextInhalers,
      inhalerCooldown: nextCd,
      inRadiation: inRad,
    });
  },

  useInhaler: () => {
    const s = get();
    if (s.activePanel || s.fadingOut) return;
    if (s.hp >= 100 || s.inhalers <= 0) return;
    const nextInhalers = s.inhalers - 1;
    set({
      hp: Math.min(100, s.hp + 50),
      inhalers: nextInhalers,
      inhalerCooldown: s.inhalerCooldown > 0 ? s.inhalerCooldown : 60,
    });
  },

  dismissEvacMessage: () => set({ evacMessage: null }),

  setTouchMove: (x, y, sprint) => set({ touchMove: { x, y, sprint } }),
  addTouchLookDelta: (dx, dy) =>
    set((s) => ({ touchLookDelta: { dx: s.touchLookDelta.dx + dx, dy: s.touchLookDelta.dy + dy } })),
  consumeTouchLookDelta: () => {
    const d = get().touchLookDelta;
    if (d.dx !== 0 || d.dy !== 0) set({ touchLookDelta: { dx: 0, dy: 0 } });
    return d;
  },
  setTouchJump: (touchJump) => set({ touchJump }),
}));
