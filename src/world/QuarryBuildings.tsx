import { useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { Text } from "@react-three/drei";
import { RigidBody } from "@react-three/rapier";
import {
  getConcreteTexture,
  getCorrugatedMetalTexture,
  getQuarryFlagTexture,
  getSandstoneTexture,
  getWoodTexture,
} from "./proceduralTextures";

type ClickHandler = (e: { delta: number; stopPropagation: () => void }) => void;

/** Small painted nameplate carrying ONLY the building's short name (no tech list in-world) */
function PaintedPlate({
  text,
  position,
  rotationY = 0,
  accent,
  width = 2.6,
}: {
  text: string;
  position: [number, number, number];
  rotationY?: number;
  accent: string;
  width?: number;
}) {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <mesh castShadow>
        <boxGeometry args={[width, 0.56, 0.08]} />
        <meshStandardMaterial color="#27272a" roughness={0.78} metalness={0.3} />
      </mesh>
      <mesh position={[0, 0.24, 0.01]}>
        <boxGeometry args={[width - 0.08, 0.08, 0.085]} />
        <meshStandardMaterial color={accent} roughness={0.5} />
      </mesh>
      <mesh position={[0, -0.24, 0.01]}>
        <boxGeometry args={[width - 0.08, 0.05, 0.085]} />
        <meshStandardMaterial color={accent} roughness={0.5} />
      </mesh>
      <Text
        position={[0, 0, 0.06]}
        fontSize={0.21}
        color="#f8fafc"
        anchorX="center"
        anchorY="middle"
        maxWidth={width - 0.2}
      >
        {text}
      </Text>
    </group>
  );
}

function useBuildingMats() {
  return useMemo(() => {
    const corrLight = getCorrugatedMetalTexture("#8e8c86", 0.45);
    const corrDark = getCorrugatedMetalTexture("#595651", 0.65);
    const corrRust = getCorrugatedMetalTexture("#7a4a2b", 0.75);
    const concrete = getConcreteTexture(2, 1);
    const wood = getWoodTexture("#7c5938", "#422e1d");
    const stone = getSandstoneTexture(2, 1.5);
    const flagTex = getQuarryFlagTexture();

    return {
      corrLight: new THREE.MeshStandardMaterial({ map: corrLight, roughness: 0.76, metalness: 0.34 }),
      corrDark: new THREE.MeshStandardMaterial({ map: corrDark, roughness: 0.8, metalness: 0.38 }),
      corrRust: new THREE.MeshStandardMaterial({ map: corrRust, roughness: 0.84, metalness: 0.35 }),
      concrete: new THREE.MeshStandardMaterial({ map: concrete, color: "#b6b2a8", roughness: 0.9 }),
      wood: new THREE.MeshStandardMaterial({ map: wood, roughness: 0.9 }),
      stone: new THREE.MeshStandardMaterial({ map: stone, color: "#bfa078", roughness: 0.95 }),
      stoneDark: new THREE.MeshStandardMaterial({ map: stone, color: "#8c7256", roughness: 0.96 }),
      darkSteel: new THREE.MeshStandardMaterial({ color: "#3d3935", roughness: 0.7, metalness: 0.58 }),
      rustSteel: new THREE.MeshStandardMaterial({ color: "#764628", roughness: 0.82, metalness: 0.4 }),
      cobalt: new THREE.MeshStandardMaterial({ color: "#0284c7", roughness: 0.55, metalness: 0.32 }),
      crimson: new THREE.MeshStandardMaterial({ color: "#b91c1c", roughness: 0.48, metalness: 0.38 }),
      crimsonDark: new THREE.MeshStandardMaterial({ color: "#7f1d1d", roughness: 0.55, metalness: 0.4 }),
      yellow: new THREE.MeshStandardMaterial({ color: "#cfa62a", roughness: 0.58, metalness: 0.25 }),
      amberGlow: new THREE.MeshStandardMaterial({
        color: "#fbbf24",
        emissive: "#f59e0b",
        emissiveIntensity: 1.85,
        roughness: 0.25,
      }),
      windowDark: new THREE.MeshStandardMaterial({ color: "#1e293b", roughness: 0.28, metalness: 0.45 }),
      windowWarm: new THREE.MeshStandardMaterial({
        color: "#fef08a",
        emissive: "#f59e0b",
        emissiveIntensity: 1.25,
        roughness: 0.3,
      }),
      hazardRed: new THREE.MeshStandardMaterial({ color: "#dc2626", roughness: 0.65 }),
      hazardYellow: new THREE.MeshStandardMaterial({ color: "#eab308", roughness: 0.65 }),
      flag: new THREE.MeshStandardMaterial({ map: flagTex, roughness: 0.88, side: THREE.DoubleSide }),
    };
  }, []);
}

