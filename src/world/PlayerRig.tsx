import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame, useThree } from "@react-three/fiber";
import { Ecctrl, type EcctrlHandle } from "ecctrl";
import { INTERACTABLES, detectRegion, getTerrainHeight } from "../data/worldLayout";
import { useGameStore } from "../state/useGameStore";
import { ScavengerAvatar } from "./characters/RiggedCharacter";

export function PlayerRig() {
  const ecctrlRef = useRef<EcctrlHandle>(null);
  const keys = useRef<Record<string, boolean>>({});
  const yawRef = useRef(0.08);
  const pitchRef = useRef(0.24);
  const speedRef = useRef(0);
  const headingRef = useRef(Math.PI);
  const dragging = useRef(false);
  const lastPointer = useRef({ x: 0, y: 0 });
  const raycaster = useMemo(() => {
    const r = new THREE.Raycaster();
    r.firstHitOnly = true;
    return r;
  }, []);
  const targetVec = useMemo(() => new THREE.Vector3(), []);
  const camDesired = useMemo(() => new THREE.Vector3(), []);
  const camDir = useMemo(() => new THREE.Vector3(), []);
  const hudSyncTimer = useRef(0);

  const { camera, gl, scene } = useThree();

  const activePanel = useGameStore((s) => s.activePanel);
  const teleportQueue = useGameStore((s) => s.teleportQueue);
  const consumeTeleport = useGameStore((s) => s.consumeTeleport);
  const setPlayerTransform = useGameStore((s) => s.setPlayerTransform);
  const setNearestInteractable = useGameStore((s) => s.setNearestInteractable);
  const openPanel = useGameStore((s) => s.openPanel);
  const markProjectDiscovered = useGameStore((s) => s.markProjectDiscovered);
  const markLoreCollected = useGameStore((s) => s.markLoreCollected);
  const pushRadio = useGameStore((s) => s.pushRadio);
  const updateSurvivalVitals = useGameStore((s) => s.updateSurvivalVitals);

  const triggerInteract = () => {
    const id = useGameStore.getState().nearestInteractableId;
    if (!id) return;
    const item = INTERACTABLES.find((x) => x.id === id);
    if (!item) return;

    if (item.kind === "npc" || item.kind === "resume") openPanel({ type: "about" });
    else if (item.kind === "wardrobe") openPanel({ type: "wardrobe" });
    else if (item.kind === "stash") openPanel({ type: "inventory" });
    else if (item.kind === "project" && item.refId) {
      markProjectDiscovered(item.refId);
      openPanel({ type: "project", projectId: item.refId });
    } else if (item.kind === "loot" && item.refId) {
      markLoreCollected(item.refId);
      pushRadio("Field Log", `Looted ${item.label} (+20 XP). Inspect Lore inside Inventory [I].`);
    } else if (item.kind === "skill-cluster") openPanel({ type: "skills", clusterId: item.refId });
    else if (item.kind === "minecart") openPanel({ type: "experience" });
    else if (item.kind === "school") openPanel({ type: "education" });
    else if (item.kind === "supermarket-shelf") openPanel({ type: "credentials" });
    else if (item.kind === "billboard") openPanel({ type: "profiles" });
    else if (item.kind === "postoffice") openPanel({ type: "contact" });
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const code = e.code;
      keys.current[code] = true;

      const state = useGameStore.getState();
      if (code === "Escape") {
        if (state.activePanel) state.closePanel();
        else state.openPanel({ type: "menu" });
        return;
      }
      if (state.activePanel) return;

      if (code === "KeyE") triggerInteract();
      else if (code === "KeyM") state.openPanel({ type: "map" });
      else if (code === "KeyI") state.openPanel({ type: "inventory" });
      else if (code.startsWith("Digit")) {
        const idx = Number(code.replace("Digit", "")) - 1;
        if (idx >= 0 && idx < 6) {
          state.setActiveHotbar(idx);
          state.healFromHotbar(idx);
        }
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      keys.current[e.code] = false;
    };

    const canvas = gl.domElement;
    const onPointerDown = (e: PointerEvent) => {
      if (e.button === 0 || e.button === 2) {
        dragging.current = true;
        lastPointer.current = { x: e.clientX, y: e.clientY };
      }
    };
    const onPointerMove = (e: PointerEvent) => {
      if (!dragging.current || useGameStore.getState().activePanel) return;
      const dx = e.clientX - lastPointer.current.x;
      const dy = e.clientY - lastPointer.current.y;
      lastPointer.current = { x: e.clientX, y: e.clientY };
      yawRef.current -= dx * 0.0055;
      pitchRef.current = THREE.MathUtils.clamp(pitchRef.current + dy * 0.0045, 0.06, 1.05);
    };
    const onPointerUp = () => {
      dragging.current = false;
    };

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    canvas.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);
    window.addEventListener("pointercancel", onPointerUp);

    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      canvas.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("pointercancel", onPointerUp);
    };
  }, [gl]);

  const touchInteract = useGameStore((s) => s.touchAction.interact);
  useEffect(() => {
    if (touchInteract) triggerInteract();
  }, [touchInteract]);

  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 0.05);
    const ctrl = ecctrlRef.current;
    if (!ctrl || !ctrl.body) return;

    let didTeleport = false;
    if (teleportQueue) {
      const [tx, ty, tz] = teleportQueue.position;
      const groundY = getTerrainHeight(tx, tz);
      ctrl.body.setTranslation({ x: tx, y: Math.max(ty, groundY + 1.4), z: tz }, true);
      ctrl.body.setLinvel({ x: 0, y: 0, z: 0 }, true);
      if (teleportQueue.yaw !== undefined) {
        yawRef.current = teleportQueue.yaw;
        headingRef.current = teleportQueue.yaw + Math.PI;
      }
      consumeTeleport();
      didTeleport = true;
    }

    const store = useGameStore.getState();

    const pos = ctrl.body.translation();
    if (pos.y < -25 || Math.abs(pos.x) > 276 || Math.abs(pos.z) > 276) {
      const safeX = THREE.MathUtils.clamp(pos.x, -260, 260);
      const safeZ = THREE.MathUtils.clamp(pos.z, -260, 260);
      ctrl.body.setTranslation({ x: safeX, y: getTerrainHeight(safeX, safeZ) + 2, z: safeZ }, true);
      ctrl.body.setLinvel({ x: 0, y: 0, z: 0 }, true);
    }

    if (activePanel) {
      ctrl.setMovement({
        forward: false,
        backward: false,
        leftward: false,
        rightward: false,
        run: false,
        jump: false,
        joystick: { x: 0, y: 0 },
      });
    } else {
      const k = keys.current;
      if (k.ArrowLeft) yawRef.current += dt * 1.9;
      if (k.ArrowRight) yawRef.current -= dt * 1.9;

      const lookDelta = store.consumeTouchLookDelta();
      if (lookDelta.dx !== 0 || lookDelta.dy !== 0) {
        yawRef.current -= lookDelta.dx * 0.0055;
        pitchRef.current = THREE.MathUtils.clamp(pitchRef.current + lookDelta.dy * 0.0045, 0.06, 1.05);
      }

      ctrl.setMovement({
        forward: Boolean(k.KeyW || k.ArrowUp),
        backward: Boolean(k.KeyS || k.ArrowDown),
        leftward: Boolean(k.KeyA),
        rightward: Boolean(k.KeyD),
        run: Boolean(k.ShiftLeft || k.ShiftRight || store.touchMove.sprint),
        jump: Boolean(k.Space || store.touchAction.jump),
        joystick: { x: store.touchMove.x, y: store.touchMove.y },
      });
    }

    const linvel = ctrl.body.linvel();
    const hSpeed = Math.hypot(linvel.x, linvel.z);
    speedRef.current = hSpeed;
    if (hSpeed > 0.35) {
      headingRef.current = Math.atan2(linvel.x, linvel.z);
    }

    // Over-the-right-shoulder survival camera: ~4.0 m back, slightly right, smooth wall-clip prevention
    const dist = 4.0;
    const targetX = pos.x + Math.cos(yawRef.current) * 0.44;
    const targetY = pos.y + 0.56;
    const targetZ = pos.z - Math.sin(yawRef.current) * 0.44;
    targetVec.set(targetX, targetY, targetZ);

    const horizDist = dist * Math.cos(pitchRef.current);
    const vertDist = dist * Math.sin(pitchRef.current);
    camDesired.set(
      targetX + Math.sin(yawRef.current) * horizDist,
      targetY + vertDist,
      targetZ + Math.cos(yawRef.current) * horizDist,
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
        camDesired.copy(targetVec).addScaledVector(camDir, Math.max(0.75, hits[0].distance - 0.32));
      }
    }

    if (didTeleport) camera.position.copy(camDesired);
    else camera.position.lerp(camDesired, Math.min(1, dt * 14));
    camera.lookAt(targetVec);

    hudSyncTimer.current += dt;
    if (hudSyncTimer.current >= 0.08) {
      const elapsed = hudSyncTimer.current;
      hudSyncTimer.current = 0;

      const region = detectRegion(pos.x, pos.z);
      setPlayerTransform([pos.x, pos.y, pos.z], yawRef.current, region);

      const inRadWater = region === "radiation" && pos.y < -0.5;
      updateSurvivalVitals(elapsed, inRadWater);

      let bestId: string | null = null;
      let bestDist = 6.0;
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

  // Spawn at Greenwoods Trailhead so the quality slice is immediately visible on entry
  return (
    <Ecctrl
      ref={ecctrlRef}
      debug={false}
      position={[-2.0, getTerrainHeight(-2.0, -118) + 1.4, -118]}
      capsuleHalfHeight={0.5}
      capsuleRadius={0.38}
      floatHeight={0.28}
      maxWalkVel={4.6}
      maxRunVel={8.4}
      jumpVel={5.4}
      slopeMaxAngle={1.08}
      autoBalance
    >
      <ScavengerAvatar speedRef={speedRef} headingRef={headingRef} />
    </Ecctrl>
  );
}
