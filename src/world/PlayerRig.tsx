import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame, useThree } from "@react-three/fiber";
import { Ecctrl, type EcctrlHandle } from "ecctrl";
import { INTERACTABLES, OUTFIT_META, detectRegion, getTerrainHeight } from "../data/worldLayout";
import { useGameStore } from "../state/useGameStore";

function PlayerBlockoutAvatar() {
  const outfit = useGameStore((s) => s.outfit);
  const meta = OUTFIT_META[outfit];

  return (
    <group position={[0, -1.14, 0]}>
      {/* Legs */}
      <mesh position={[-0.14, 0.44, 0]} castShadow>
        <capsuleGeometry args={[0.1, 0.62, 6, 10]} />
        <meshStandardMaterial color="#1f242a" roughness={0.88} />
      </mesh>
      <mesh position={[0.14, 0.44, 0]} castShadow>
        <capsuleGeometry args={[0.1, 0.62, 6, 10]} />
        <meshStandardMaterial color="#1f242a" roughness={0.88} />
      </mesh>
      {/* Torso */}
      <mesh position={[0, 1.12, 0]} castShadow>
        <capsuleGeometry args={[0.24, 0.52, 8, 12]} />
        <meshStandardMaterial color={meta.primaryHex} roughness={0.78} metalness={outfit === "scrap" ? 0.45 : 0.12} />
      </mesh>
      {/* Quarry Raider white asymmetric shoulder plate */}
      {outfit === "raider" && (
        <mesh position={[0.3, 1.38, 0]} castShadow>
          <sphereGeometry args={[0.16, 10, 10]} />
          <meshStandardMaterial color="#e5e7eb" roughness={0.5} metalness={0.3} />
        </mesh>
      )}
      {/* Scale armour pauldrons */}
      {outfit === "scale" && (
        <>
          <mesh position={[-0.31, 1.38, 0]} castShadow>
            <coneGeometry args={[0.16, 0.28, 6]} />
            <meshStandardMaterial color="#8a8f7e" roughness={0.55} metalness={0.5} />
          </mesh>
          <mesh position={[0.31, 1.38, 0]} castShadow>
            <coneGeometry args={[0.16, 0.28, 6]} />
            <meshStandardMaterial color="#8a8f7e" roughness={0.55} metalness={0.5} />
          </mesh>
        </>
      )}
      {/* Backpack */}
      <mesh position={[0, 1.15, -0.25]} castShadow>
        <boxGeometry args={[0.38, 0.52, 0.2]} />
        <meshStandardMaterial color={meta.accentHex} roughness={0.85} />
      </mesh>
      {/* Head */}
      <mesh position={[0, 1.66, 0]} castShadow>
        <sphereGeometry args={[0.17, 12, 12]} />
        <meshStandardMaterial color={outfit === "scrap" ? "#7a442d" : "#c69474"} roughness={0.72} />
      </mesh>
      {/* Arms */}
      <mesh position={[-0.31, 1.12, 0]} castShadow>
        <capsuleGeometry args={[0.075, 0.48, 6, 8]} />
        <meshStandardMaterial color={meta.primaryHex} roughness={0.82} />
      </mesh>
      <mesh position={[0.31, 1.12, 0]} castShadow>
        <capsuleGeometry args={[0.075, 0.48, 6, 8]} />
        <meshStandardMaterial color={meta.primaryHex} roughness={0.82} />
      </mesh>
    </group>
  );
}