/** Matching ore pile beside each Quarry building */
function OrePile({
  position,
  color,
  emissive,
  emissiveIntensity = 0.0,
  metalness = 0.55,
  roughness = 0.42,
}: {
  position: [number, number, number];
  color: string;
  emissive?: string;
  emissiveIntensity?: number;
  metalness?: number;
  roughness?: number;
}) {
  const chunks: { p: [number, number, number]; r: [number, number, number]; s: [number, number, number] }[] = [
    { p: [0, 0.42, 0], r: [0.2, 0.4, 0.1], s: [0.95, 0.65, 0.85] },
    { p: [-0.65, 0.28, 0.3], r: [0.5, 0.1, -0.3], s: [0.68, 0.5, 0.62] },
    { p: [0.62, 0.3, 0.22], r: [-0.3, 0.8, 0.2], s: [0.72, 0.52, 0.6] },
    { p: [-0.32, 0.32, -0.58], r: [0.1, 1.1, 0.4], s: [0.64, 0.55, 0.58] },
    { p: [0.38, 0.26, -0.5], r: [0.4, -0.5, -0.2], s: [0.56, 0.46, 0.52] },
    { p: [0.05, 0.78, -0.05], r: [0.3, 0.9, -0.2], s: [0.48, 0.46, 0.44] },
    { p: [-0.95, 0.18, -0.2], r: [0.2, 0.3, 0.5], s: [0.38, 0.3, 0.35] },
    { p: [0.95, 0.18, -0.15], r: [-0.2, -0.6, 0.3], s: [0.36, 0.28, 0.34] },
  ];
  return (
    <group position={position}>
      {chunks.map((c, i) => (
        <mesh key={i} position={c.p} rotation={c.r} scale={c.s} castShadow receiveShadow>
          <dodecahedronGeometry args={[0.68, 0]} />
          <meshStandardMaterial
            color={color}
            emissive={emissive ?? "#000000"}
            emissiveIntensity={emissiveIntensity}
            metalness={metalness}
            roughness={roughness}
          />
        </mesh>
      ))}
    </group>
  );
}

