import { Suspense, useMemo, useState } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { Text, useTexture } from "@react-three/drei";
import { RigidBody } from "@react-three/rapier";
import {
  AREA_CENTERS,
  AREA_DIRS,
  INTERACTABLES,
  getTerrainHeight,
} from "../data/worldLayout";
import { useGameStore } from "../state/useGameStore";
import { openInteractable } from "./PlayerRig";
import { HandcraftedQuarry } from "./QuarryModel";
import {
  AmberCoreBuilding,
  AzuriteFrameworksBuilding,
  CobaltLanguagesBuilding,
  CrimsonDevOpsBuilding,
  ExperienceOfficeBuilding,
} from "./QuarryBuildings";
import { QuarrySurroundings } from "./QuarrySurroundings";
import { CitySkyline } from "./burlington/CitySkyline";
import { PostOffice } from "./burlington/PostOffice";
import { Supermarket } from "./burlington/Supermarket";
import { PortfolioTower } from "./burlington/PortfolioTower";
import { BurlingtonPeople } from "./burlington/BurlingtonPeople";
import { BurlingtonMall } from "./burlington/BurlingtonMall";
import { GW_POS } from "./greenwoods/greenwoodsLayout";
import {
  BankBridge,
  ChemicalLab,
  FarmlandPlot,
  GreenwoodBank,
  GreenwoodsCheckpost,
  GreenwoodsOutpost,
  GreenwoodsWindmills,
  RadioStation,
  SecurityStation,
  SplitHillRocks,
} from "./greenwoods/GreenwoodsLandmarks";
import { GreenwoodsFarmers } from "./greenwoods/GreenwoodsFarmers";
import { GreenwoodsCreatures } from "./greenwoods/GreenwoodsCreatures";

function clickItem(id: string) {
  return (e: { delta: number; stopPropagation: () => void }) => {
    if (e.delta > 6) return;
    e.stopPropagation();
    const it = INTERACTABLES.find((x) => x.id === id);
    if (it) openInteractable(it);
  };
}

function Signboard({
  position,
  rotationY = 0,
  title,
  lines,
  accent = "#0284c7",
  width = 3.4,
  height = 1.6,
  onClick,
}: {
  position: [number, number, number];
  rotationY?: number;
  title: string;
  lines: string[];
  accent?: string;
  width?: number;
  height?: number;
  onClick?: (e: { delta: number; stopPropagation: () => void }) => void;
}) {
  return (
    <group position={position} rotation={[0, rotationY, 0]} onClick={onClick}>
      <mesh position={[-width * 0.36, 1.0, 0]} castShadow>
        <cylinderGeometry args={[0.07, 0.08, 2.0, 6]} />
        <meshStandardMaterial color="#5c4028" roughness={0.9} />
      </mesh>
      <mesh position={[width * 0.36, 1.0, 0]} castShadow>
        <cylinderGeometry args={[0.07, 0.08, 2.0, 6]} />
        <meshStandardMaterial color="#5c4028" roughness={0.9} />
      </mesh>
      <mesh position={[0, 1.6 + height / 2, 0]} castShadow userData={{ camCollider: true }}>
        <boxGeometry args={[width, height, 0.16]} />
        <meshStandardMaterial color="#ffffff" roughness={0.65} />
      </mesh>
      <mesh position={[0, 1.6 + height - 0.1, 0.01]}>
        <boxGeometry args={[width, 0.18, 0.17]} />
        <meshStandardMaterial color={accent} roughness={0.45} />
      </mesh>
      <Text
        position={[0, 1.6 + height * 0.68, 0.1]}
        fontSize={0.25}
        maxWidth={width - 0.3}
        color="#0f172a"
        anchorX="center"
        anchorY="middle"
        textAlign="center"
      >
        {title}
      </Text>
      <Text
        position={[0, 1.6 + height * 0.28, 0.1]}
        fontSize={0.17}
        maxWidth={width - 0.3}
        color="#475569"
        anchorX="center"
        anchorY="middle"
        textAlign="center"
        lineHeight={1.35}
      >
        {lines.join("\n")}
      </Text>
    </group>
  );
}

