import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { Text, useTexture } from "@react-three/drei";
import { RigidBody } from "@react-three/rapier";
import { INTERACTABLES, REGION_META, getTerrainHeight, type RegionId } from "../data/worldLayout";
import { PORTFOLIO } from "../data/portfolio";
import { useGameStore } from "../state/useGameStore";
import { assetUrl } from "../utils/assetUrl";

function BillboardPortrait() {
  const tex = useTexture(assetUrl(PORTFOLIO.portrait));
  return (
    <mesh position={[0, 2.7, 0.22]}>
      <planeGeometry args={[2.1, 2.5]} />
      <meshStandardMaterial map={tex} roughness={0.6} />
    </mesh>
  );
}

function InteractableMarker({
  id,
  label,
  position,
  isNearest,
  isCompleted,
}: {
  id: string;
  label: string;
  position: [number, number, number];
  isNearest: boolean;
  isCompleted: boolean;
}) {
  const y = getTerrainHeight(position[0], position[2]);
  const ringRef = useRef<THREE.Mesh>(null);

  useFrame((_, dt) => {
    if (ringRef.current) {
      ringRef.current.rotation.z += dt * (isNearest ? 1.8 : 0.7);
    }
  });

  const color = isNearest ? "#a3e635" : isCompleted ? "#38bdf8" : "#f59e0b";

  return (
    <group position={[position[0], y, position[2]]} name={id}>
      <mesh ref={ringRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.14, 0]}>
        <ringGeometry args={[1.15, 1.4, 24]} />
        <meshBasicMaterial color={color} transparent opacity={isNearest ? 0.95 : 0.55} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0, 2.2, 0]}>
        <cylinderGeometry args={[0.04, 0.04, 3.6, 8]} />
        <meshBasicMaterial color={color} transparent opacity={isNearest ? 0.7 : 0.22} />
      </mesh>
      {isNearest && (
        <Text
          position={[0, 3.4, 0]}
          fontSize={0.45}
          color="#f8fafc"
          outlineWidth={0.04}
          outlineColor="#090d12"
          anchorX="center"
          anchorY="middle"
        >
          {`[E] ${label}`}
        </Text>
      )}
    </group>
  );
}