/** 1. Cobalt: Languages — Two-storey corrugated workshop with blue-painted trim, stairs, and chimney */
export function CobaltLanguagesBuilding({
  position,
  rotationY = 0,
  onClick,
}: {
  position: [number, number, number];
  rotationY?: number;
  onClick?: ClickHandler;
}) {
  const m = useBuildingMats();
  return (
    <group position={position} rotation={[0, rotationY, 0]} onClick={onClick}>
      {/* Concrete foundation pad */}
      <mesh position={[0, 0.2, 0]} material={m.concrete} receiveShadow castShadow>
        <boxGeometry args={[7.4, 0.4, 6.2]} />
      </mesh>
      <RigidBody type="fixed">
        <mesh position={[0, 3.0, -0.15]} material={m.corrLight} castShadow receiveShadow userData={{ camCollider: true }}>
          <boxGeometry args={[6.4, 5.2, 5.0]} />
        </mesh>
      </RigidBody>
      {/* Blue-painted vertical corner trim & mid-floor band */}
      {[-3.22, 3.22].map((cx, i) => (
        <mesh key={i} position={[cx, 3.0, 2.38]} material={m.cobalt} castShadow>
          <boxGeometry args={[0.24, 5.3, 0.24]} />
        </mesh>
      ))}
      <mesh position={[0, 3.05, 2.4]} material={m.cobalt}>
        <boxGeometry args={[6.65, 0.26, 0.14]} />
      </mesh>
      <mesh position={[0, 5.55, 2.4]} material={m.cobalt}>
        <boxGeometry args={[6.65, 0.28, 0.18]} />
      </mesh>
      {/* Sloped corrugated roof */}
      <mesh position={[0, 5.82, -0.15]} rotation={[0.12, 0, 0]} material={m.corrDark} castShadow receiveShadow>
        <boxGeometry args={[7.1, 0.22, 5.7]} />
      </mesh>
      {/* Roll-up workshop door + steel frame */}
      <mesh position={[-1.0, 1.45, 2.4]} material={m.corrDark}>
        <boxGeometry args={[2.5, 2.5, 0.12]} />
      </mesh>
      <mesh position={[-1.0, 2.75, 2.44]} material={m.cobalt}>
        <boxGeometry args={[2.75, 0.18, 0.14]} />
      </mesh>
      {/* Upper floor observation windows with frames */}
      {[-1.5, 0.4, 2.0].map((wx, i) => (
        <group key={i} position={[wx, 4.25, 2.38]}>
          <mesh material={m.darkSteel}>
            <boxGeometry args={[1.15, 0.96, 0.1]} />
          </mesh>
          <mesh position={[0, 0, 0.04]} material={m.windowDark}>
            <boxGeometry args={[0.96, 0.76, 0.06]} />
          </mesh>
        </group>
      ))}
      {/* Side exterior steel stairs + landing up to second storey */}
      <group position={[3.65, 0.2, 0.2]}>
        <mesh position={[0.4, 2.85, -1.6]} material={m.darkSteel} castShadow receiveShadow>
          <boxGeometry args={[1.7, 0.16, 1.8]} />
        </mesh>
        {Array.from({ length: 9 }).map((_, i) => (
          <mesh key={i} position={[0.4, i * 0.31 + 0.15, 2.0 - i * 0.36]} material={m.darkSteel} castShadow>
            <boxGeometry args={[1.35, 0.12, 0.32]} />
          </mesh>
        ))}
        {/* Blue handrail */}
        <mesh position={[1.08, 1.9, 0.5]} rotation={[0.72, 0, 0]} material={m.cobalt}>
          <boxGeometry args={[0.07, 0.07, 4.5]} />
        </mesh>
      </group>
      {/* Rooftop industrial chimney + support collar */}
      <mesh position={[-2.2, 6.9, -1.5]} material={m.rustSteel} castShadow>
        <cylinderGeometry args={[0.38, 0.48, 3.4, 12]} />
      </mesh>
      <mesh position={[-2.2, 8.65, -1.5]} material={m.cobalt}>
        <cylinderGeometry args={[0.44, 0.4, 0.35, 12]} />
      </mesh>

      <PaintedPlate text="Cobalt" position={[0.4, 3.4, 2.56]} accent="#0284c7" width={2.3} />
      {/* Cobalt ore pile */}
      <OrePile position={[-4.9, 0, 2.2]} color="#0284c7" emissive="#0369a1" emissiveIntensity={0.28} metalness={0.62} roughness={0.35} />
    </group>
  );
}

