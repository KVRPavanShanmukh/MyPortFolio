import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { RigidBody, CuboidCollider } from "@react-three/rapier";
import { getTerrainHeight } from "../../data/worldLayout";
import { useOptimizedGLTF } from "../loaders/gltfLoaders";
import { assetUrl } from "../../utils/assetUrl";

function createTelemetryScreenTexture(mode: "graph" | "radar"): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 320;
  const ctx = c.getContext("2d")!;

  ctx.fillStyle = "#06161d";
  ctx.fillRect(0, 0, 512, 320);

  ctx.strokeStyle = "rgba(56, 189, 248, 0.25)";
  ctx.lineWidth = 1;
  for (let x = 0; x < 512; x += 32) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 320);
    ctx.stroke();
  }
  for (let y = 0; y < 320; y += 32) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(512, y);
    ctx.stroke();
  }

  ctx.fillStyle = "#38bdf8";
  ctx.font = "bold 20px monospace";
  ctx.fillText(mode === "graph" ? "CONSENSUS TELEMETRY [ABM]" : "NODE TOPOLOGY / GINI", 22, 34);

  if (mode === "graph") {
    ctx.strokeStyle = "#22d3ee";
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let x = 24; x < 488; x += 12) {
      const y = 180 + Math.sin(x * 0.04) * 44 + Math.cos(x * 0.11) * 20;
      if (x === 24) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    ctx.strokeStyle = "#84cc16";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    for (let x = 24; x < 488; x += 14) {
      const y = 215 + Math.cos(x * 0.05) * 30;
      if (x === 24) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  } else {
    ctx.strokeStyle = "#2dd4bf";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(256, 175, 92, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(256, 175, 48, 0, Math.PI * 2);
    ctx.stroke();
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const nx = 256 + Math.cos(a) * 92;
      const ny = 175 + Math.sin(a) * 92;
      ctx.beginPath();
      ctx.moveTo(256, 175);
      ctx.lineTo(nx, ny);
      ctx.stroke();
      ctx.fillStyle = i === 2 ? "#f97316" : "#a3e635";
      ctx.beginPath();
      ctx.arc(nx, ny, 9, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function RadioStationLandmark() {
  const gltf = useOptimizedGLTF(assetUrl("models/greenwoods/radio-station.glb"));

  const stationPos: [number, number, number] = [6.5, getTerrainHeight(6.5, -142) - 0.18, -142];
  // Rotate so the open shed doorway (-Z in local coords) faces SW directly toward the trail & approaching player
  const stationRotY = Math.PI + 0.58;

  const modelClone = useMemo(() => {
    if (!gltf) return null;
    const c = gltf.scene.clone(true);
    c.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const m = obj as THREE.Mesh;
        m.castShadow = true;
        m.receiveShadow = true;
        m.userData.camCollider = true;
      }
    });
    return c;
  }, [gltf]);

  const screenA = useMemo(() => createTelemetryScreenTexture("graph"), []);
  const screenB = useMemo(() => createTelemetryScreenTexture("radar"), []);

  useEffect(() => {
    return () => {
      screenA.dispose();
      screenB.dispose();
    };
  }, [screenA, screenB]);

  const pulseRef = useRef<THREE.PointLight>(null);
  useFrame(({ clock }) => {
    if (pulseRef.current) {
      pulseRef.current.intensity = 2.6 + Math.sin(clock.elapsedTime * 3.0) * 0.45;
    }
  });

  return (
    <group position={stationPos} rotation={[0, stationRotY, 0]} name="hero-radio-station">
      {modelClone && <primitive object={modelClone} />}

      {/* Glowing Monitor Overlays aligned with the dual monitors inside the shed (facing -Z open doorway) */}
      <mesh position={[-1.82, 1.66, 0.25]} rotation={[0, Math.PI, 0]}>
        <planeGeometry args={[0.68, 0.4]} />
        <meshBasicMaterial map={screenA} toneMapped={false} />
      </mesh>
      <mesh position={[-1.06, 1.66, 0.25]} rotation={[0, Math.PI, 0]}>
        <planeGeometry args={[0.68, 0.4]} />
        <meshBasicMaterial map={screenB} toneMapped={false} />
      </mesh>

      {/* Soft cyan-green monitor bounce light inside the shed */}
      <pointLight ref={pulseRef} position={[-1.4, 2.0, -0.25]} color="#5eead4" intensity={4.0} distance={9.0} decay={2} />

      {/* Simple invisible Rapier colliders (tower footing on +X, shed back/side walls, leaving -Z shed doorway open) */}
      <RigidBody type="fixed">
        {/* Lattice tower base (+X) */}
        <CuboidCollider args={[1.1, 4.5, 1.1]} position={[2.2, 4.5, 0.1]} />
        {/* Shed back wall (+Z) */}
        <CuboidCollider args={[2.1, 1.5, 0.25]} position={[-1.4, 1.5, 1.45]} />
        {/* Shed outer side wall (-X) */}
        <CuboidCollider args={[0.25, 1.5, 1.8]} position={[-3.3, 1.5, 0.1]} />
        {/* Desk inside shed */}
        <CuboidCollider args={[1.2, 0.55, 0.45]} position={[-1.35, 0.55, 0.4]} />
      </RigidBody>
    </group>
  );
}
