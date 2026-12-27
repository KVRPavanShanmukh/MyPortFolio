import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { useTexture } from "@react-three/drei";
import * as SkeletonUtils from "three/examples/jsm/utils/SkeletonUtils.js";
import { useMeshoptGLTF } from "./gltfLoader";
import { useGameStore } from "../state/useGameStore";

function PlayerRiderModel({ costume }: { costume: "armour" | "employee" }) {
  const scavengerGltf = useMeshoptGLTF("./models/characters/scavenger.glb");
  const employeeGltf = useMeshoptGLTF("./models/characters/employee.glb");
  const empTex = useTexture("./models/characters/tex/emp_diff.webp");

  useMemo(() => {
    empTex.flipY = false;
    empTex.colorSpace = THREE.SRGBColorSpace;
    empTex.needsUpdate = true;
  }, [empTex]);

  const mixerRef = useRef<THREE.AnimationMixer | null>(null);

  const activeGltf = costume === "armour" ? scavengerGltf : employeeGltf;

  const cloned = useMemo(() => {
    const clone = SkeletonUtils.clone(activeGltf.scene);
    clone.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const m = obj as THREE.Mesh;
        m.castShadow = true;
        m.receiveShadow = true;
        if (costume === "armour") {
          const mats = Array.isArray(m.material) ? m.material : [m.material];
          for (const rawMat of mats) {
            if (rawMat && (rawMat as THREE.MeshStandardMaterial).isMeshStandardMaterial) {
              const mat = rawMat.clone() as THREE.MeshStandardMaterial;
              mat.color.setRGB(3.1, 3.3, 3.7);
              mat.metalness = 0.58;
              mat.roughness = 0.28;
              mat.envMapIntensity = 2.6;
              mat.needsUpdate = true;
              m.material = mat;
            }
          }
        } else {
          const nm = (m.name || "").toLowerCase();
          const isHair = nm.includes("hair") || nm.includes("eyelash");
          m.material = new THREE.MeshStandardMaterial({
            map: isHair ? null : empTex,
            color: isHair ? "#1f1814" : "#ffffff",
            roughness: isHair ? 0.85 : 0.72,
            metalness: 0.04,
          });
        }
      }
    });
    return clone;
  }, [activeGltf, costume, empTex]);

  useEffect(() => {
    const mixer = new THREE.AnimationMixer(cloned);
    mixerRef.current = mixer;
    const idleClip = activeGltf.animations.find((a) => a.name === "idle") ?? activeGltf.animations[0];
    if (idleClip) mixer.clipAction(idleClip).reset().play();
    return () => {
      mixer.stopAllAction();
      mixer.uncacheRoot(cloned);
    };
  }, [cloned, activeGltf]);

  useFrame((_, rawDt) => {
    mixerRef.current?.update(Math.min(rawDt, 0.05));
  });

  return <primitive object={cloned} scale={costume === "employee" ? 0.01 : 1} />;
}

export function ScavengerOnHoverboard({
  speedRef,
  headingRef,
  boostingRef,
}: {
  speedRef: React.MutableRefObject<number>;
  headingRef: React.MutableRefObject<number>;
  boostingRef: React.MutableRefObject<boolean>;
}) {
  const costume = useGameStore((s) => s.costume);
  const rootRef = useRef<THREE.Group>(null);
  const tiltRef = useRef<THREE.Group>(null);
  const thrusterMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const hoverPhase = useRef(0);

  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 0.05);
    hoverPhase.current += dt * (boostingRef.current ? 6.5 : 3.2);

    if (rootRef.current && tiltRef.current) {
      // Smoothly turn hoverboard + rider toward direction of travel
      const targetRot = headingRef.current;
      const cur = rootRef.current.rotation.y;
      const diff = Math.atan2(Math.sin(targetRot - cur), Math.cos(targetRot - cur));
      rootRef.current.rotation.y = cur + diff * Math.min(1, dt * 12);

      // Gentle hover bob + lean into speed/turns
      const speedRatio = Math.min(1, speedRef.current / 14);
      const bob = Math.sin(hoverPhase.current) * 0.045;
      tiltRef.current.position.y = 0.2 + bob;
      tiltRef.current.rotation.x = THREE.MathUtils.lerp(tiltRef.current.rotation.x, speedRatio * 0.09, Math.min(1, dt * 8));
      tiltRef.current.rotation.z = THREE.MathUtils.lerp(
        tiltRef.current.rotation.z,
        THREE.MathUtils.clamp(-diff * 0.45, -0.26, 0.26),
        Math.min(1, dt * 8),
      );
    }

    if (thrusterMatRef.current) {
      const targetEmissive = boostingRef.current ? 3.2 : 1.4;
      thrusterMatRef.current.emissiveIntensity = THREE.MathUtils.lerp(
        thrusterMatRef.current.emissiveIntensity,
        targetEmissive,
        Math.min(1, dt * 10),
      );
    }
  });

  return (
    <group ref={rootRef}>
      <group ref={tiltRef} position={[0, 0.2, 0]}>
        {/* Sculpted Hoverboard (forward is +Z) */}
        <group position={[0, 0, 0]}>
          {/* Main sleek board deck */}
          <mesh castShadow receiveShadow>
            <boxGeometry args={[0.48, 0.075, 1.45]} />
            <meshStandardMaterial color="#1e293b" metalness={0.7} roughness={0.28} envMapIntensity={1.5} />
          </mesh>
          {/* Tapered nose fin (+Z) */}
          <mesh position={[0, 0.015, 0.78]} rotation={[0.15, 0, 0]} castShadow>
            <coneGeometry args={[0.24, 0.36, 4]} />
            <meshStandardMaterial color="#0ea5e9" metalness={0.6} roughness={0.3} />
          </mesh>
          {/* Gold/emerald side trim rails */}
          <mesh position={[-0.25, 0.01, 0]}>
            <boxGeometry args={[0.04, 0.055, 1.38]} />
            <meshStandardMaterial color="#f59e0b" metalness={0.8} roughness={0.25} />
          </mesh>
          <mesh position={[0.25, 0.01, 0]}>
            <boxGeometry args={[0.04, 0.055, 1.38]} />
            <meshStandardMaterial color="#f59e0b" metalness={0.8} roughness={0.25} />
          </mesh>
          {/* Under-deck glowing hover pads + rear thruster */}
          <mesh position={[0, -0.05, 0.36]}>
            <cylinderGeometry args={[0.16, 0.18, 0.04, 16]} />
            <meshStandardMaterial ref={thrusterMatRef} color="#22d3ee" emissive="#06b6d4" emissiveIntensity={1.4} />
          </mesh>
          <mesh position={[0, -0.05, -0.4]}>
            <cylinderGeometry args={[0.16, 0.18, 0.04, 16]} />
            <meshStandardMaterial color="#22d3ee" emissive="#06b6d4" emissiveIntensity={1.4} />
          </mesh>
          <mesh position={[0, 0.02, -0.76]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.12, 0.08, 0.18, 12]} />
            <meshStandardMaterial color="#38bdf8" emissive="#0ea5e9" emissiveIntensity={1.8} />
          </mesh>
        </group>

        {/* Active Costume Rider (Armour or IT Employee) standing on the Hoverboard */}
        <pointLight position={[0, 2.2, -1.2]} intensity={2.2} distance={5} color="#dbeafe" />
        <group position={[0, 0.04, 0]}>
          <PlayerRiderModel costume={costume} />
        </group>
      </group>
    </group>
  );
}