function FlyingBird({ index }: { index: number }) {
  const ref = useMemo(() => ({ current: null as THREE.Group | null }), []);
  useFrame(({ clock }) => {
    const g = ref.current;
    if (!g) return;
    const t = clock.getElapsedTime() * 0.35 + index * 1.1;
    const r = 18 + (index % 3) * 9;
    g.position.set(Math.cos(t) * r, 24 + Math.sin(t * 2.1 + index) * 2.5, -42 + Math.sin(t) * r);
    g.rotation.y = -t;
    g.rotation.z = Math.sin(t * 10 + index) * 0.25;
  });
  return (
    <group ref={(el) => { ref.current = el; }}>
      <mesh rotation={[0, 0, 0.25]} position={[-0.4, 0, 0]}>
        <boxGeometry args={[0.85, 0.04, 0.22]} />
        <meshBasicMaterial color="#1e293b" />
      </mesh>
      <mesh rotation={[0, 0, -0.25]} position={[0.4, 0, 0]}>
        <boxGeometry args={[0.85, 0.04, 0.22]} />
        <meshBasicMaterial color="#1e293b" />
      </mesh>
    </group>
  );
}

/* ================= GREENWOODS (North: Stage 1 rebuild — zero animals, zero box farmers) ================= */
function GreenwoodsArea({ active: _active }: { active: boolean }) {
  const [cx, cz] = AREA_CENTERS.greenwoods;
  const gwY = (lx: number, lz: number) => getTerrainHeight(cx + lx, cz + lz);

  return (
    <group position={[cx, 0, cz]} rotation={[0, AREA_DIRS.greenwoods.yaw, 0]} name="area-greenwoods">
      {/* Closed slope-following 4 m stone compound wall + exact toll gate (captcha) */}
      <GreenwoodsCheckpost />

      {/* Hand-built Radio Station & Greenwoods Outpost (sunk stone foundations, zero GLBs!) */}
      <RadioStation position={GW_POS.radioStation} />
      <GreenwoodsOutpost position={GW_POS.outpost} />

      {/* Distant ridge windmills, solid 3D bridge to Bank & rocky crags embedded into Split Hill knife-cut walls */}
      <GreenwoodsWindmills />
      <BankBridge />
      <GreenwoodBank />
      <SecurityStation />
      <FarmlandPlot />
      <SplitHillRocks />
      <ChemicalLab />
      <GreenwoodsFarmers />
      <GreenwoodsCreatures />

      {/* Flocks of simple gliding birds flying overhead in Greenwoods */}
      {[0, 1, 2, 3, 4, 5].map((bi) => (
        <FlyingBird key={bi} index={bi} />
      ))}

      {/* 5 Project Signboards (title + ONE short line of context, clear & reachable from road!) */}
      <Signboard
        position={[GW_POS.projLedger[0] + 4.0, gwY(GW_POS.projLedger[0] + 4.0, GW_POS.projLedger[1]), GW_POS.projLedger[1]]}
        rotationY={-0.3}
        title="01 Distributed Ledger ABM"
        lines={["Adversarial blockchain network simulation"]}
        accent="#0284c7"
        onClick={clickItem("int-proj-ledger")}
      />
      <Signboard
        position={[GW_POS.projSecurity[0] + 6.5, gwY(GW_POS.projSecurity[0] + 6.5, GW_POS.projSecurity[1] + 2.0), GW_POS.projSecurity[1] + 2.0]}
        rotationY={0.7}
        title="02 SelectShans - RDT"
        lines={["Real-time ransomware detection system"]}
        accent="#65a30d"
        onClick={clickItem("int-proj-selectshans")}
      />
      <Signboard
        position={[GW_POS.projBank[0], gwY(GW_POS.projBank[0], GW_POS.projBank[1] + 7.2), GW_POS.projBank[1] + 7.2]}
        rotationY={0}
        title="03 My Khata - Ledger System"
        lines={["Secure banking & transaction ledger"]}
        accent="#e11d48"
        onClick={clickItem("int-proj-khata")}
      />
      <Signboard
        position={[GW_POS.projPeepal[0] + 3.8, gwY(GW_POS.projPeepal[0] + 3.8, GW_POS.projPeepal[1] + 2.8), GW_POS.projPeepal[1] + 2.8]}
        rotationY={0.55}
        title="04 LexiTree - AVL Word Counter"
        lines={["Balanced tree text frequency analyzer"]}
        accent="#2563eb"
        onClick={clickItem("int-proj-lexitree")}
      />
      <Signboard
        position={[GW_POS.projFarmland[0] + 13.5, gwY(GW_POS.projFarmland[0] + 13.5, GW_POS.projFarmland[1] + 5.5), GW_POS.projFarmland[1] + 5.5]}
        rotationY={-0.35}
        title="05 Rythu Mitra"
        lines={["Multilingual voice assistant for farmers"]}
        accent="#059669"
        onClick={clickItem("int-proj-rythu")}
      />
    </group>
  );
}