export function RegionBlockout() {
  const currentRegion = useGameStore((s) => s.currentRegion);
  const nearestInteractableId = useGameStore((s) => s.nearestInteractableId);
  const discoveredProjects = useGameStore((s) => s.discoveredProjects);
  const minedSkills = useGameStore((s) => s.minedSkills);
  const collectedLore = useGameStore((s) => s.collectedLore);
  const playerPos = useGameStore((s) => s.playerPos);

  const fogRef = useRef<THREE.FogExp2>(null);
  const ambientRef = useRef<THREE.AmbientLight>(null);
  const sunRef = useRef<THREE.DirectionalLight>(null);
  const marketRoofRef = useRef<THREE.Mesh>(null);

  const targetFog = useMemo(() => new THREE.Color(), []);
  const targetSky = useMemo(() => new THREE.Color(), []);

  useFrame((state, dt) => {
    const meta = REGION_META[currentRegion as RegionId];
    targetFog.set(meta.fogColor);
    targetSky.set(meta.skyTint);

    if (fogRef.current) {
      fogRef.current.color.lerp(targetFog, Math.min(1, dt * 1.8));
      fogRef.current.density = THREE.MathUtils.lerp(
        fogRef.current.density,
        currentRegion === "radiation" ? 0.014 : 0.0042,
        Math.min(1, dt * 1.8),
      );
    }
    if (state.scene.background instanceof THREE.Color) {
      state.scene.background.lerp(targetSky, Math.min(1, dt * 1.8));
    }
    if (ambientRef.current && sunRef.current) {
      const isNight = currentRegion === "radiation";
      ambientRef.current.intensity = THREE.MathUtils.lerp(ambientRef.current.intensity, isNight ? 0.45 : 0.9, dt * 2);
      sunRef.current.intensity = THREE.MathUtils.lerp(sunRef.current.intensity, isNight ? 0.65 : 2.1, dt * 2);
      sunRef.current.color.lerp(new THREE.Color(isNight ? "#6fa8dc" : "#fff4dc"), dt * 2);
    }

    // Fade supermarket roof when player walks inside (-229..-181, 14..42)
    if (marketRoofRef.current) {
      const inside = playerPos[0] < -180 && playerPos[0] > -232 && playerPos[2] > 10 && playerPos[2] < 46;
      const mat = marketRoofRef.current.material as THREE.MeshStandardMaterial;
      mat.opacity = THREE.MathUtils.lerp(mat.opacity, inside ? 0.08 : 0.95, Math.min(1, dt * 6));
    }
  });

  useEffect(() => {
    return () => {
      // Cleanup handled by R3F
    };
  }, []);

  const gwPeakY = getTerrainHeight(-25, -335);
  const radWaterY = -1.35;
  const quarryPitY = -4.2;

  return (
    <>
      <color attach="background" args={["#7fa7c7"]} />
      <fogExp2 ref={fogRef} attach="fog" args={["#b8c7d4", 0.0042]} />

      <ambientLight ref={ambientRef} intensity={0.9} color="#cfe2f3" />
      <hemisphereLight args={["#b8d8f0", "#4b4334", 0.55]} />
      <directionalLight
        ref={sunRef}
        position={[90, 120, 65]}
        intensity={2.1}
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-near={10}
        shadow-camera-far={340}
        shadow-camera-left={-110}
        shadow-camera-right={110}
        shadow-camera-top={110}
        shadow-camera-bottom={-110}
        shadow-bias={-0.0005}
      />

      {/* ================= BASE CAMP (0, 0) ================= */}
      <group name="region-basecamp">
        {/* Scrap & Timber Camp Perimeter Segments with N / E / W Gate Openings */}
        {[
          { p: [-18, 0, -28] as [number, number, number], s: [22, 3.4, 1.2] as [number, number, number] },
          { p: [18, 0, -28] as [number, number, number], s: [22, 3.4, 1.2] as [number, number, number] },
          { p: [-18, 0, 28] as [number, number, number], s: [22, 3.4, 1.2] as [number, number, number] },
          { p: [18, 0, 28] as [number, number, number], s: [22, 3.4, 1.2] as [number, number, number] },
          { p: [-28, 0, -16] as [number, number, number], s: [1.2, 3.4, 18] as [number, number, number] },
          { p: [-28, 0, 16] as [number, number, number], s: [1.2, 3.4, 18] as [number, number, number] },
          { p: [28, 0, -16] as [number, number, number], s: [1.2, 3.4, 18] as [number, number, number] },
          { p: [28, 0, 16] as [number, number, number], s: [1.2, 3.4, 18] as [number, number, number] },
        ].map((wall, idx) => (
          <RigidBody key={idx} type="fixed">
            <mesh
              position={[wall.p[0], getTerrainHeight(wall.p[0], wall.p[2]) + wall.s[1] / 2, wall.p[2]]}
              castShadow
              receiveShadow
              userData={{ camCollider: true }}
            >
              <boxGeometry args={wall.s} />
              <meshStandardMaterial color={idx % 2 === 0 ? "#5a4635" : "#4b5259"} roughness={0.9} metalness={0.25} />
            </mesh>
          </RigidBody>
        ))}

        {/* Campfire */}
        <group position={[0, getTerrainHeight(0, -4), -4]}>
          <mesh position={[0, 0.25, 0]} castShadow>
            <cylinderGeometry args={[0.9, 1.1, 0.35, 10]} />
            <meshStandardMaterial color="#3c3a37" roughness={0.95} />
          </mesh>
          <mesh position={[0, 0.55, 0]}>
            <coneGeometry args={[0.42, 0.85, 8]} />
            <meshStandardMaterial color="#fb923c" emissive="#ea580c" emissiveIntensity={2.2} roughness={0.4} />
          </mesh>
          <pointLight position={[0, 1.6, 0]} intensity={6} distance={18} color="#ff8a3d" />
        </group>

        {/* Quartermaster NPC Blockout */}
        <group position={[-4, getTerrainHeight(-4, -5), -5]}>
          <mesh position={[0, 1.05, 0]} castShadow>
            <capsuleGeometry args={[0.32, 1.0, 6, 12]} />
            <meshStandardMaterial color="#4a5d4e" roughness={0.85} />
          </mesh>
          <Text position={[0, 2.3, 0]} fontSize={0.38} color="#fde047" outlineWidth={0.03} outlineColor="#000">
            Quartermaster (About)
          </Text>
        </group>

        {/* Portrait Billboard */}
        <group position={[-8, getTerrainHeight(-8, -9), -9]} rotation={[0, 0.45, 0]}>
          <mesh position={[0, 2.4, 0]} castShadow userData={{ camCollider: true }}>
            <boxGeometry args={[2.5, 3.2, 0.35]} />
            <meshStandardMaterial color="#334155" roughness={0.75} metalness={0.3} />
          </mesh>
          <BillboardPortrait />
        </group>

        {/* Resume Supply Crate */}
        <mesh position={[5.5, getTerrainHeight(5.5, -4.5) + 0.6, -4.5]} castShadow>
          <boxGeometry args={[1.4, 1.2, 1.1]} />
          <meshStandardMaterial color="#657c3a" roughness={0.8} />
        </mesh>

        {/* Field Wardrobe */}
        <mesh position={[8.5, getTerrainHeight(8.5, 3) + 1.2, 3]} castShadow userData={{ camCollider: true }}>
          <boxGeometry args={[1.6, 2.4, 0.9]} />
          <meshStandardMaterial color="#573d2b" roughness={0.85} />
        </mesh>

        {/* Tents & Radio Tower */}
        <mesh position={[12, getTerrainHeight(12, -11) + 1.3, -11]} rotation={[0, -0.5, 0]} castShadow>
          <coneGeometry args={[3.2, 2.8, 4]} />
          <meshStandardMaterial color="#515c46" roughness={0.92} />
        </mesh>
        <mesh position={[-12, getTerrainHeight(-12, -14) + 1.3, -14]} rotation={[0, 0.6, 0]} castShadow>
          <coneGeometry args={[2.9, 2.5, 4]} />
          <meshStandardMaterial color="#645843" roughness={0.92} />
        </mesh>
        <group position={[15, getTerrainHeight(15, -18), -18]}>
          <mesh position={[0, 7.5, 0]} castShadow>
            <cylinderGeometry args={[0.35, 1.4, 15, 6]} />
            <meshStandardMaterial color="#525a63" metalness={0.65} roughness={0.5} wireframe />
          </mesh>
          <mesh position={[0, 15.2, 0]}>
            <sphereGeometry args={[0.28, 8, 8]} />
            <meshBasicMaterial color="#ef4444" />
          </mesh>
        </group>

        {/* Crossroads Signposts */}
        <group position={[0, getTerrainHeight(0, -14), -14]}>
          <mesh position={[0, 1.6, 0]} castShadow>
            <cylinderGeometry args={[0.1, 0.12, 3.2, 8]} />
            <meshStandardMaterial color="#5c4028" roughness={0.9} />
          </mesh>
          <Text position={[0, 3.3, 0]} fontSize={0.42} color="#fef08a" outlineWidth={0.04} outlineColor="#000">
            ↑ GREENWOODS (Projects) | ← BURLINGTON (Town) | QUARRY (Skills) →
          </Text>
        </group>
      </group>

      {/* ================= GREENWOODS & RADIATION ZONE (North) ================= */}
      <group name="region-greenwoods-blockout">
        {/* Distant Grey Mountain Peak Silhouette visible from Base Camp */}
        <mesh position={[-25, gwPeakY - 6, -335]} castShadow>
          <coneGeometry args={[58, 72, 7]} />
          <meshStandardMaterial color="#64748b" roughness={0.95} />
        </mesh>

        {/* Loot Mound */}
        <mesh position={[-5.5, getTerrainHeight(-5.5, -142) + 0.35, -142]} castShadow>
          <sphereGeometry args={[1.3, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2]} />
          <meshStandardMaterial color="#2f2419" roughness={0.95} />
        </mesh>

        {/* 01 Distributed Ledger Radio Masts */}
        <group position={[28, getTerrainHeight(28, -158), -158]}>
          {[0, 1, 2, 3, 4].map((i) => {
            const ang = (i / 5) * Math.PI * 2;
            return (
              <mesh key={i} position={[Math.cos(ang) * 4.5, 4, Math.sin(ang) * 4.5]} castShadow>
                <cylinderGeometry args={[0.14, 0.32, 8, 6]} />
                <meshStandardMaterial color="#475569" metalness={0.6} roughness={0.45} />
              </mesh>
            );
          })}
        </group>

        {/* 03 My Khata Fortified Trader Stall */}
        <mesh position={[25, getTerrainHeight(25, -126) + 1.8, -126]} castShadow userData={{ camCollider: true }}>
          <boxGeometry args={[5.5, 3.6, 4.2]} />
          <meshStandardMaterial color="#785134" roughness={0.88} />
        </mesh>

        {/* 04 LexiTree Giant Regrowing Tree */}
        <group position={[-26, getTerrainHeight(-26, -190), -190]}>
          <mesh position={[0, 4.8, 0]} castShadow userData={{ camCollider: true }}>
            <cylinderGeometry args={[0.9, 1.8, 9.6, 10]} />
            <meshStandardMaterial color="#4a3525" roughness={0.95} />
          </mesh>
          <mesh position={[0, 10.5, 0]} castShadow>
            <dodecahedronGeometry args={[4.4, 1]} />
            <meshStandardMaterial color="#2f5a2c" roughness={0.9} />
          </mesh>
        </group>

        {/* 05 Rythu Mitra Farm + Windmill */}
        <group position={[-30, getTerrainHeight(-30, -132), -132]}>
          <mesh position={[0, 4.2, 0]} castShadow>
            <cylinderGeometry args={[0.45, 0.85, 8.4, 8]} />
            <meshStandardMaterial color="#64748b" roughness={0.75} metalness={0.4} />
          </mesh>
          <mesh position={[0, 7.8, 0.7]} rotation={[0, 0, Math.PI / 4]}>
            <boxGeometry args={[5.2, 0.35, 0.12]} />
            <meshStandardMaterial color="#cbd5e1" roughness={0.6} />
          </mesh>
        </group>

        {/* Radiation Zone Basin Water & Container Bunker (02 SelectShans) */}
        <mesh position={[-12, radWaterY, -246]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[92, 68]} />
          <meshStandardMaterial color="#1d3223" roughness={0.22} metalness={0.35} transparent opacity={0.88} />
        </mesh>
        <RigidBody type="fixed">
          <mesh position={[-14, getTerrainHeight(-14, -240) + 1.6, -240]} rotation={[0, 0.28, 0]} castShadow userData={{ camCollider: true }}>
            <boxGeometry args={[7.2, 3.2, 3.1]} />
            <meshStandardMaterial color="#2c4a63" roughness={0.82} metalness={0.45} />
          </mesh>
        </RigidBody>
      </group>

      {/* ================= BURLINGTON (West) ================= */}
      <group name="region-burlington-blockout">
        {/* Water Tower Silhouette visible from Base Camp */}
        <group position={[-222, getTerrainHeight(-222, -32), -32]}>
          <mesh position={[0, 9, 0]} castShadow>
            <cylinderGeometry args={[0.4, 2.2, 18, 6]} />
            <meshStandardMaterial color="#475569" roughness={0.7} metalness={0.5} />
          </mesh>
          <mesh position={[0, 19.5, 0]} castShadow>
            <cylinderGeometry args={[3.4, 3.4, 4.5, 14]} />
            <meshStandardMaterial color="#64748b" roughness={0.6} metalness={0.4} />
          </mesh>
        </group>

        {/* Bus Shelter (burlington-2) */}
        <group position={[-168, getTerrainHeight(-168, -6.5), -6.5]}>
          <mesh position={[0, 1.5, -1.3]} castShadow userData={{ camCollider: true }}>
            <boxGeometry args={[5.2, 3.0, 0.3]} />
            <meshStandardMaterial color="#73787d" roughness={0.9} />
          </mesh>
          <mesh position={[0, 3.0, 0]} castShadow>
            <boxGeometry args={[5.4, 0.28, 2.8]} />
            <meshStandardMaterial color="#5c6166" roughness={0.85} />
          </mesh>
        </group>

        {/* Wrecked Silver Hatchback Blockout */}
        <mesh position={[-182, getTerrainHeight(-182, 4.5) + 0.75, 4.5]} rotation={[0, -0.35, 0]} castShadow>
          <boxGeometry args={[4.1, 1.4, 1.85]} />
          <meshStandardMaterial color="#94a3b8" roughness={0.55} metalness={0.65} />
        </mesh>

        {/* School (3 Classrooms) */}
        <RigidBody type="fixed">
          <mesh position={[-176, getTerrainHeight(-176, -26) + 2.4, -26]} castShadow receiveShadow userData={{ camCollider: true }}>
            <boxGeometry args={[24, 4.8, 12]} />
            <meshStandardMaterial color="#7a5846" roughness={0.88} />
          </mesh>
        </RigidBody>

        {/* Walkable Supermarket Shell (burlington-1) with roof fade */}
        <group position={[-205, getTerrainHeight(-205, 28), 28]}>
          <RigidBody type="fixed">
            <mesh position={[0, 2.6, 13]} castShadow receiveShadow userData={{ camCollider: true }}>
              <boxGeometry args={[32, 5.2, 0.6]} />
              <meshStandardMaterial color="#5f666c" roughness={0.9} />
            </mesh>
            <mesh position={[-15.7, 2.6, 0]} castShadow receiveShadow userData={{ camCollider: true }}>
              <boxGeometry args={[0.6, 5.2, 26]} />
              <meshStandardMaterial color="#5f666c" roughness={0.9} />
            </mesh>
            <mesh position={[15.7, 2.6, 0]} castShadow receiveShadow userData={{ camCollider: true }}>
              <boxGeometry args={[0.6, 5.2, 26]} />
              <meshStandardMaterial color="#5f666c" roughness={0.9} />
            </mesh>
          </RigidBody>
          {/* Terracotta floor */}
          <mesh position={[0, 0.06, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
            <planeGeometry args={[31, 26]} />
            <meshStandardMaterial color="#8c4b32" roughness={0.88} />
          </mesh>
          {/* Corrugated aisle partitions & shelf blockouts */}
          {[
            { p: [-7, 1.5, -2] as [number, number, number], s: [0.4, 3.0, 12] as [number, number, number] },
            { p: [0, 1.5, 1] as [number, number, number], s: [0.4, 3.0, 12] as [number, number, number] },
            { p: [7, 1.5, -2] as [number, number, number], s: [0.4, 3.0, 12] as [number, number, number] },
          ].map((aisle, idx) => (
            <group key={idx}>
              <RigidBody type="fixed">
                <mesh position={aisle.p} castShadow receiveShadow userData={{ camCollider: true }}>
                  <boxGeometry args={aisle.s} />
                  <meshStandardMaterial color="#646a70" roughness={0.88} metalness={0.35} />
                </mesh>
              </RigidBody>
              <mesh position={[aisle.p[0] + 0.5, 1.1, aisle.p[2]]} castShadow>
                <boxGeometry args={[0.55, 0.14, 10.5]} />
                <meshStandardMaterial color="#9e7b4f" roughness={0.85} />
              </mesh>
            </group>
          ))}
          {/* Roof that fades when inside */}
          <mesh ref={marketRoofRef} position={[0, 5.25, 0]}>
            <boxGeometry args={[32, 0.35, 26.5]} />
            <meshStandardMaterial color="#3c4248" roughness={0.85} transparent opacity={0.95} />
          </mesh>
        </group>

        {/* Post Office */}
        <RigidBody type="fixed">
          <mesh position={[-238, getTerrainHeight(-238, -22) + 2.2, -22]} castShadow receiveShadow userData={{ camCollider: true }}>
            <boxGeometry args={[14, 4.4, 11]} />
            <meshStandardMaterial color="#526478" roughness={0.85} />
          </mesh>
        </RigidBody>
      </group>

      {/* ================= QUARRY (East) ================= */}
      <group name="region-quarry-blockout">
        {/* Ochre Cliff Backdrop visible from Base Camp */}
        <mesh position={[258, getTerrainHeight(258, -18) + 12, -18]} castShadow>
          <boxGeometry args={[28, 34, 96]} />
          <meshStandardMaterial color="#b47436" roughness={0.95} />
        </mesh>

        {/* Corrugated Silo & Wooden Shed (quarry-1) */}
        <mesh position={[196, getTerrainHeight(196, -16) + 5.5, -16]} castShadow userData={{ camCollider: true }}>
          <cylinderGeometry args={[4.2, 4.2, 11, 18]} />
          <meshStandardMaterial color="#4b5156" roughness={0.65} metalness={0.55} />
        </mesh>
        <mesh position={[210, getTerrainHeight(210, -22) + 2.5, -22]} castShadow userData={{ camCollider: true }}>
          <boxGeometry args={[9, 5, 6]} />
          <meshStandardMaterial color="#6d5238" roughness={0.9} />
        </mesh>

        {/* Roadside Concrete Bollards (quarry-2) */}
        {[0, 1, 2, 3, 4, 5].map((i) => {
          const bx = 148 + i * 7;
          const bz = Math.sin(bx * 0.03) * 4 - 5;
          return (
            <mesh key={i} position={[bx, getTerrainHeight(bx, bz) + 0.5, bz]} castShadow>
              <cylinderGeometry args={[0.22, 0.25, 1.0, 8]} />
              <meshStandardMaterial color="#cbd5e1" roughness={0.85} />
            </mesh>
          );
        })}

        {/* Flooded Quarry Pit Water */}
        <mesh position={[226, quarryPitY, 20]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[26, 32]} />
          <meshStandardMaterial color="#1f4c58" roughness={0.18} metalness={0.35} transparent opacity={0.9} />
        </mesh>

        {/* 4 Colored Skill Ore Clusters */}
        {[
          { p: [176, -26] as [number, number], c: "#38bdf8" },
          { p: [216, -28] as [number, number], c: "#60a5fa" },
          { p: [178, 42] as [number, number], c: "#fb7185" },
          { p: [238, 38] as [number, number], c: "#fbbf24" },
        ].map((ore, idx) => (
          <mesh key={idx} position={[ore.p[0], getTerrainHeight(ore.p[0], ore.p[1]) + 1.2, ore.p[1]]} castShadow>
            <dodecahedronGeometry args={[1.7, 0]} />
            <meshStandardMaterial color={ore.c} emissive={ore.c} emissiveIntensity={0.45} roughness={0.35} />
          </mesh>
        ))}

        {/* Mine-Cart Experience Track */}
        <mesh position={[215, getTerrainHeight(215, 28) + 0.3, 28]} rotation={[0, -0.55, 0]}>
          <boxGeometry args={[52, 0.3, 1.8]} />
          <meshStandardMaterial color="#475569" metalness={0.7} roughness={0.45} />
        </mesh>
      </group>

      {/* ================= INTERACTABLE MARKERS ================= */}
      {INTERACTABLES.map((item) => {
        const isCompleted =
          (item.kind === "project" && item.refId ? discoveredProjects.includes(item.refId) : false) ||
          (item.kind === "skill-cluster" && item.refId ? minedSkills.some((s) => s.startsWith(item.refId ?? "")) : false) ||
          (item.kind === "loot" && item.refId ? collectedLore.includes(item.refId) : false);
        return (
          <InteractableMarker
            key={item.id}
            id={item.id}
            label={item.label}
            position={item.position}
            isNearest={nearestInteractableId === item.id}
            isCompleted={isCompleted}
          />
        );
      })}
    </>
  );
}
