import { useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { Text, useTexture } from "@react-three/drei";
import { RigidBody } from "@react-three/rapier";
import { INTERACTABLES, getTerrainHeight } from "../data/worldLayout";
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
}: {
  id: string;
  label: string;
  position: [number, number, number];
  isNearest: boolean;
}) {
  const y = getTerrainHeight(position[0], position[2]);
  const ringRef = useRef<THREE.Mesh>(null);

  useFrame((_, dt) => {
    if (ringRef.current) {
      ringRef.current.rotation.z += dt * 1.4;
    }
  });

  // Inside Greenwoods trail slice, keep visual markers subtle (only show ring when within interaction range)
  if (!isNearest && position[2] < -75) return null;

  return (
    <group position={[position[0], y, position[2]]} name={id}>
      <mesh ref={ringRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.1, 0]}>
        <ringGeometry args={[1.05, 1.25, 24]} />
        <meshBasicMaterial color="#a3e635" transparent opacity={isNearest ? 0.85 : 0.3} side={THREE.DoubleSide} />
      </mesh>
      {isNearest && position[2] >= -75 && (
        <Text
          position={[0, 2.5, 0]}
          fontSize={0.36}
          color="#f8fafc"
          outlineWidth={0.03}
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
  const nearestInteractableId = useGameStore((s) => s.nearestInteractableId);
  const playerPos = useGameStore((s) => s.playerPos);
  const marketRoofRef = useRef<THREE.Mesh>(null);

  useFrame((_, dt) => {
    if (marketRoofRef.current) {
      const inside = playerPos[0] < -180 && playerPos[0] > -232 && playerPos[2] > 10 && playerPos[2] < 46;
      const mat = marketRoofRef.current.material as THREE.MeshStandardMaterial;
      mat.opacity = THREE.MathUtils.lerp(mat.opacity, inside ? 0.08 : 0.95, Math.min(1, dt * 6));
    }
  });

  const radWaterY = -1.35;
  const quarryPitY = -4.2;

  return (
    <>
      {/* ================= BASE CAMP (0, 0) ================= */}
      <group name="region-basecamp">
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

        <group position={[-8, getTerrainHeight(-8, -9), -9]} rotation={[0, 0.45, 0]}>
          <mesh position={[0, 2.4, 0]} castShadow userData={{ camCollider: true }}>
            <boxGeometry args={[2.5, 3.2, 0.35]} />
            <meshStandardMaterial color="#334155" roughness={0.75} metalness={0.3} />
          </mesh>
          <BillboardPortrait />
        </group>

        <mesh position={[5.5, getTerrainHeight(5.5, -4.5) + 0.6, -4.5]} castShadow>
          <boxGeometry args={[1.4, 1.2, 1.1]} />
          <meshStandardMaterial color="#657c3a" roughness={0.8} />
        </mesh>

        <mesh position={[8.5, getTerrainHeight(8.5, 3) + 1.2, 3]} castShadow userData={{ camCollider: true }}>
          <boxGeometry args={[1.6, 2.4, 0.9]} />
          <meshStandardMaterial color="#573d2b" roughness={0.85} />
        </mesh>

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

      {/* ================= RADIATION ZONE BASIN (North beyond -215) ================= */}
      <group name="region-radiation-blockout">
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

      {/* ================= BURLINGTON (West, Blockout until Phase 4) ================= */}
      <group name="region-burlington-blockout">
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
        <RigidBody type="fixed">
          <mesh position={[-176, getTerrainHeight(-176, -26) + 2.4, -26]} castShadow receiveShadow userData={{ camCollider: true }}>
            <boxGeometry args={[24, 4.8, 12]} />
            <meshStandardMaterial color="#7a5846" roughness={0.88} />
          </mesh>
        </RigidBody>
        <group position={[-205, getTerrainHeight(-205, 28), 28]}>
          <mesh position={[0, 0.06, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
            <planeGeometry args={[31, 26]} />
            <meshStandardMaterial color="#8c4b32" roughness={0.88} />
          </mesh>
          <mesh ref={marketRoofRef} position={[0, 5.25, 0]}>
            <boxGeometry args={[32, 0.35, 26.5]} />
            <meshStandardMaterial color="#3c4248" roughness={0.85} transparent opacity={0.95} />
          </mesh>
        </group>
      </group>

      {/* ================= QUARRY (East, Blockout until Phase 3) ================= */}
      <group name="region-quarry-blockout">
        <mesh position={[196, getTerrainHeight(196, -16) + 5.5, -16]} castShadow userData={{ camCollider: true }}>
          <cylinderGeometry args={[4.2, 4.2, 11, 18]} />
          <meshStandardMaterial color="#4b5156" roughness={0.65} metalness={0.55} />
        </mesh>
        <mesh position={[226, quarryPitY, 20]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[26, 32]} />
          <meshStandardMaterial color="#1f4c58" roughness={0.18} metalness={0.35} transparent opacity={0.9} />
        </mesh>
      </group>

      {INTERACTABLES.map((item) => (
        <InteractableMarker
          key={item.id}
          id={item.id}
          label={item.label}
          position={item.position}
          isNearest={nearestInteractableId === item.id}
        />
      ))}
    </>
  );
}
