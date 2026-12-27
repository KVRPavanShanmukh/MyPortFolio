import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Text } from "@react-three/drei";
import { RigidBody } from "@react-three/rapier";
import { areaLocalToWorld } from "../../data/worldLayout";
import { useGameStore } from "../../state/useGameStore";

export const mallState = {
  nearChangingRoom: false,
};

/** Small modern Burlington Mall with a Changing Room to switch between Armour (Radiation Suit) and IT Employee outfit */
export function BurlingtonMall() {
  const x = 15.6;
  const z = -6.0;
  const costume = useGameStore((s) => s.costume);
  const setCostume = useGameStore((s) => s.setCostume);
  const prevNear = useRef(false);

  useFrame(() => {
    const p = useGameStore.getState().playerPos;
    const [wx, wz] = areaLocalToWorld("burlington", x, z);
    const d = Math.hypot(p[0] - wx, p[2] - wz);
    const near = d < 6.8;
    if (near !== prevNear.current) {
      prevNear.current = near;
      mallState.nearChangingRoom = near;
    }
  });

  return (
    <group position={[x, 0, z]}>
      {/* Mall floor pad */}
      <mesh position={[0, 0.08, 0]} receiveShadow>
        <boxGeometry args={[10.8, 0.16, 9.6]} />
        <meshStandardMaterial color="#f1f5f9" roughness={0.45} />
      </mesh>
      <RigidBody type="fixed">
        {/* Back wall (+X) */}
        <mesh position={[5.1, 2.35, 0]} castShadow receiveShadow userData={{ camCollider: true }}>
          <boxGeometry args={[0.4, 4.7, 9.4]} />
          <meshStandardMaterial color="#e2e8f0" roughness={0.75} />
        </mesh>
        {/* North wall (-Z) */}
        <mesh position={[0, 2.35, -4.5]} castShadow receiveShadow userData={{ camCollider: true }}>
          <boxGeometry args={[10.4, 4.7, 0.4]} />
          <meshStandardMaterial color="#cbd5e1" roughness={0.75} />
        </mesh>
        {/* South wall (+Z) */}
        <mesh position={[0, 2.35, 4.5]} castShadow receiveShadow userData={{ camCollider: true }}>
          <boxGeometry args={[10.4, 4.7, 0.4]} />
          <meshStandardMaterial color="#cbd5e1" roughness={0.75} />
        </mesh>
        {/* Front wing walls (-X) with wide open doorway */}
        <mesh position={[-5.1, 2.35, -3.2]} castShadow userData={{ camCollider: true }}>
          <boxGeometry args={[0.35, 4.7, 2.8]} />
          <meshStandardMaterial color="#1e293b" roughness={0.5} />
        </mesh>
        <mesh position={[-5.1, 2.35, 3.2]} castShadow userData={{ camCollider: true }}>
          <boxGeometry args={[0.35, 4.7, 2.8]} />
          <meshStandardMaterial color="#1e293b" roughness={0.5} />
        </mesh>
      </RigidBody>
      {/* Roof + accent fascia */}
      <mesh position={[0, 4.85, 0]} castShadow receiveShadow>
        <boxGeometry args={[11.2, 0.42, 10.0]} />
        <meshStandardMaterial color="#0f172a" roughness={0.6} />
      </mesh>
      <mesh position={[-5.55, 4.45, 0]}>
        <boxGeometry args={[0.18, 0.85, 9.8]} />
        <meshStandardMaterial color="#0284c7" emissive="#0369a1" emissiveIntensity={0.35} />
      </mesh>
      <Text position={[-5.68, 4.45, 0]} rotation={[0, -Math.PI / 2, 0]} fontSize={0.54} color="#f8fafc" anchorX="center" anchorY="middle">
        Burlington Mall
      </Text>

      <pointLight position={[0, 4.1, 0]} intensity={3.2} distance={12} color="#e0f2fe" />

      {/* Changing Room Booth & Interactive Toggle */}
      <group position={[2.6, 0.16, 0]}>
        <mesh position={[0, 1.4, -2.0]}>
          <boxGeometry args={[2.8, 2.8, 0.18]} />
          <meshStandardMaterial color="#334155" roughness={0.6} />
        </mesh>
        <mesh position={[0, 1.4, 2.0]}>
          <boxGeometry args={[2.8, 2.8, 0.18]} />
          <meshStandardMaterial color="#334155" roughness={0.6} />
        </mesh>
        {/* Mirror */}
        <mesh position={[2.25, 1.45, 0]} rotation={[0, -Math.PI / 2, 0]}>
          <planeGeometry args={[1.6, 2.2]} />
          <meshStandardMaterial color="#bae6fd" metalness={0.95} roughness={0.05} />
        </mesh>
        {/* Switch Button Stand */}
        <group
          position={[-1.4, 1.2, 0]}
          onClick={(e) => {
            if (e.delta <= 6) {
              e.stopPropagation();
              setCostume(costume === "armour" ? "employee" : "armour");
            }
          }}
        >
          <mesh castShadow>
            <boxGeometry args={[0.22, 1.0, 2.0]} />
            <meshStandardMaterial color="#0f172a" roughness={0.4} />
          </mesh>
          <Text position={[-0.14, 0.18, 0]} rotation={[0, -Math.PI / 2, 0]} fontSize={0.22} color="#38bdf8" anchorX="center" anchorY="middle">
            Changing Room
          </Text>
          <Text position={[-0.14, -0.18, 0]} rotation={[0, -Math.PI / 2, 0]} fontSize={0.18} color="#f8fafc" anchorX="center" anchorY="middle">
            {costume === "armour" ? "Switch: IT Employee" : "Switch: Armour"}
          </Text>
        </group>
      </group>
    </group>
  );
}