/** 2. Azurite: Frameworks — Timber & steel assembly shed under a rusty gantry frame with beams & hoist */
export function AzuriteFrameworksBuilding({
  position,
  rotationY = 0,
  onClick,
}: {
  position: [number, number, number];
  rotationY?: number;
  onClick?: ClickHandler;
}) {
  const m = useBuildingMats();
  return (
    <group position={position} rotation={[0, rotationY, 0]} onClick={onClick}>
      {/* Timber & concrete apron */}
      <mesh position={[0, 0.18, 0]} material={m.concrete} receiveShadow>
        <boxGeometry args={[8.8, 0.36, 6.4]} />
      </mesh>
      {/* Open-front timber & steel assembly shed */}
      <RigidBody type="fixed">
        <mesh position={[0, 1.85, -1.9]} material={m.wood} castShadow receiveShadow userData={{ camCollider: true }}>
          <boxGeometry args={[7.0, 3.3, 0.42]} />
        </mesh>
        <mesh position={[-3.35, 1.85, 0]} material={m.corrDark} castShadow userData={{ camCollider: true }}>
          <boxGeometry args={[0.35, 3.3, 4.1]} />
        </mesh>
        <mesh position={[3.35, 1.85, 0]} material={m.corrDark} castShadow userData={{ camCollider: true }}>
          <boxGeometry args={[0.35, 3.3, 4.1]} />
        </mesh>
      </RigidBody>
      {/* Sloped corrugated shed roof */}
      <mesh position={[0, 3.72, -0.15]} rotation={[0.14, 0, 0]} material={m.corrRust} castShadow receiveShadow>
        <boxGeometry args={[7.8, 0.22, 5.2]} />
      </mesh>
      {/* Timber workbench inside */}
      <mesh position={[0, 0.95, -0.95]} material={m.wood} castShadow>
        <boxGeometry args={[4.4, 0.16, 1.2]} />
      </mesh>
      <mesh position={[-1.9, 0.55, -0.95]} material={m.darkSteel}>
        <boxGeometry args={[0.14, 0.85, 1.0]} />
      </mesh>
      <mesh position={[1.9, 0.55, -0.95]} material={m.darkSteel}>
        <boxGeometry args={[0.14, 0.85, 1.0]} />
      </mesh>

      {/* Tall Rusty Overhead Gantry Frame straddling the shed */}
      {[-4.05, 4.05].map((gx, i) => (
        <group key={i} position={[gx, 0, 1.15]}>
          {/* Twin A-frame rusty columns */}
          <mesh position={[0, 3.25, -0.8]} rotation={[0.14, 0, 0]} material={m.rustSteel} castShadow>
            <boxGeometry args={[0.28, 6.6, 0.28]} />
          </mesh>
          <mesh position={[0, 3.25, 0.8]} rotation={[-0.14, 0, 0]} material={m.rustSteel} castShadow>
            <boxGeometry args={[0.28, 6.6, 0.28]} />
          </mesh>
          {/* Cross tie struts */}
          {[2.2, 4.4].map((ty, ti) => (
            <mesh key={ti} position={[0, ty, 0]} material={m.darkSteel}>
              <boxGeometry args={[0.2, 0.14, 1.35]} />
            </mesh>
          ))}
        </group>
      ))}
      {/* Overhead gantry I-beam */}
      <mesh position={[0, 6.45, 1.15]} material={m.rustSteel} castShadow>
        <boxGeometry args={[9.2, 0.48, 0.55]} />
      </mesh>
      {/* Hanging yellow/red hazard strips from gantry beam */}
      {[-2.4, -1.6, -0.8, 0, 0.8, 1.6, 2.4].map((sx, i) => (
        <mesh
          key={i}
          position={[sx, 5.75, 1.15]}
          material={i % 2 === 0 ? m.hazardYellow : m.hazardRed}
        >
          <boxGeometry args={[0.24, 0.9, 0.04]} />
        </mesh>
      ))}
      {/* Trolley hoist & steel hook */}
      <group position={[1.1, 6.1, 1.15]}>
        <mesh material={m.darkSteel} castShadow>
          <boxGeometry args={[0.85, 0.36, 0.65]} />
        </mesh>
        <mesh position={[0, -1.15, 0]} material={m.darkSteel}>
          <cylinderGeometry args={[0.04, 0.04, 2.1, 6]} />
        </mesh>
        <mesh position={[0, -2.25, 0]} material={m.yellow} castShadow>
          <torusGeometry args={[0.24, 0.07, 6, 12, Math.PI * 1.4]} />
        </mesh>
      </group>

      <PaintedPlate text="Copper" position={[0, 4.15, 2.28]} accent="#d97706" width={2.3} />
      {/* Copper ore pile */}
      <OrePile position={[5.6, 0, 2.0]} color="#c87533" emissive="#9a3412" emissiveIntensity={0.18} metalness={0.78} roughness={0.34} />
    </group>
  );
}

