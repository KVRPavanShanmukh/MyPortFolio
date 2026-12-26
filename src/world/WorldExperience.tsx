import { Suspense, useMemo, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Physics } from "@react-three/rapier";
import { Bloom, BrightnessContrast, EffectComposer, HueSaturation, N8AO, SMAA, ToneMapping } from "@react-three/postprocessing";
import { ToneMappingMode } from "postprocessing";
import { Leva } from "leva";
import { getTerrainHeight } from "../data/worldLayout";
import { useGameStore } from "../state/useGameStore";
import { Hud } from "../ui/Hud";
import { Modals } from "../ui/Modals";
import { ConnectedTerrain } from "./ConnectedTerrain";
import { RegionBlockout } from "./RegionBlockout";
import { PlayerRig } from "./PlayerRig";
import { GreenwoodsAtmosphere } from "./greenwoods/GreenwoodsAtmosphere";
import { GreenwoodsTerrain } from "./greenwoods/GreenwoodsTerrain";
import { GreenwoodsFoliage } from "./greenwoods/GreenwoodsFoliage";
import { RadioStationLandmark } from "./greenwoods/RadioStationLandmark";
import { PatrollingWalker } from "./characters/RiggedCharacter";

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
      if (warmup.current < 14) return;
      if (fps < 16) {
        lowStreak.current += 1;
        if (lowStreak.current >= 3) {
          lowStreak.current = 0;
          if (quality === "high") setQuality("medium");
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
  const currentRegion = useGameStore((s) => s.currentRegion);
  const dpr: [number, number] = quality === "high" ? [1, 1.5] : quality === "medium" ? [1, 1.15] : [0.85, 1];

  const walkerPath = useMemo<[number, number, number][]>(() => {
    const pts: [number, number][] = [
      [-1.8, -142],
      [-0.4, -150],
      [-3.4, -152],
      [-4.0, -142],
    ];
    return pts.map(([x, z]) => [x, getTerrainHeight(x, z), z]);
  }, []);

  const initialY = useMemo(() => getTerrainHeight(-2.0, -118) + 2.2, []);

  return (
    <div style={{ position: "fixed", inset: 0, overflow: "hidden", background: "#0b1016", touchAction: "none" }}>
      <Leva hidden />
      <Canvas
        shadows={quality !== "low"}
        dpr={dpr}
        camera={{ fov: 55, near: 0.15, far: 480, position: [-2.8, initialY + 1.6, -114] }}
        gl={{ antialias: false, powerPreference: "high-performance" }}
      >
        <Suspense fallback={null}>
          <AutoQualityWatcher />
          <GreenwoodsAtmosphere />

          <Physics gravity={[0, -18, 0]}>
            <ConnectedTerrain />
            <GreenwoodsTerrain />
            <GreenwoodsFoliage />
            <RadioStationLandmark />
            <RegionBlockout />
            <PlayerRig />
          </Physics>

          <PatrollingWalker waypoints={walkerPath} speed={1.25} />

          <EffectComposer multisampling={0}>
            {quality === "high" && (
              <N8AO halfRes aoRadius={0.65} intensity={1.35} distanceFalloff={0.85} quality="medium" />
            )}
            <Bloom mipmapBlur intensity={0.18} luminanceThreshold={1.08} />
            <BrightnessContrast
              brightness={currentRegion === "radiation" ? -0.04 : -0.015}
              contrast={currentRegion === "quarry" ? 0.12 : 0.08}
            />
            <HueSaturation saturation={currentRegion === "radiation" ? -0.1 : 0.08} />
            <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
            <SMAA />
          </EffectComposer>
        </Suspense>
      </Canvas>
      <Hud />
      <Modals />
    </div>
  );
}
