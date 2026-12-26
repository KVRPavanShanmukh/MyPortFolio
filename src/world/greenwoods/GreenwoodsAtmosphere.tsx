import { useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { Environment } from "@react-three/drei";
import { useGameStore } from "../../state/useGameStore";
import { assetUrl } from "../../utils/assetUrl";

export function GreenwoodsAtmosphere() {
  const quality = useGameStore((s) => s.quality);
  const currentRegion = useGameStore((s) => s.currentRegion);
  const playerPos = useGameStore((s) => s.playerPos);

  const sunRef = useRef<THREE.DirectionalLight>(null);
  const targetRef = useRef<THREE.Object3D>(new THREE.Object3D());
  const dustRef = useRef<THREE.Points>(null);

  const shadowSize = quality === "high" ? 2048 : 1024;
  const dustCount = quality === "high" ? 280 : 120;

  const dustGeo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    const pos = new Float32Array(dustCount * 3);
    for (let i = 0; i < dustCount; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 46;
      pos[i * 3 + 1] = 0.6 + Math.random() * 7.5;
      pos[i * 3 + 2] = -140 + (Math.random() - 0.5) * 52;
    }
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    return g;
  }, [dustCount]);

  useFrame(({ clock, scene }) => {
    // Keep directional sun shadow frustum centered near player (texel-snapped to avoid shadow shimmer)
    if (sunRef.current) {
      if (!targetRef.current.parent) scene.add(targetRef.current);
      const snap = 0.5;
      const sx = Math.round(playerPos[0] / snap) * snap;
      const sz = Math.round(playerPos[2] / snap) * snap;
      targetRef.current.position.set(sx, playerPos[1], sz);
      targetRef.current.updateMatrixWorld();
      sunRef.current.target = targetRef.current;
      // Warm side sunlight matching greenwoods-1.png (from upper-left/front-west)
      sunRef.current.position.set(sx - 38, playerPos[1] + 52, sz + 26);
    }

    if (dustRef.current) {
      dustRef.current.position.y = Math.sin(clock.elapsedTime * 0.45) * 0.35;
      dustRef.current.rotation.y = clock.elapsedTime * 0.015;
    }
  });

  const isRad = currentRegion === "radiation";

  return (
    <>
      <Environment files={assetUrl("hdris/greenwoods-day.hdr")} background={!isRad} environmentIntensity={isRad ? 0.25 : 0.72} />
      {isRad && <color attach="background" args={["#0b1624"]} />}

      {/* Depth / height atmospheric fog giving distant mountain blue haze */}
      <fogExp2 attach="fog" args={[isRad ? "#142636" : "#a9c0d4", isRad ? 0.014 : 0.0068]} />

      <hemisphereLight args={["#cde2f5", "#3d392a", isRad ? 0.25 : 0.42]} />

      <directionalLight
        ref={sunRef}
        intensity={isRad ? 0.65 : 2.6}
        color={isRad ? "#79a8d8" : "#fff1d6"}
        castShadow={quality !== "low"}
        shadow-mapSize-width={shadowSize}
        shadow-mapSize-height={shadowSize}
        shadow-camera-near={5}
        shadow-camera-far={165}
        shadow-camera-left={-36}
        shadow-camera-right={36}
        shadow-camera-top={36}
        shadow-camera-bottom={-36}
        shadow-bias={-0.00035}
        shadow-normalBias={0.025}
      />

      {/* Floating dust motes */}
      <points ref={dustRef} geometry={dustGeo}>
        <pointsMaterial size={0.07} color="#fef3c7" transparent opacity={0.45} sizeAttenuation depthWrite={false} />
      </points>
    </>
  );
}