/* ================= QUARRY (South-East 120 deg: enlarged yard ~62x56m) ================= */
function QuarryArea({ active: _active }: { active: boolean }) {
  const quarryTex = useTexture("./textures/world/quarry_earth_diff.webp");
  useMemo(() => {
    quarryTex.wrapS = quarryTex.wrapT = THREE.RepeatWrapping;
    quarryTex.repeat.set(9, 9);
    quarryTex.colorSpace = THREE.SRGBColorSpace;
  }, [quarryTex]);

  const [cx, cz] = AREA_CENTERS.quarry;
  const cy = getTerrainHeight(cx, cz);

  return (
    <group position={[cx, cy, cz]} rotation={[0, AREA_DIRS.quarry.yaw, 0]} name="area-quarry">
      {/* Enlarged Quarry ochre ground */}
      <mesh position={[0, 0.04, -6.0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[64, 58]} />
        <meshStandardMaterial map={quarryTex} color="#e2bc8e" roughness={0.94} />
      </mesh>
      {/* Clear entrance road leading straight toward landmark */}
      <mesh position={[0, 0.06, 13.5]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[6.4, 18]} />
        <meshStandardMaterial map={quarryTex} color="#caa070" roughness={0.92} />
      </mesh>

      {/* Existing HandcraftedQuarry landmark — unchanged model/textures, scaled ~1.4x larger (0.92 * 1.4 = 1.29) */}
      <RigidBody type="fixed">
        <mesh position={[0, 3.5, -9.2]} visible={false}>
          <boxGeometry args={[18.0, 7.2, 11.5]} />
        </mesh>
      </RigidBody>
      <HandcraftedQuarry position={[0, -0.1, -6.0]} rotationY={0.0} scale={1.29} />

      {/* 5 Distinct Buildings in a wide arc around the landmark (no signboards, no tech lists in-world!) */}
      <CobaltLanguagesBuilding
        position={[-19.0, 0, 7.0]}
        rotationY={1.15}
        onClick={clickItem("int-skill-languages")}
      />
      <AzuriteFrameworksBuilding
        position={[-18.5, 0, -10.0]}
        rotationY={1.38}
        onClick={clickItem("int-skill-frameworks")}
      />
      <CrimsonDevOpsBuilding
        position={[18.5, 0, -10.0]}
        rotationY={-1.38}
        onClick={clickItem("int-skill-devops")}
      />
      <AmberCoreBuilding
        position={[19.0, 0, 7.0]}
        rotationY={-1.15}
        onClick={clickItem("int-skill-core")}
      />
      <ExperienceOfficeBuilding
        position={[-11.5, 0, 14.8]}
        rotationY={0.62}
        onClick={clickItem("int-exp-office")}
      />

      {/* Giant rotating crane, perimeter fence, boulder stacks, pipeline, drums, dead pines & Quarry Walker */}
      <QuarrySurroundings />
    </group>
  );
}

/* ================= BURLINGTON (South-West -120 deg: futuristic city, entrance 45m from Base Camp) ================= */
function BurlingtonArea({ active }: { active: boolean }) {
  const [cx, cz] = AREA_CENTERS.burlington;
  const cy = getTerrainHeight(cx, cz);

  return (
    <group position={[cx, cy, cz]} rotation={[0, AREA_DIRS.burlington.yaw, 0]} name="area-burlington">
      {/* Always-visible city skyline, streets, boundary wall, LED blue trees, benches, Bus Stop & School */}
      <CitySkyline
        onSchoolClick={clickItem("int-school")}
        onBusStopClick={clickItem("int-billboards")}
      />

      {/* Portfolio Tower always visible on skyline (lift & floor 22 active inside Burlington) */}
      <PortfolioTower />
      <BurlingtonMall />

      {/* Heavy detailed interiors & 25-person crowd lazy-loaded only when approaching Burlington */}
      {active && (
        <Suspense fallback={null}>
          <PostOffice onClick={clickItem("int-postoffice")} />
          <Supermarket onClick={clickItem("int-supermarket")} />
          <BurlingtonPeople />
        </Suspense>
      )}
    </group>
  );
}

/* ================= ROOT AREAS WRAPPER WITH LAZY LOADING & ZERO WASTED RE-RENDERS ================= */
export function Areas() {
  const nearestInteractableId = useGameStore((s) => s.nearestInteractableId);

  const [loadedGw, setLoadedGw] = useState(false);
  const [loadedQ, setLoadedQ] = useState(false);
  const [loadedB, setLoadedB] = useState(false);

  // Read player position directly from store inside useFrame (no React re-render 12x/sec!)
  useFrame(() => {
    const playerPos = useGameStore.getState().playerPos;
    const dGw = Math.hypot(playerPos[0] - AREA_CENTERS.greenwoods[0], playerPos[2] - AREA_CENTERS.greenwoods[1]);
    const dQ = Math.hypot(playerPos[0] - AREA_CENTERS.quarry[0], playerPos[2] - AREA_CENTERS.quarry[1]);
    const dB = Math.hypot(playerPos[0] - AREA_CENTERS.burlington[0], playerPos[2] - AREA_CENTERS.burlington[1]);
    if (dGw < 115 && !loadedGw) setLoadedGw(true);
    else if (dGw > 140 && loadedGw) setLoadedGw(false);
    if (dQ < 54 && !loadedQ) setLoadedQ(true);
    else if (dQ > 64 && loadedQ) setLoadedQ(false);
    // Load Burlington interiors & people as soon as approaching its entrance (45m from Base Camp)
    if (dB < 95 && !loadedB) setLoadedB(true);
    else if (dB > 115 && loadedB) setLoadedB(false);
  });

  const nearest = INTERACTABLES.find((x) => x.id === nearestInteractableId);

  return (
    <>
      <GreenwoodsArea active={loadedGw} />
      <QuarryArea active={loadedQ} />
      <BurlingtonArea active={loadedB} />

      {/* Clean small floating marker ONLY on the nearest interactable */}
      {nearest && (
        <Text
          position={[nearest.position[0], getTerrainHeight(nearest.position[0], nearest.position[2]) + 3.4, nearest.position[2]]}
          fontSize={0.34}
          color="#ffffff"
          outlineWidth={0.04}
          outlineColor="#0f172a"
          anchorX="center"
          anchorY="middle"
        >
          {`[E] ${nearest.label}`}
        </Text>
      )}
    </>
  );
}
