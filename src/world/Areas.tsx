import { Suspense, useMemo, useState } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { Text, useTexture } from "@react-three/drei";
import { RigidBody } from "@react-three/rapier";
import {
  AREA_CENTERS,
  AREA_DIRS,
  INTERACTABLES,
  RADIATION_ZONE,
  getTerrainHeight,
} from "../data/worldLayout";
import { useGameStore } from "../state/useGameStore";
import { FloatingLabel } from "./BaseCampArea";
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

/* ================= GREENWOODS (North: center (0, -65), 40x40m) ================= */
// Greenwoods & Radio Station scenery GLBs disabled; will be replaced by hand-crafted Three.js code in Step 2.
function GreenwoodsArea({ active: _active }: { active: boolean }) {
  const dirtTex = useTexture("./textures/world/dirt_floor_diff.webp");
  useMemo(() => {
    dirtTex.wrapS = dirtTex.wrapT = THREE.RepeatWrapping;
    dirtTex.repeat.set(6, 6);
    dirtTex.colorSpace = THREE.SRGBColorSpace;
  }, [dirtTex]);

  const [cx, cz] = AREA_CENTERS.greenwoods;
  const cy = getTerrainHeight(cx, cz);

  // Subtle haze particles inside Radiation Zone corner (local -14, -13)
  const radHazeGeo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    const pts = new Float32Array(70 * 3);
    for (let i = 0; i < 70; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = Math.random() * 5.2;
      pts[i * 3] = Math.cos(a) * r;
      pts[i * 3 + 1] = 0.25 + Math.random() * 2.4;
      pts[i * 3 + 2] = Math.sin(a) * r;
    }
    g.setAttribute("position", new THREE.BufferAttribute(pts, 3));
    return g;
  }, []);

  const openProj = (id: string) => {
    const it = INTERACTABLES.find((x) => x.id === id);
    if (it) openInteractable(it);
  };

  return (
    <group position={[cx, cy, cz]} rotation={[0, AREA_DIRS.greenwoods.yaw, 0]} name="area-greenwoods">
      {/* Ground patch */}
      <mesh position={[0, 0.04, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[40, 40]} />
        <meshStandardMaterial map={dirtTex} color="#a7c492" roughness={0.92} />
      </mesh>
      {/* Woodland path */}
      <mesh position={[0, 0.06, 2]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[4.2, 34]} />
        <meshStandardMaterial map={dirtTex} color="#c4a782" roughness={0.9} />
      </mesh>

      {/* Skyline landmark visible from Base Camp when far away */}
      <mesh position={[10, 6.2, 8]} castShadow>
        <cylinderGeometry args={[0.14, 0.48, 12.4, 6]} />
        <meshStandardMaterial color="#475569" wireframe />
      </mesh>

      {/* 5 Project Signboards (None inside Radiation Zone (-14, -13)) */}
      <Signboard
        position={[7.2, 0, 8]}
        rotationY={-0.75}
        title="01 Distributed Ledger ABM"
        lines={["Capstone 1 • 13 Phases", "Java, Spring Boot, React, Docker"]}
        accent="#0284c7"
        onClick={clickItem("int-proj-ledger")}
      />
      <FloatingLabel position={[10, 10.5, 8]} text="01 WORK" onClick={() => openProj("int-proj-ledger")} />

      <group position={[11, 0, -9]} onClick={clickItem("int-proj-selectshans")}>
        <RigidBody type="fixed">
          <mesh position={[2.2, 1.3, 0]} castShadow userData={{ camCollider: true }}>
            <boxGeometry args={[3.4, 2.6, 2.2]} />
            <meshStandardMaterial color="#2c4a63" roughness={0.78} metalness={0.3} />
          </mesh>
        </RigidBody>
        <Signboard
          position={[-0.6, 0, 0.8]}
          rotationY={-0.7}
          title="02 SelectShans - RDT"
          lines={["Ransomware Detection", "Python, Flask, React.js, MySQL"]}
          accent="#65a30d"
        />
      </group>

      <group position={[0, 0, -14]} onClick={clickItem("int-proj-khata")}>
        <RigidBody type="fixed">
          <mesh position={[0, 1.4, -2.2]} castShadow userData={{ camCollider: true }}>
            <boxGeometry args={[3.6, 2.8, 2.4]} />
            <meshStandardMaterial color="#855836" roughness={0.85} />
          </mesh>
        </RigidBody>
        <Signboard
          position={[0, 0, 0]}
          rotationY={0}
          title="03 My Khata - Ledger System"
          lines={["Secure Banking & MFA", "React, Spring Boot, AWS, CI/CD"]}
          accent="#e11d48"
        />
      </group>

      <group position={[-11, 0, 2]} onClick={clickItem("int-proj-lexitree")}>
        <mesh position={[-2.2, 2.2, 0]} castShadow>
          <cylinderGeometry args={[0.45, 0.75, 4.4, 8]} />
          <meshStandardMaterial color="#6b4423" roughness={0.9} />
        </mesh>
        <mesh position={[-2.2, 5.0, 0]} castShadow>
          <dodecahedronGeometry args={[2.3, 1]} />
          <meshStandardMaterial color="#2e7d32" roughness={0.85} />
        </mesh>
        <Signboard
          position={[0.6, 0, 0.6]}
          rotationY={0.8}
          title="04 LexiTree - AVL Word Counter"
          lines={["O(log n) AVL Tree Analysis", "React.js, Azure, Data Structures"]}
          accent="#2563eb"
        />
      </group>

      <group position={[-10, 0, 12]} onClick={clickItem("int-proj-rythu")}>
        <mesh position={[-2.2, 0.08, 0]}>
          <boxGeometry args={[3.2, 0.16, 2.8]} />
          <meshStandardMaterial color="#3f6212" roughness={0.92} />
        </mesh>
        <Signboard
          position={[0.6, 0, 0.4]}
          rotationY={0.7}
          title="05 Rythu Mitra"
          lines={["Multilingual Voice Assistant", "Node.js, PostgreSQL, Supabase"]}
          accent="#059669"
        />
      </group>

      {/* Marked 12m Radiation Zone Corner (local (-14, -13), radius 6m) */}
      <group position={[-14, 0, -13]}>
        <mesh position={[0, 0.06, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[RADIATION_ZONE.radius, 32]} />
          <meshStandardMaterial color="#4d7c0f" emissive="#84cc16" emissiveIntensity={0.45} roughness={0.4} transparent opacity={0.82} />
        </mesh>
        <mesh position={[0, 0.08, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[RADIATION_ZONE.radius - 0.35, RADIATION_ZONE.radius, 32]} />
          <meshBasicMaterial color="#eab308" side={THREE.DoubleSide} />
        </mesh>
        {/* Warning signposts around edge */}
        {[0, 1.5, 3.1, 4.7].map((ang, i) => (
          <group key={i} position={[Math.cos(ang) * RADIATION_ZONE.radius, 0, Math.sin(ang) * RADIATION_ZONE.radius]}>
            <mesh position={[0, 0.8, 0]} castShadow>
              <cylinderGeometry args={[0.07, 0.07, 1.6, 6]} />
              <meshStandardMaterial color="#eab308" roughness={0.6} />
            </mesh>
            <mesh position={[0, 1.55, 0]}>
              <boxGeometry args={[0.9, 0.45, 0.08]} />
              <meshBasicMaterial color="#18181b" />
            </mesh>
            <Text position={[0, 1.55, 0.05]} fontSize={0.14} color="#facc15" anchorX="center" anchorY="middle">
              ☢ DANGER
            </Text>
          </group>
        ))}
        {/* Hazard barrels & green haze */}
        <mesh position={[0, 0.55, 0]} castShadow>
          <cylinderGeometry args={[0.36, 0.36, 1.1, 10]} />
          <meshStandardMaterial color="#eab308" roughness={0.5} />
        </mesh>
        <mesh position={[1.0, 0.55, 0.7]} castShadow>
          <cylinderGeometry args={[0.36, 0.36, 1.1, 10]} />
          <meshStandardMaterial color="#84cc16" emissive="#65a30d" emissiveIntensity={0.6} />
        </mesh>
        <points geometry={radHazeGeo}>
          <pointsMaterial size={0.18} color="#bef264" transparent opacity={0.65} depthWrite={false} />
        </points>
        <pointLight position={[0, 1.8, 0]} color="#84cc16" intensity={3.5} distance={12} />
      </group>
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
    if (dGw < 54 && !loadedGw) setLoadedGw(true);
    else if (dGw > 64 && loadedGw) setLoadedGw(false);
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