export function PlayerRig() {
  const ecctrlRef = useRef<EcctrlHandle>(null);
  const keys = useRef<Record<string, boolean>>({});
  const yawRef = useRef(0);
  const pitchRef = useRef(0.32);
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

    if (item.kind === "npc") openPanel({ type: "about" });
    else if (item.kind === "resume") openPanel({ type: "about" });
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

  // Keyboard & mouse-drag orbit bindings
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
      pitchRef.current = THREE.MathUtils.clamp(pitchRef.current + dy * 0.0045, 0.08, 1.15);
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

  // Listen to touch interact trigger
  const touchInteract = useGameStore((s) => s.touchAction.interact);
  useEffect(() => {
    if (touchInteract) triggerInteract();
  }, [touchInteract]);

  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 0.05);
    const ctrl = ecctrlRef.current;
    if (!ctrl || !ctrl.body) return;

    // Handle Fast Travel / Unstuck Teleports
    let didTeleport = false;
    if (teleportQueue) {
      const [tx, ty, tz] = teleportQueue.position;
      const groundY = getTerrainHeight(tx, tz);
      ctrl.body.setTranslation({ x: tx, y: Math.max(ty, groundY + 1.4), z: tz }, true);
      ctrl.body.setLinvel({ x: 0, y: 0, z: 0 }, true);
      if (teleportQueue.yaw !== undefined) yawRef.current = teleportQueue.yaw;
      consumeTeleport();
      didTeleport = true;
    }

    const store = useGameStore.getState();

    // Unstuck safety net
    const pos = ctrl.body.translation();
    if (pos.y < -25 || Math.abs(pos.x) > 276 || Math.abs(pos.z) > 276) {
      const safeX = THREE.MathUtils.clamp(pos.x, -260, 260);
      const safeZ = THREE.MathUtils.clamp(pos.z, -260, 260);
      ctrl.body.setTranslation({ x: safeX, y: getTerrainHeight(safeX, safeZ) + 2, z: safeZ }, true);
      ctrl.body.setLinvel({ x: 0, y: 0, z: 0 }, true);
    }

    // Feed movement into Ecctrl (frozen while modal is open)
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
      // Support Q/E? E is interact; ArrowLeft/ArrowRight rotate camera smoothly too
      if (k.ArrowLeft) yawRef.current += dt * 1.9;
      if (k.ArrowRight) yawRef.current -= dt * 1.9;

      const lookDelta = store.consumeTouchLookDelta();
      if (lookDelta.dx !== 0 || lookDelta.dy !== 0) {
        yawRef.current -= lookDelta.dx * 0.0055;
        pitchRef.current = THREE.MathUtils.clamp(pitchRef.current + lookDelta.dy * 0.0045, 0.08, 1.15);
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

    // Smooth 3rd-person follow camera + three-mesh-bvh raycast wall-clip prevention
    const dist = 4.9;
    const targetX = pos.x + Math.cos(yawRef.current) * 0.35;
    const targetY = pos.y + 1.05;
    const targetZ = pos.z - Math.sin(yawRef.current) * 0.35;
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
        camDesired.copy(targetVec).addScaledVector(camDir, Math.max(0.8, hits[0].distance - 0.35));
      }
    }

    if (didTeleport) {
      camera.position.copy(camDesired);
    } else {
      camera.position.lerp(camDesired, Math.min(1, dt * 14));
    }
    camera.lookAt(targetVec);

    // Sync HUD telemetry + proximity interactables + radiation water check every ~80 ms
    hudSyncTimer.current += dt;
    if (hudSyncTimer.current >= 0.08) {
      const elapsed = hudSyncTimer.current;
      hudSyncTimer.current = 0;

      const region = detectRegion(pos.x, pos.z);
      setPlayerTransform([pos.x, pos.y, pos.z], yawRef.current, region);

      const inRadWater = region === "radiation" && pos.y < -0.5;
      updateSurvivalVitals(elapsed, inRadWater);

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

  return (
    <Ecctrl
      ref={ecctrlRef}
      debug={false}
      position={[0, 2.2, 10]}
      capsuleHalfHeight={0.5}
      capsuleRadius={0.38}
      floatHeight={0.28}
      maxWalkVel={7.2}
      maxRunVel={12.5}
      jumpVel={5.5}
      slopeMaxAngle={1.08}
      autoBalance
    >
      <PlayerBlockoutAvatar />
    </Ecctrl>
  );
}
