import { Suspense } from "react";
import * as THREE from "three";
import { Canvas } from "@react-three/fiber";
import { Physics } from "@react-three/rapier";
import { Hud } from "../ui/Hud";
import { Modals } from "../ui/Modals";
import { WorldEnvironment } from "./WorldEnvironment";
import { ConnectedTerrain } from "./ConnectedTerrain";
import { Foliage } from "./Foliage";
import { BaseCampArea } from "./BaseCampArea";
import { Areas } from "./Areas";
import { PlayerRig } from "./PlayerRig";

export default function WorldExperience() {
  return (
    <div style={{ position: "fixed", inset: 0, overflow: "hidden", background: "#93ccf8", touchAction: "none" }}>
      <Canvas
        shadows
        dpr={[1, 1.5]}
        camera={{ fov: 56, near: 0.2, far: 360, position: [0, 4.2, 16] }}
        gl={{
          antialias: true,
          powerPreference: "high-performance",
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.04,
        }}
      >
        <Suspense fallback={null}>
          <WorldEnvironment />
          <Physics gravity={[0, -18, 0]}>
            <ConnectedTerrain />
            <BaseCampArea />
            <Areas />
            <PlayerRig />
          </Physics>
          <Foliage />
        </Suspense>
      </Canvas>
      <Hud />
      <Modals />
    </div>
  );
}
