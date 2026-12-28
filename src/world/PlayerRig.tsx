import { Suspense, useCallback, useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame, useThree } from "@react-three/fiber";
import { CapsuleCollider, RigidBody, type RapierRigidBody } from "@react-three/rapier";
import {
  INTERACTABLES,
  detectRegion,
  getTerrainHeight,
  isInRadiationZone,
  worldToAreaLocal,
  type WorldInteractableDef,
} from "../data/worldLayout";
import { useGameStore } from "../state/useGameStore";
import { isTouchDevice } from "../utils/webgl";
import { ScavengerOnHoverboard } from "./RiggedCharacter";
import { liftCabinState } from "./burlington/PortfolioTower";

const HOVER_SPEED = 10.0; // ~4.5s for 45m entrance
const BOOST_SPEED = 16.0; // ~2.8s for 45m entrance
const JUMP_VEL = 5.8;

export function openInteractable(item: WorldInteractableDef) {
  if (document.pointerLockElement) {
    document.exitPointerLock();
  }
  const openPanel = useGameStore.getState().openPanel;
  if (item.kind === "about" || item.kind === "resume") openPanel({ type: "about" });
  else if (item.kind === "project" && item.refId) openPanel({ type: "project", projectId: item.refId });
  else if (item.kind === "skill-cluster" && item.refId) openPanel({ type: "skills", clusterId: item.refId });
  else if (item.kind === "experience" && item.refId) openPanel({ type: "experience", expId: item.refId });
  else if (item.kind === "school") openPanel({ type: "education" });
  else if (item.kind === "supermarket-shelf") openPanel({ type: "credentials" });
  else if (item.kind === "billboard") openPanel({ type: "profiles" });
  else if (item.kind === "postoffice") openPanel({ type: "contact" });
}