/** 3. Crimson: DevOps — Huge red gas-cylinder tank farm with pipes, valves, ladders & overhead catwalk */
export function CrimsonDevOpsBuilding({
  position,
  rotationY = 0,
  onClick,
}: {
  position: [number, number, number];
  rotationY?: number;
  onClick?: ClickHandler;
}) {
  const m = useBuildingMats();
  const tanks: [number, number, number][] = [
    [-2.1, 0, -0.8],
    [-0.7, 0, -0.8],
    [0.7, 0, -0.8],
    [2.1, 0, -0.8],
  ];
  return (
    <group position={position} rotation={[0, rotationY, 0]} onClick={onClick}>
      {/* Concrete containment bund */}
      <mesh position={[0, 0.25, 0]} material={m.concrete} receiveShadow castShadow>
        <boxGeometry args={[7.8, 0.5, 5.4]} />
      </mesh>
      <RigidBody type="fixed">
        <mesh position={[0, 3.0, -0.8]} visible={false} userData={{ camCollider: true }}>
          <boxGeometry args={[6.4, 5.8, 2.4]} />
        </mesh>
      </RigidBody>
      {/* 4 huge red vertical gas cylinders with hemispherical domes & bands */}
      {tanks.map(([tx, , tz], i) => (
        <group key={i} position={[tx, 0.5, tz]}>
          <mesh position={[0, 2.45, 0]} material={i % 2 === 0 ? m.crimson : m.crimsonDark} castShadow receiveShadow>
            <cylinderGeometry args={[0.62, 0.62, 4.6, 18]} />
          </mesh>
          <mesh position={[0, 4.75, 0]} material={m.crimson} castShadow>
            <sphereGeometry args={[0.62, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2]} />
          </mesh>
          {/* Steel retaining straps */}
          {[1.1, 2.5, 3.9].map((by, bi) => (
            <mesh key={bi} position={[0, by, 0]} rotation={[Math.PI / 2, 0, 0]} material={m.darkSteel}>
              <torusGeometry args={[0.635, 0.04, 6, 20]} />
            </mesh>
          ))}
          {/* Top outlet riser */}
          <mesh position={[0, 5.45, 0]} material={m.darkSteel}>
            <cylinderGeometry args={[0.09, 0.09, 0.45, 8]} />
          </mesh>
        </group>
      ))}
      {/* Horizontal manifold header pipe + yellow valve wheels */}
      <mesh position={[0, 1.85, 0.45]} rotation={[0, 0, Math.PI / 2]} material={m.rustSteel} castShadow>
        <cylinderGeometry args={[0.14, 0.14, 6.2, 10]} />
      </mesh>
      {[-1.8, 0, 1.8].map((vx, i) => (
        <group key={i} position={[vx, 1.85, 0.72]}>
          <mesh rotation={[Math.PI / 2, 0, 0]} material={m.yellow}>
            <torusGeometry args={[0.24, 0.045, 6, 12]} />
          </mesh>
        </group>
      ))}
      {/* Elevated steel catwalk across cylinder tops + yellow handrails */}
      <mesh position={[0, 5.55, 0.05]} material={m.darkSteel} castShadow>
        <boxGeometry args={[6.4, 0.14, 1.1]} />
      </mesh>
      <mesh position={[0, 6.38, 0.56]} material={m.yellow}>
        <boxGeometry args={[6.4, 0.06, 0.06]} />
      </mesh>
      {[-2.8, -1.4, 0, 1.4, 2.8].map((px, i) => (
        <mesh key={i} position={[px, 5.96, 0.56]} material={m.yellow}>
          <boxGeometry args={[0.05, 0.85, 0.05]} />
        </mesh>
      ))}
      {/* Side steel access ladder bolted tightly to catwalk edge */}
      <group position={[2.85, 0.5, 0.2]}>
        <mesh position={[0, 2.55, -0.18]} material={m.darkSteel}>
          <cylinderGeometry args={[0.035, 0.035, 5.1, 6]} />
        </mesh>
        <mesh position={[0, 2.55, 0.18]} material={m.darkSteel}>
          <cylinderGeometry args={[0.035, 0.035, 5.1, 6]} />
        </mesh>
        {Array.from({ length: 12 }).map((_, ri) => (
          <mesh key={ri} position={[0, 0.4 + ri * 0.4, 0]} rotation={[Math.PI / 2, 0, 0]} material={m.rustSteel}>
            <cylinderGeometry args={[0.02, 0.02, 0.36, 6]} />
          </mesh>
        ))}
      </group>

      <PaintedPlate text="Uranium" position={[0, 1.05, 2.75]} accent="#65a30d" width={2.4} />
      {/* Uranium ore pile */}
      <OrePile position={[-5.2, 0, 2.2]} color="#65a30d" emissive="#84cc16" emissiveIntensity={0.72} metalness={0.3} roughness={0.38} />
    </group>
  );
}

