import { useMemo } from "react";
import { Text } from "@react-three/drei";
import { RigidBody } from "@react-three/rapier";
import { CITY_LANDMARKS } from "./cityLayout";

type ClickHandler = (e: { delta: number; stopPropagation: () => void }) => void;

/** Real supermarket with stocked grocery aisles, fridges, trolleys, checkout counters, and one marked Certifications aisle */
export function Supermarket({ onClick }: { onClick?: ClickHandler }) {
  const { x, z } = CITY_LANDMARKS.supermarket;

  const groceryItems = useMemo(() => {
    const palette = ["#ef4444", "#22c55e", "#f59e0b", "#3b82f6", "#f97316", "#eab308", "#ec4899", "#14b8a6"];
    const items: { x: number; y: number; z: number; c: string; cyl: boolean }[] = [];
    const aisleZs = [-5.6, -2.6, 5.4];
    let idx = 0;
    for (const az of aisleZs) {
      for (const sx of [-2.4, -1.3, -0.2, 0.9, 2.0, 3.1]) {
        for (const sy of [0.55, 1.1, 1.65, 2.2]) {
          items.push({ x: sx, y: sy, z: az + 0.36, c: palette[idx % palette.length], cyl: idx % 3 === 0 });
          items.push({ x: sx, y: sy, z: az - 0.36, c: palette[(idx + 3) % palette.length], cyl: (idx + 1) % 3 === 0 });
          idx++;
        }
      }
    }
    return items;
  }, []);

  return (
    <group position={[x, 0, z]} onClick={onClick}>
      {/* Floor slab (clean light supermarket tile) */}
      <mesh position={[0, 0.08, 0]} receiveShadow>
        <boxGeometry args={[18.2, 0.16, 16.4]} />
        <meshStandardMaterial color="#e5e7eb" roughness={0.48} />
      </mesh>

      {/* Walls & PERMANENT Roof (never disappears) */}
      <RigidBody type="fixed">
        {/* Back wall (+X) */}
        <mesh position={[8.8, 2.75, 0]} castShadow receiveShadow userData={{ camCollider: true }}>
          <boxGeometry args={[0.5, 5.5, 16.2]} />
          <meshStandardMaterial color="#f1f5f9" roughness={0.82} />
        </mesh>
        {/* North wall (-Z) */}
        <mesh position={[0, 2.75, -7.9]} castShadow receiveShadow userData={{ camCollider: true }}>
          <boxGeometry args={[18.0, 5.5, 0.45]} />
          <meshStandardMaterial color="#e2e8f0" roughness={0.82} />
        </mesh>
        {/* South wall (+Z) */}
        <mesh position={[0, 2.75, 7.9]} castShadow receiveShadow userData={{ camCollider: true }}>
          <boxGeometry args={[18.0, 5.5, 0.45]} />
          <meshStandardMaterial color="#e2e8f0" roughness={0.82} />
        </mesh>
        {/* Front wall (-X) with wide 6.4m entrance */}
        <mesh position={[-8.8, 2.75, -5.6]} castShadow receiveShadow userData={{ camCollider: true }}>
          <boxGeometry args={[0.45, 5.5, 4.8]} />
          <meshStandardMaterial color="#cbd5e1" roughness={0.78} />
        </mesh>
        <mesh position={[-8.8, 2.75, 5.6]} castShadow receiveShadow userData={{ camCollider: true }}>
          <boxGeometry args={[0.45, 5.5, 4.8]} />
          <meshStandardMaterial color="#cbd5e1" roughness={0.78} />
        </mesh>
      </RigidBody>

      {/* Glass storefront windows */}
      <mesh position={[-9.05, 2.2, -5.6]}>
        <boxGeometry args={[0.08, 3.0, 3.6]} />
        <meshStandardMaterial color="#bae6fd" transparent opacity={0.42} roughness={0.12} metalness={0.35} />
      </mesh>
      <mesh position={[-9.05, 2.2, 5.6]}>
        <boxGeometry args={[0.08, 3.0, 3.6]} />
        <meshStandardMaterial color="#bae6fd" transparent opacity={0.42} roughness={0.12} metalness={0.35} />
      </mesh>

      {/* PERMANENT Roof + green supermarket fascia stripe */}
      <mesh position={[0, 5.65, 0]} castShadow receiveShadow>
        <boxGeometry args={[18.6, 0.45, 16.8]} />
        <meshStandardMaterial color="#334155" roughness={0.76} />
      </mesh>
      <mesh position={[-9.2, 5.15, 0]}>
        <boxGeometry args={[0.26, 1.1, 16.6]} />
        <meshStandardMaterial color="#15803d" roughness={0.62} />
      </mesh>
      <Text
        position={[-9.36, 5.15, 0]}
        rotation={[0, -Math.PI / 2, 0]}
        fontSize={0.58}
        color="#ffffff"
        anchorX="center"
        anchorY="middle"
      >
        Burlington Supermarket
      </Text>

      {/* Overhead fluorescent ceiling light strips */}
      {[-4.2, 0, 4.2].map((lz, i) => (
        <mesh key={i} position={[0, 5.36, lz]}>
          <boxGeometry args={[12.5, 0.06, 0.34]} />
          <meshBasicMaterial color="#ffffff" />
        </mesh>
      ))}
      <pointLight position={[0, 4.7, 0]} intensity={4.0} distance={18} color="#f8fafc" />

      {/* 3 Stocked Grocery Gondola Aisles */}
      {[-5.6, -2.6, 5.4].map((az, idx) => (
        <group key={idx} position={[0.35, 0.16, az]}>
          <RigidBody type="fixed">
            <mesh position={[0, 1.25, 0]} castShadow receiveShadow>
              <boxGeometry args={[6.8, 2.5, 0.72]} />
              <meshStandardMaterial color="#f8fafc" roughness={0.6} />
            </mesh>
          </RigidBody>
          {[0.42, 0.96, 1.5, 2.04].map((sy, si) => (
            <mesh key={si} position={[0, sy, 0]}>
              <boxGeometry args={[6.9, 0.05, 1.02]} />
              <meshStandardMaterial color="#cbd5e1" roughness={0.55} />
            </mesh>
          ))}
        </group>
      ))}

      {/* Stocked grocery packages, boxes & cans */}
      {groceryItems.map((it, i) => (
        <mesh key={i} position={[it.x, it.y + 0.16, it.z]}>
          {it.cyl ? <cylinderGeometry args={[0.14, 0.14, 0.36, 8]} /> : <boxGeometry args={[0.34, 0.34, 0.22]} />}
          <meshStandardMaterial color={it.c} roughness={0.48} />
        </mesh>
      ))}

      {/* ONE Clearly Marked Certifications Aisle (z = +1.4) */}
      <group position={[0.6, 0.16, 1.4]}>
        <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[8.4, 2.4]} />
          <meshStandardMaterial color="#dbeafe" roughness={0.5} />
        </mesh>
        {/* Overhead hanging aisle sign */}
        <mesh position={[0, 3.6, 0]}>
          <boxGeometry args={[4.4, 0.65, 0.14]} />
          <meshStandardMaterial color="#1d4ed8" roughness={0.4} />
        </mesh>
        <Text position={[0, 3.6, 0.1]} fontSize={0.34} color="#ffffff" anchorX="center" anchorY="middle">
          Certifications
        </Text>
        <Text position={[0, 3.6, -0.1]} rotation={[0, Math.PI, 0]} fontSize={0.34} color="#ffffff" anchorX="center" anchorY="middle">
          Certifications
        </Text>
        {/* Clean certificate display shelf */}
        <RigidBody type="fixed">
          <mesh position={[0, 1.0, 0]} castShadow>
            <boxGeometry args={[6.2, 2.0, 0.55]} />
            <meshStandardMaterial color="#1e293b" roughness={0.5} />
          </mesh>
        </RigidBody>
        {[
          { x: -2.1, label: "AWS DVA-C02", color: "#f59e0b" },
          { x: -0.7, label: "GitHub Found.", color: "#94a3b8" },
          { x: 0.7, label: "Azure AZ-900", color: "#38bdf8" },
          { x: 2.1, label: "WBAN / LC200", color: "#a855f7" },
        ].map((c, ci) => (
          <group key={ci} position={[c.x, 1.25, -0.32]}>
            <mesh>
              <boxGeometry args={[1.15, 0.82, 0.06]} />
              <meshStandardMaterial color="#ffffff" roughness={0.3} />
            </mesh>
            <mesh position={[0, 0.32, -0.04]}>
              <boxGeometry args={[1.1, 0.12, 0.02]} />
              <meshStandardMaterial color={c.color} />
            </mesh>
            <Text position={[0, 0, -0.05]} rotation={[0, Math.PI, 0]} fontSize={0.14} color="#0f172a" anchorX="center" anchorY="middle">
              {c.label}
            </Text>
          </group>
        ))}
      </group>

      {/* Back-wall Refrigerated Beverage / Dairy Fridges */}
      <group position={[7.8, 0.16, 0]}>
        {[-4.8, -1.6, 1.6, 4.8].map((fz, fi) => (
          <group key={fi} position={[0, 0, fz]}>
            <RigidBody type="fixed">
              <mesh position={[0, 1.45, 0]} castShadow>
                <boxGeometry args={[1.2, 2.9, 2.8]} />
                <meshStandardMaterial color="#334155" roughness={0.5} />
              </mesh>
            </RigidBody>
            {/* Illuminated glass fridge interior */}
            <mesh position={[-0.62, 1.48, 0]}>
              <boxGeometry args={[0.06, 2.35, 2.5]} />
              <meshStandardMaterial color="#e0f2fe" emissive="#bae6fd" emissiveIntensity={0.75} roughness={0.1} />
            </mesh>
            {/* Fridge door frame mullions */}
            {[-0.6, 0.6].map((mz, mi) => (
              <mesh key={mi} position={[-0.66, 1.48, mz]}>
                <boxGeometry args={[0.04, 2.4, 0.06]} />
                <meshStandardMaterial color="#64748b" metalness={0.7} />
              </mesh>
            ))}
          </group>
        ))}
      </group>

      {/* 2 Checkout Counters with conveyor belts & registers near front */}
      {[-3.2, 3.2].map((cz, ci) => (
        <group key={ci} position={[-5.4, 0.16, cz]}>
          <RigidBody type="fixed">
            <mesh position={[0, 0.48, 0]} castShadow>
              <boxGeometry args={[1.05, 0.96, 2.8]} />
              <meshStandardMaterial color="#15803d" roughness={0.62} />
            </mesh>
          </RigidBody>
          {/* Black conveyor belt */}
          <mesh position={[0, 0.98, 0.25]}>
            <boxGeometry args={[0.72, 0.04, 1.8]} />
            <meshStandardMaterial color="#18181b" roughness={0.7} />
          </mesh>
          {/* Cash register terminal */}
          <mesh position={[0.15, 1.18, -0.95]}>
            <boxGeometry args={[0.42, 0.36, 0.42]} />
            <meshStandardMaterial color="#e2e8f0" roughness={0.4} />
          </mesh>
        </group>
      ))}

      {/* 3 Shopping Trolleys parked neatly by entrance */}
      {[-1.5, -0.5, 0.5].map((tx, ti) => (
        <group key={ti} position={[-7.5, 0.16, -3.4 + tx * 0.72]}>
          <mesh position={[0, 0.58, 0]} castShadow>
            <boxGeometry args={[0.72, 0.52, 0.52]} />
            <meshStandardMaterial color="#94a3b8" wireframe />
          </mesh>
          <mesh position={[0, 0.28, 0]}>
            <boxGeometry args={[0.68, 0.06, 0.48]} />
            <meshStandardMaterial color="#64748b" metalness={0.7} />
          </mesh>
          <mesh position={[0.38, 0.88, 0]}>
            <boxGeometry args={[0.06, 0.06, 0.52]} />
            <meshStandardMaterial color="#dc2626" />
          </mesh>
        </group>
      ))}
    </group>
  );
}
