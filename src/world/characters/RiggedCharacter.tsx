import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import * as SkeletonUtils from "three/examples/jsm/utils/SkeletonUtils.js";
import { useOptimizedGLTF } from "../loaders/gltfLoaders";
import { assetUrl } from "../../utils/assetUrl";

export function ScavengerAvatar({
  speedRef,
  headingRef,
}: {
  speedRef: React.MutableRefObject<number>;
  headingRef: React.MutableRefObject<number>;
}) {
  const gltf = useOptimizedGLTF(assetUrl("models/characters/scavenger.glb"));
  const groupRef = useRef<THREE.Group>(null);
  const mixerRef = useRef<THREE.AnimationMixer | null>(null);
  const actionsRef = useRef<Record<string, THREE.AnimationAction>>({});
  const currentClip = useRef<string>("idle");

  const cloned = useMemo(() => {
    if (!gltf) return null;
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
    if (!cloned || !gltf) return;
    const mixer = new THREE.AnimationMixer(cloned);
    mixerRef.current = mixer;
    const map: Record<string, THREE.AnimationAction> = {};
    for (const clip of gltf.animations) {
      map[clip.name] = mixer.clipAction(clip);
    }
    actionsRef.current = map;
    if (map.idle) {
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
    const mixer = mixerRef.current;
    const actions = actionsRef.current;
    if (!mixer || !groupRef.current) return;

    const speed = speedRef.current;
    let next = "idle";
    if (speed > 6.2 && actions.run) next = "run";
    else if (speed > 0.45 && actions.walk) next = "walk";

    if (next !== currentClip.current && actions[next]) {
      const prevAction = actions[currentClip.current];
      const nextAction = actions[next];
      nextAction.reset().setEffectiveTimeScale(1).setEffectiveWeight(1).play();
      if (prevAction) prevAction.crossFadeTo(nextAction, 0.18, true);
      currentClip.current = next;
    }

    const active = actions[currentClip.current];
    if (active) {
      if (currentClip.current === "walk") active.timeScale = THREE.MathUtils.clamp(speed / 3.6, 0.65, 1.5);
      else if (currentClip.current === "run") active.timeScale = THREE.MathUtils.clamp(speed / 7.8, 0.75, 1.45);
      else active.timeScale = 1;
    }

    mixer.update(dt);

    // Smoothly turn character toward travel direction
    const targetRot = headingRef.current;
    const cur = groupRef.current.rotation.y;
    const diff = Math.atan2(Math.sin(targetRot - cur), Math.cos(targetRot - cur));
    groupRef.current.rotation.y = cur + diff * Math.min(1, dt * 12);
  });

  if (!cloned) return null;
  return (
    <group ref={groupRef} position={[0, -1.16, 0]}>
      <primitive object={cloned} />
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
  const gltf = useOptimizedGLTF(assetUrl("models/characters/walker.glb"));
  const groupRef = useRef<THREE.Group>(null);
  const mixerRef = useRef<THREE.AnimationMixer | null>(null);
  const wpIdx = useRef(0);
  const pauseTimer = useRef(0);
  const actionsRef = useRef<Record<string, THREE.AnimationAction>>({});
  const currentClip = useRef("walk");

  const cloned = useMemo(() => {
    if (!gltf) return null;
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
    if (!cloned || !gltf) return;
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

  if (!cloned) return null;
  return (
    <group ref={groupRef} position={waypoints[0]}>
      <primitive object={cloned} />
    </group>
  );
}