/** 4. Amber: Core CS — Stone & angular rock ore house with glowing amber veins */
export function AmberCoreBuilding({
  position,
  rotationY = 0,
  onClick,
}: {
  position: [number, number, number];
  rotationY?: number;
  onClick?: ClickHandler;
}) {
  const m = useBuildingMats();
  return (
    <group position={position} rotation={[0, rotationY, 0]} onClick={onClick}>
      {/* Grounded stone base */}
      <mesh position={[0, 0.25, 0]} material={m.stoneDark} receiveShadow castShadow>
        <boxGeometry args={[7.2, 0.5, 6.2]} />
      </mesh>
      {/* Main angular stone ore-house shell */}
      <RigidBody type="fixed">
        <mesh position={[0, 2.2, 0]} material={m.stone} castShadow receiveShadow userData={{ camCollider: true }}>
          <boxGeometry args={[5.8, 3.6, 4.8]} />
        </mesh>
      </RigidBody>
      {/* Flanking angular boulder buttresses */}
      <mesh position={[-3.05, 1.6, 0.8]} rotation={[0.1, 0.4, -0.15]} scale={[1.1, 1.4, 1.2]} material={m.stoneDark} castShadow>
        <dodecahedronGeometry args={[1.35, 0]} />
      </mesh>
      <mesh position={[3.05, 1.8, -0.6]} rotation={[-0.1, -0.5, 0.12]} scale={[1.15, 1.5, 1.15]} material={m.stoneDark} castShadow>
        <dodecahedronGeometry args={[1.4, 0]} />
      </mesh>
      {/* Gable peak infill triangle so roof has no hollow gap */}
      <mesh position={[0, 4.0, 0]} rotation={[0, Math.PI / 4, 0]} scale={[1.0, 0.9, 1.0]} material={m.stoneDark} castShadow>
        <coneGeometry args={[3.9, 2.2, 4]} />
      </mesh>
      {/* Heavy timber gable rafters & pitched slate roof */}
      <mesh position={[-1.65, 4.45, 0]} rotation={[0, 0, 0.48]} material={m.corrDark} castShadow>
        <boxGeometry args={[3.9, 0.22, 5.6]} />
      </mesh>
      <mesh position={[1.65, 4.45, 0]} rotation={[0, 0, -0.48]} material={m.corrDark} castShadow>
        <boxGeometry args={[3.9, 0.22, 5.6]} />
      </mesh>
      {/* Heavy timber mine-style entrance portal */}
      <mesh position={[-0.95, 1.4, 2.48]} material={m.wood} castShadow>
        <boxGeometry args={[0.32, 2.5, 0.32]} />
      </mesh>
      <mesh position={[0.95, 1.4, 2.48]} material={m.wood} castShadow>
        <boxGeometry args={[0.32, 2.5, 0.32]} />
      </mesh>
      <mesh position={[0, 2.68, 2.5]} material={m.wood} castShadow>
        <boxGeometry args={[2.5, 0.34, 0.38]} />
      </mesh>
      <mesh position={[0, 1.32, 2.42]} material={m.windowDark}>
        <boxGeometry args={[1.65, 2.35, 0.12]} />
      </mesh>
      {/* Glowing Amber Ore Crystal Clusters emerging organically from rock walls */}
      {[
        { p: [-2.05, 1.65, 2.42], r: [0.1, 0.2, 0.38], s: [0.22, 0.95, 0.22] },
        { p: [-2.35, 2.25, 2.4], r: [-0.2, 0.1, -0.42], s: [0.18, 0.72, 0.18] },
        { p: [-1.75, 1.25, 2.45], r: [0.3, 0, 0.68], s: [0.16, 0.55, 0.16] },
        { p: [2.05, 1.55, 2.42], r: [0.12, -0.2, -0.35], s: [0.24, 1.05, 0.24] },
        { p: [2.35, 2.2, 2.4], r: [-0.15, 0.1, 0.45], s: [0.16, 0.68, 0.16] },
        { p: [2.95, 2.0, 0.85], r: [0.35, 0, 0.2], s: [0.2, 0.85, 0.24] },
        { p: [-2.95, 2.3, -0.5], r: [-0.42, 0, -0.15], s: [0.2, 0.9, 0.24] },
      ].map((v, i) => (
        <mesh
          key={i}
          position={v.p as [number, number, number]}
          rotation={v.r as [number, number, number]}
          scale={v.s as [number, number, number]}
          material={m.amberGlow}
        >
          <octahedronGeometry args={[0.9, 0]} />
        </mesh>
      ))}
      <pointLight position={[0, 2.0, 3.2]} color="#f59e0b" intensity={3.2} distance={10} />

      <PaintedPlate text="Iron" position={[0, 3.25, 2.6]} accent="#64748b" width={2.1} />
      {/* Iron ore pile */}
      <OrePile position={[5.1, 0, 2.0]} color="#71717a" metalness={0.82} roughness={0.42} />
    </group>
  );
}

