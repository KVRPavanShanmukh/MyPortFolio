import { Suspense, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Physics } from "@react-three/rapier";
import { Bloom, EffectComposer, ToneMapping } from "@react-three/postprocessing";
import { ToneMappingMode } from "postprocessing";
import { Leva } from "leva";
import { useGameStore } from "../state/useGameStore";
import { Hud } from "../ui/Hud";
import { Modals } from "../ui/Modals";
import { ConnectedTerrain } from "./ConnectedTerrain";
import { RegionBlockout } from "./RegionBlockout";
import { PlayerRig } from "./PlayerRig";

function AutoQualityWatcher() {
  const quality = useGameStore((s) => s.quality);
  const setQuality = useGameStore((s) => s.setQuality);
  const frames = useRef(0);
  const elapsed = useRef(0);
  const warmup = useRef(0);
  const lowStreak = useRef(0);

  useFrame((_, dt) => {
    warmup.current += dt;
    frames.current += 1;
    elapsed.current += dt;
    if (elapsed.current >= 2.0) {
      const fps = Math.round(frames.current / elapsed.current);
      frames.current = 0;
      elapsed.current = 0;
      (window as unknown as { __PORTFOLIO_FPS__?: number }).__PORTFOLIO_FPS__ = fps;
      if (warmup.current < 4) return;
      if (fps < 26) {
        lowStreak.current += 1;
        if (lowStreak.current >= 2) {
          lowStreak.current = 0;
          if (quality === "high") setQuality("medium");
          else if (quality === "medium") setQuality("low");
        }
      } else {
        lowStreak.current = 0;
      }
    }
  });
  return null;
}

export default function WorldExperience() {
  const quality = useGameStore((s) => s.quality);

  const dpr: [number, number] = quality === "high" ? [1, 1.5] : quality === "medium" ? [1, 1.15] : [0.85, 1];

  return (
    <div style={{ position: "fixed", inset: 0, overflow: "hidden", background: "#0b1016", touchAction: "none" }}>
      <Leva hidden />
      <Canvas
        shadows={quality !== "low"}
        dpr={dpr}
        camera={{ fov: 56, near: 0.2, far: 480, position: [0, 4.5, 16] }}
        gl={{ antialias: quality !== "low", powerPreference: "high-performance" }}
      >
        <Suspense fallback={null}>
          <AutoQualityWatcher />
          <Physics gravity={[0, -18, 0]}>
            <ConnectedTerrain />
            <RegionBlockout />
            <PlayerRig />
          </Physics>

          {quality !== "low" && (
            <EffectComposer multisampling={0}>
              <Bloom mipmapBlur intensity={0.22} luminanceThreshold={1.0} />
              <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
            </EffectComposer>
          )}
        </Suspense>
      </Canvas>
      <Hud />
      <Modals />
    </div>
  );
}