export function PlayerRig() {
  const bodyRef = useRef<RapierRigidBody>(null);
  const keys = useRef<Record<string, boolean>>({});
  const shiftHeldRef = useRef(false);
  const yawRef = useRef(0);
  const pitchRef = useRef(0.26);
  const speedRef = useRef(0);
  const headingRef = useRef(Math.PI);
  const boostingRef = useRef(false);
  const hudSyncTimer = useRef(0);
  const jumpCooldown = useRef(0);
  const touchDragging = useRef(false);
  const lastTouch = useRef({ x: 0, y: 0 });

  const raycaster = useMemo(() => new THREE.Raycaster(), []);
  const targetVec = useMemo(() => new THREE.Vector3(), []);
  const smoothTargetRef = useRef(new THREE.Vector3(0, 1.55, 8));
  const smoothCamPosRef = useRef(new THREE.Vector3(0, 3.8, 13));
  const camDesired = useMemo(() => new THREE.Vector3(), []);
  const camDir = useMemo(() => new THREE.Vector3(), []);
  const camCollidersRef = useRef<THREE.Object3D[]>([]);
  const colliderCacheTimer = useRef(999);
  const perfRef = useRef<{ frames: number[]; jumps: number; maxDt: number; maxJump: number; lastX: number; lastZ: number; samples: { t: number; dt: number; x: number; y: number; z: number; cx: number; cy: number; cz: number }[] }>({
    frames: [],
    jumps: 0,
    maxDt: 0,
    maxJump: 0,
    lastX: 0,
    lastZ: 8,
    samples: [],
  });

  // Expose lightweight hoverboard perf recorder on window for diagnostics
  useEffect(() => {
    const w = window as unknown as Record<string, unknown>;
    w.__hoverPerf = {
      reset: () => {
        perfRef.current = { frames: [], jumps: 0, maxDt: 0, maxJump: 0, lastX: 0, lastZ: 0, samples: [] };
      },
      report: () => {
        const p = perfRef.current;
        const avgDt = p.frames.length ? p.frames.reduce((a, b) => a + b, 0) / p.frames.length : 0;
        const fps = avgDt > 0 ? 1 / avgDt : 0;
        return {
          fps: Number(fps.toFixed(1)),
          avgMs: Number((avgDt * 1000).toFixed(2)),
          maxMs: Number((p.maxDt * 1000).toFixed(2)),
          count: p.frames.length,
          maxJump: Number(p.maxJump.toFixed(3)),
          recent: p.samples.slice(-10),
        };
      },
    };
    return () => {
      delete w.__hoverPerf;
    };
  }, []);

  const { camera, gl, scene } = useThree();

  const activePanel = useGameStore((s) => s.activePanel);
  const teleportQueue = useGameStore((s) => s.teleportQueue);
  const consumeTeleport = useGameStore((s) => s.consumeTeleport);
  const setPlayerTransform = useGameStore((s) => s.setPlayerTransform);
  const setNearestInteractable = useGameStore((s) => s.setNearestInteractable);
  const setPointerLocked = useGameStore((s) => s.setPointerLocked);
  const stepVitals = useGameStore((s) => s.stepVitals);

  const triggerInteract = useCallback(() => {
    const id = useGameStore.getState().nearestInteractableId;
    if (!id) return;
    const item = INTERACTABLES.find((x) => x.id === id);
    if (item) openInteractable(item);
  }, []);

  // Release pointer lock whenever a panel opens
  useEffect(() => {
    if (activePanel && document.pointerLockElement) {
      document.exitPointerLock();
    }
  }, [activePanel]);

  useEffect(() => {
    const canvas = gl.domElement;
    const touchOnly = isTouchDevice();

    const onKeyDown = (e: KeyboardEvent) => {
      const code = e.code;
      keys.current[code] = true;
      shiftHeldRef.current = e.shiftKey;

      const state = useGameStore.getState();
      if (code === "Escape") {
        if (state.activePanel) state.closePanel();
        return;
      }
      if (state.activePanel) return;

      if (code === "KeyE") triggerInteract();
      else if (code === "KeyQ") state.useInhaler();
      else if (code === "KeyM") {
        if (document.pointerLockElement) document.exitPointerLock();
        state.openPanel({ type: "map" });
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      keys.current[e.code] = false;
      shiftHeldRef.current = e.shiftKey;
    };

    const onCanvasClick = () => {
      if (touchOnly || useGameStore.getState().activePanel) return;
      if (document.pointerLockElement !== canvas) {
        canvas.requestPointerLock?.();
      }
    };

    const onPointerLockChange = () => {
      setPointerLocked(document.pointerLockElement === canvas);
    };

    const onMouseMove = (e: MouseEvent) => {
      if (useGameStore.getState().activePanel) return;
      if (document.pointerLockElement === canvas) {
        yawRef.current -= e.movementX * 0.0024;
        // Allow looking down behind board to look all the way up at sky & clouds (-0.65 rad)
        pitchRef.current = THREE.MathUtils.clamp(pitchRef.current + e.movementY * 0.0022, -0.65, 1.05);
      }
    };

    const onTouchStart = (e: TouchEvent) => {
      if (useGameStore.getState().activePanel || e.touches.length === 0) return;
      const t = e.touches[0];
      touchDragging.current = true;
      lastTouch.current = { x: t.clientX, y: t.clientY };
    };
    const onTouchMove = (e: TouchEvent) => {
      if (!touchDragging.current || useGameStore.getState().activePanel || e.touches.length === 0) return;
      const t = e.touches[0];
      const dx = t.clientX - lastTouch.current.x;
      const dy = t.clientY - lastTouch.current.y;
      lastTouch.current = { x: t.clientX, y: t.clientY };
      yawRef.current -= dx * 0.0055;
      pitchRef.current = THREE.MathUtils.clamp(pitchRef.current + dy * 0.0045, -0.65, 1.05);
    };
    const onTouchEnd = () => {
      touchDragging.current = false;
    };

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    canvas.addEventListener("click", onCanvasClick);
    document.addEventListener("pointerlockchange", onPointerLockChange);
    document.addEventListener("mousemove", onMouseMove);
    canvas.addEventListener("touchstart", onTouchStart, { passive: true });
    canvas.addEventListener("touchmove", onTouchMove, { passive: true });
    canvas.addEventListener("touchend", onTouchEnd);

    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      canvas.removeEventListener("click", onCanvasClick);
      document.removeEventListener("pointerlockchange", onPointerLockChange);
      document.removeEventListener("mousemove", onMouseMove);
      canvas.removeEventListener("touchstart", onTouchStart);
      canvas.removeEventListener("touchmove", onTouchMove);
      canvas.removeEventListener("touchend", onTouchEnd);
    };
  }, [gl, setPointerLocked, triggerInteract]);

  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 0.05);
    const body = bodyRef.current;
    if (!body) return;

    if (jumpCooldown.current > 0) jumpCooldown.current -= dt;

    let didTeleport = false;
    if (teleportQueue) {
      const [tx, ty, tz] = teleportQueue.position;
      const groundY = getTerrainHeight(tx, tz);
      body.setTranslation({ x: tx, y: Math.max(ty, groundY + 0.15), z: tz }, true);
      body.setLinvel({ x: 0, y: 0, z: 0 }, true);
      if (teleportQueue.yaw !== undefined) {
        yawRef.current = teleportQueue.yaw;
        headingRef.current = teleportQueue.yaw + Math.PI;
      }
      consumeTeleport();
      didTeleport = true;
    }

    const store = useGameStore.getState();
    const pos = body.translation();
    (window as unknown as { __playerWorld?: [number, number] }).__playerWorld = [pos.x, pos.z];

    // Bounds safety net (expanded to fit enlarged Burlington city)
    const maxWorldR = 198;
    if (pos.y < -15 || Math.hypot(pos.x, pos.z) > maxWorldR) {
      const len = Math.hypot(pos.x, pos.z) || 1;
      const safeX = len > maxWorldR ? (pos.x / len) * (maxWorldR - 6) : pos.x;
      const safeZ = len > maxWorldR ? (pos.z / len) * (maxWorldR - 6) : pos.z;
      body.setTranslation({ x: safeX, y: getTerrainHeight(safeX, safeZ) + 0.5, z: safeZ }, true);
      body.setLinvel({ x: 0, y: 0, z: 0 }, true);
    }

    const curVel = body.linvel();
    const inRad = isInRadiationZone(pos.x, pos.z);
    let isBoosting = false;

    if (liftCabinState.active) {
      // Smoothly lock rider inside the animated Portfolio Tower lift cabin
      body.setTranslation(
        { x: liftCabinState.worldX, y: liftCabinState.worldY + 0.35, z: liftCabinState.worldZ },
        true,
      );
      body.setLinvel({ x: 0, y: 0, z: 0 }, true);
      speedRef.current = 0;
      boostingRef.current = false;
    } else if (activePanel || store.fadingOut) {
      body.setLinvel({ x: 0, y: curVel.y, z: 0 }, true);
      speedRef.current = 0;
      boostingRef.current = false;
    } else {
      const k = keys.current;
      const inForward = (k.KeyW || k.ArrowUp ? 1 : 0) - (k.KeyS || k.ArrowDown ? 1 : 0) + store.touchMove.y;
      const inRight = (k.KeyD || k.ArrowRight ? 1 : 0) - (k.KeyA || k.ArrowLeft ? 1 : 0) + store.touchMove.x;

      const inputMag = Math.hypot(inRight, inForward);
      const wantsBoost = Boolean(k.ShiftLeft || k.ShiftRight || shiftHeldRef.current || store.touchMove.sprint);
      isBoosting = wantsBoost && inputMag > 0.05 && store.ep > 0.5;
      boostingRef.current = isBoosting;

      if (inputMag > 0.05) {
        const clampedMag = Math.min(1, inputMag);
        const nx = inRight / inputMag;
        const nz = inForward / inputMag;

        const fwdX = -Math.sin(yawRef.current);
        const fwdZ = -Math.cos(yawRef.current);
        const rightX = Math.cos(yawRef.current);
        const rightZ = -Math.sin(yawRef.current);

        const dirX = fwdX * nz + rightX * nx;
        const dirZ = fwdZ * nz + rightZ * nx;

        const targetSpeed = (isBoosting ? BOOST_SPEED : HOVER_SPEED) * clampedMag;
        const targetVx = dirX * targetSpeed;
        const targetVz = dirZ * targetSpeed;

        const smooth = Math.min(1, dt * 14);
        const vx = THREE.MathUtils.lerp(curVel.x, targetVx, smooth);
        const vz = THREE.MathUtils.lerp(curVel.z, targetVz, smooth);

        let vy = curVel.y;
        const groundY = getTerrainHeight(pos.x, pos.z);
        const grounded = pos.y <= groundY + 0.35 && Math.abs(curVel.y) < 1.8;
        if ((k.Space || store.touchJump) && grounded && jumpCooldown.current <= 0) {
          vy = JUMP_VEL;
          jumpCooldown.current = 0.35;
        }

        body.setLinvel({ x: vx, y: vy, z: vz }, true);
        speedRef.current = Math.hypot(vx, vz);
        headingRef.current = Math.atan2(dirX, dirZ);
      } else {
        let vy = curVel.y;
        const groundY = getTerrainHeight(pos.x, pos.z);
        const grounded = pos.y <= groundY + 0.35 && Math.abs(curVel.y) < 1.8;
        if ((k.Space || store.touchJump) && grounded && jumpCooldown.current <= 0) {
          vy = JUMP_VEL;
          jumpCooldown.current = 0.35;
        }
        body.setLinvel({ x: 0, y: vy, z: 0 }, true);
        speedRef.current = 0;
      }

      stepVitals(Math.min(rawDt, 0.25), inRad, isBoosting);
    }

    // Check if inside Burlington Supermarket (local center (18, -32), size ~18x16m)
    const [bLocX, bLocZ] = worldToAreaLocal("burlington", pos.x, pos.z);
    const inSupermarket = bLocX > 8.5 && bLocX < 27.5 && bLocZ > -40.5 && bLocZ < -23.5;

    const dist = inSupermarket ? 2.8 : 4.9;
    const lookHeight = inSupermarket ? 1.5 : 1.55;
    targetVec.set(pos.x, pos.y + lookHeight, pos.z);

    // Frame-rate-independent exponential smoothing for look target (eliminates Rapier tick-desync micro-jitter!)
    if (didTeleport) {
      smoothTargetRef.current.copy(targetVec);
    } else {
      const tAlpha = 1 - Math.exp(-16 * dt);
      const yAlpha = 1 - Math.exp(-10 * dt);
      smoothTargetRef.current.x = THREE.MathUtils.lerp(smoothTargetRef.current.x, targetVec.x, tAlpha);
      smoothTargetRef.current.z = THREE.MathUtils.lerp(smoothTargetRef.current.z, targetVec.z, tAlpha);
      smoothTargetRef.current.y = THREE.MathUtils.lerp(smoothTargetRef.current.y, targetVec.y, yAlpha);
    }

    const horizDist = dist * Math.cos(pitchRef.current);
    const vertDist = dist * Math.sin(pitchRef.current);
    const desiredX = smoothTargetRef.current.x + Math.sin(yawRef.current) * horizDist;
    const desiredZ = smoothTargetRef.current.z + Math.cos(yawRef.current) * horizDist;
    let desiredY = smoothTargetRef.current.y + vertDist;

    // Analytical terrain clearance along camera ray (zero triangle raycasting against the 51k-tri terrain!)
    for (let s = 0.25; s <= 1.0; s += 0.25) {
      const sx = THREE.MathUtils.lerp(smoothTargetRef.current.x, desiredX, s);
      const sz = THREE.MathUtils.lerp(smoothTargetRef.current.z, desiredZ, s);
      const gy = getTerrainHeight(sx, sz) + 0.45;
      if (s === 1.0 && desiredY < gy) desiredY = gy;
    }
    camDesired.set(desiredX, desiredY, desiredZ);

    // Refresh cached lightweight building wall colliders at most once per second (never every frame!)
    colliderCacheTimer.current += dt;
    if (colliderCacheTimer.current >= 1.0) {
      colliderCacheTimer.current = 0;
      const list: THREE.Object3D[] = [];
      scene.traverse((obj) => {
        if (obj.userData?.camCollider && !obj.userData?.isTerrain) list.push(obj);
      });
      camCollidersRef.current = list;
    }

    camDir.subVectors(camDesired, smoothTargetRef.current);
    const rayLen = camDir.length();
    if (rayLen > 0.01 && camCollidersRef.current.length > 0) {
      camDir.normalize();
      raycaster.set(smoothTargetRef.current, camDir);
      raycaster.near = 0.2;
      raycaster.far = rayLen;
      const hits = raycaster.intersectObjects(camCollidersRef.current, false);
      if (hits.length > 0 && hits[0].distance < rayLen) {
        camDesired.copy(smoothTargetRef.current).addScaledVector(camDir, Math.max(0.75, hits[0].distance - 0.3));
      }
    }

    if (didTeleport) {
      smoothCamPosRef.current.copy(camDesired);
    } else {
      const cAlpha = 1 - Math.exp(-14 * dt);
      smoothCamPosRef.current.lerp(camDesired, cAlpha);
    }
    camera.position.copy(smoothCamPosRef.current);
    camera.lookAt(smoothTargetRef.current);

    // Record hoverboard frame-time and displacement telemetry
    const p = perfRef.current;
    p.frames.push(rawDt);
    if (p.frames.length > 240) p.frames.shift();
    if (rawDt > p.maxDt) p.maxDt = rawDt;
    const stepJump = Math.hypot(pos.x - p.lastX, pos.z - p.lastZ);
    if (!didTeleport && p.frames.length > 5 && stepJump > p.maxJump) p.maxJump = stepJump;
    p.lastX = pos.x;
    p.lastZ = pos.z;
    p.samples.push({
      t: performance.now(),
      dt: Number((rawDt * 1000).toFixed(2)),
      x: Number(pos.x.toFixed(2)),
      y: Number(pos.y.toFixed(2)),
      z: Number(pos.z.toFixed(2)),
      cx: Number(camera.position.x.toFixed(2)),
      cy: Number(camera.position.y.toFixed(2)),
      cz: Number(camera.position.z.toFixed(2)),
    });
    if (p.samples.length > 60) p.samples.shift();

    hudSyncTimer.current += dt;
    if (hudSyncTimer.current >= 0.1) {
      hudSyncTimer.current = 0;
      const region = detectRegion(pos.x, pos.z);
      setPlayerTransform([pos.x, pos.y, pos.z], yawRef.current, region, inSupermarket);

      let bestId: string | null = null;
      let bestDist = 5.4;
      for (const item of INTERACTABLES) {
        const d = Math.hypot(pos.x - item.position[0], pos.z - item.position[2]);
        if (d < bestDist) {
          bestDist = d;
          bestId = item.id;
        }
      }
      if (bestId !== store.nearestInteractableId) {
        setNearestInteractable(bestId);
      }
    }
  });

  const initialY = useMemo(() => getTerrainHeight(0, 8) + 0.3, []);

  return (
    <RigidBody
      ref={bodyRef}
      type="dynamic"
      colliders={false}
      position={[0, initialY, 8]}
      enabledRotations={[false, false, false]}
      linearDamping={0}
      mass={1}
    >
      <CapsuleCollider args={[0.5, 0.36]} position={[0, 0.9, 0]} friction={0} restitution={0} />
      <Suspense fallback={null}>
        <ScavengerOnHoverboard speedRef={speedRef} headingRef={headingRef} boostingRef={boostingRef} />
      </Suspense>
    </RigidBody>
  );
}