/** 5. Experience — Site office on stilts with lit warm windows and a waving flag */
export function ExperienceOfficeBuilding({
  position,
  rotationY = 0,
  onClick,
}: {
  position: [number, number, number];
  rotationY?: number;
  onClick?: ClickHandler;
}) {
  const m = useBuildingMats();
  const flagRef = useRef<THREE.Mesh>(null);

  useFrame(({ clock }) => {
    if (!flagRef.current) return;
    const t = clock.getElapsedTime();
    const geo = flagRef.current.geometry as THREE.PlaneGeometry;
    const pos = geo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const dist = Math.max(0, pos.getX(i) + 0.8);
      pos.setZ(i, Math.sin(t * 3.5 - dist * 2.5) * 0.11 * (dist / 1.6));
    }
    pos.needsUpdate = true;
  });

  return (
    <group position={position} rotation={[0, rotationY, 0]} onClick={onClick}>
      {/* Stilts raising the office 1.6m off the ground */}
      {[-2.4, 0, 2.4].map((sx, xi) =>
        [-1.6, 1.6].map((sz, zi) => (
          <mesh key={`${xi}-${zi}`} position={[sx, 0.8, sz]} material={m.darkSteel} castShadow>
            <boxGeometry args={[0.24, 1.6, 0.24]} />
          </mesh>
        ))
      )}
      <RigidBody type="fixed">
        <mesh position={[0, 2.95, 0]} material={m.corrLight} castShadow receiveShadow userData={{ camCollider: true }}>
          <boxGeometry args={[5.8, 2.6, 3.8]} />
        </mesh>
      </RigidBody>
      {/* Steel deck & porch */}
      <mesh position={[0, 1.62, 0.55]} material={m.wood} castShadow receiveShadow>
        <boxGeometry args={[6.1, 0.18, 4.9]} />
      </mesh>
      {/* Exterior stairs up to porch */}
      {Array.from({ length: 5 }).map((_, i) => (
        <mesh key={i} position={[0, 0.25 + i * 0.28, 3.8 - i * 0.34]} material={m.wood} castShadow>
          <boxGeometry args={[1.6, 0.14, 0.32]} />
        </mesh>
      ))}
      {/* Yellow porch handrails with vertical steel stanchion posts */}
      <mesh position={[-1.95, 2.45, 2.9]} material={m.yellow}>
        <boxGeometry args={[2.1, 0.06, 0.06]} />
      </mesh>
      <mesh position={[1.95, 2.45, 2.9]} material={m.yellow}>
        <boxGeometry args={[2.1, 0.06, 0.06]} />
      </mesh>
      {[-2.95, -1.95, -0.95, 0.95, 1.95, 2.95].map((px, i) => (
        <mesh key={i} position={[px, 2.08, 2.9]} material={m.yellow}>
          <boxGeometry args={[0.06, 0.78, 0.06]} />
        </mesh>
      ))}
      {/* Sloped corrugated roof */}
      <mesh position={[0, 4.38, 0.1]} rotation={[0.08, 0, 0]} material={m.corrDark} castShadow>
        <boxGeometry args={[6.4, 0.2, 4.7]} />
      </mesh>
      {/* Warm lit office windows */}
      {[-1.75, 1.75].map((wx, i) => (
        <group key={i} position={[wx, 3.1, 1.92]}>
          <mesh material={m.darkSteel}>
            <boxGeometry args={[1.45, 1.0, 0.08]} />
          </mesh>
          <mesh position={[0, 0, 0.04]} material={m.windowWarm}>
            <boxGeometry args={[1.25, 0.8, 0.05]} />
          </mesh>
        </group>
      ))}
      <mesh position={[0, 2.7, 1.92]} material={m.darkSteel}>
        <boxGeometry args={[1.05, 1.9, 0.08]} />
      </mesh>
      {/* Waving flag on corner roof */}
      <group position={[2.6, 4.45, 1.6]}>
        <mesh position={[0, 1.75, 0]} material={m.darkSteel} castShadow>
          <cylinderGeometry args={[0.045, 0.06, 3.5, 8]} />
        </mesh>
        <mesh ref={flagRef} position={[0.85, 2.95, 0]} material={m.flag} castShadow>
          <planeGeometry args={[1.6, 0.9, 8, 3]} />
        </mesh>
      </group>

      <PaintedPlate text="Plutonium" position={[0, 4.02, 2.02]} accent="#14b8a6" width={2.5} />
      {/* Plutonium ore pile */}
      <OrePile position={[-4.8, 0, 1.8]} color="#0d9488" emissive="#2dd4bf" emissiveIntensity={0.62} metalness={0.55} roughness={0.28} />
    </group>
  );
}