export function PatrollingWalker({
  waypoints,
  speed = 1.35,
}: {
  waypoints: [number, number, number][];
  speed?: number;
}) {
  const gltf = useMeshoptGLTF("./models/characters/walker.glb");
  const groupRef = useRef<THREE.Group>(null);
  const mixerRef = useRef<THREE.AnimationMixer | null>(null);
  const wpIdx = useRef(0);
  const pauseTimer = useRef(0);
  const actionsRef = useRef<Record<string, THREE.AnimationAction>>({});
  const currentClip = useRef("walk");

  const cloned = useMemo(() => {
    const clone = SkeletonUtils.clone(gltf.scene);
    clone.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const m = obj as THREE.Mesh;
        m.castShadow = true;
        m.receiveShadow = true;
      }
    });
    return clone;
  }, [gltf]);

  useEffect(() => {
    const mixer = new THREE.AnimationMixer(cloned);
    mixerRef.current = mixer;
    const map: Record<string, THREE.AnimationAction> = {};
    for (const clip of gltf.animations) {
      map[clip.name] = mixer.clipAction(clip);
    }
    actionsRef.current = map;
    if (map.walk) {
      map.walk.reset().play();
      currentClip.current = "walk";
    } else if (map.idle) {
      map.idle.reset().play();
      currentClip.current = "idle";
    }
    return () => {
      mixer.stopAllAction();
      mixer.uncacheRoot(cloned);
    };
  }, [cloned, gltf]);

  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 0.05);
    const g = groupRef.current;
    const mixer = mixerRef.current;
    if (!g || !mixer || waypoints.length < 2) return;

    const actions = actionsRef.current;
    if (pauseTimer.current > 0) {
      pauseTimer.current -= dt;
      if (currentClip.current !== "idle" && actions.idle) {
        actions[currentClip.current]?.crossFadeTo(actions.idle.reset().play(), 0.25, true);
        currentClip.current = "idle";
      }
    } else {
      if (currentClip.current !== "walk" && actions.walk) {
        actions[currentClip.current]?.crossFadeTo(actions.walk.reset().play(), 0.25, true);
        currentClip.current = "walk";
      }
      const target = waypoints[wpIdx.current];
      const dx = target[0] - g.position.x;
      const dz = target[2] - g.position.z;
      const dist = Math.hypot(dx, dz);
      if (dist < 0.35) {
        wpIdx.current = (wpIdx.current + 1) % waypoints.length;
        pauseTimer.current = 1.6;
      } else {
        const step = Math.min(dist, speed * dt);
        g.position.x += (dx / dist) * step;
        g.position.z += (dz / dist) * step;
        g.position.y = THREE.MathUtils.lerp(g.position.y, target[1], Math.min(1, dt * 8));
        const yaw = Math.atan2(dx, dz);
        const cur = g.rotation.y;
        const diff = Math.atan2(Math.sin(yaw - cur), Math.cos(yaw - cur));
        g.rotation.y = cur + diff * Math.min(1, dt * 6);
        if (actions.walk) actions.walk.timeScale = speed / 1.35;
      }
    }
    mixer.update(dt);
  });

  return (
    <group ref={groupRef} position={waypoints[0]}>
      <primitive object={cloned} />
    </group>
  );
}
