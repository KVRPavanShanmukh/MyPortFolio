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
  const camDesired = useMemo(() => new THREE.Vector3(), []);
  const camDir = useMemo(() => new THREE.Vector3(), []);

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

    // Bounds safety net
    if (pos.y < -15 || Math.hypot(pos.x, pos.z) > 135) {
      const len = Math.hypot(pos.x, pos.z) || 1;
      const safeX = len > 135 ? (pos.x / len) * 125 : pos.x;
      const safeZ = len > 135 ? (pos.z / len) * 125 : pos.z;
      body.setTranslation({ x: safeX, y: getTerrainHeight(safeX, safeZ) + 0.5, z: safeZ }, true);
      body.setLinvel({ x: 0, y: 0, z: 0 }, true);
    }

    const curVel = body.linvel();
    const inRad = isInRadiationZone(pos.x, pos.z);
    let isBoosting = false;

    if (activePanel || store.fadingOut) {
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

    // Check if inside Burlington Supermarket (local center (10, -5), size ~14x13m) so camera brings in closer under permanent roof
    const [bLocX, bLocZ] = worldToAreaLocal("burlington", pos.x, pos.z);
    const inSupermarket = bLocX > 3.2 && bLocX < 16.8 && bLocZ > -11.5 && bLocZ < 1.5;

    const dist = inSupermarket ? 2.45 : 4.9;
    const lookHeight = inSupermarket ? 1.5 : 1.55;
    targetVec.set(pos.x, pos.y + lookHeight, pos.z);

    const horizDist = dist * Math.cos(pitchRef.current);
    const vertDist = dist * Math.sin(pitchRef.current);
    const groundAtCam = getTerrainHeight(
      targetVec.x + Math.sin(yawRef.current) * horizDist,
      targetVec.z + Math.cos(yawRef.current) * horizDist,
    );
    camDesired.set(
      targetVec.x + Math.sin(yawRef.current) * horizDist,
      Math.max(groundAtCam + 0.45, targetVec.y + vertDist),
      targetVec.z + Math.cos(yawRef.current) * horizDist,
    );

    camDir.subVectors(camDesired, targetVec);
    const rayLen = camDir.length();
    if (rayLen > 0.01) {
      camDir.normalize();
      raycaster.set(targetVec, camDir);
      raycaster.far = rayLen;
      const colliders: THREE.Object3D[] = [];
      scene.traverse((obj) => {
        if (obj.userData?.camCollider) colliders.push(obj);
      });
      const hits = raycaster.intersectObjects(colliders, false);
      if (hits.length > 0 && hits[0].distance < rayLen) {
        camDesired.copy(targetVec).addScaledVector(camDir, Math.max(0.65, hits[0].distance - 0.3));
      }
    }

    if (didTeleport) camera.position.copy(camDesired);
    else camera.position.lerp(camDesired, Math.min(1, dt * 14));
    camera.lookAt(targetVec);

    hudSyncTimer.current += dt;
    if (hudSyncTimer.current >= 0.08) {
      hudSyncTimer.current = 0;
      const region = detectRegion(pos.x, pos.z);
      setPlayerTransform([pos.x, pos.y, pos.z], yawRef.current, region, inSupermarket);

      let bestId: string | null = null;
      let bestDist = 5.2;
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
