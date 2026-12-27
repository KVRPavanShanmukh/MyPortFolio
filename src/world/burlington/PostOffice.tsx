import { useMemo } from "react";
import { Text } from "@react-three/drei";
import { RigidBody } from "@react-three/rapier";
import { CITY_LANDMARKS } from "./cityLayout";

type ClickHandler = (e: { delta: number; stopPropagation: () => void }) => void;

/** Modern civic Post Office with portico canopy, service counters, parcel shelves, PO boxes, and red pillar post box */
export function PostOffice({ onClick }: { onClick?: ClickHandler }) {
  const { x, z } = CITY_LANDMARKS.postOffice;

  const parcelBoxes = useMemo(() => {
    const items: { y: number; z: number; w: number; h: number; d: number; c: string }[] = [];
    const colors = ["#b47b48", "#c89660", "#a66c3a", "#d4a977", "#8d5b34"];
    const shelfYs = [0.75, 1.45, 2.15, 2.85];
    let idx = 0;
    for (const sy of shelfYs) {
      for (let sz = -3.8; sz <= 3.8; sz += 1.05) {
        if ((idx + 1) % 7 === 0) {
          idx++;
          continue;
        }
        items.push({
          y: sy,
          z: sz,
          w: 0.52 + (idx % 2) * 0.14,
          h: 0.36 + (idx % 3) * 0.08,
          d: 0.62 + ((idx + 1) % 2) * 0.18,
          c: colors[idx % colors.length],
        });
        idx++;
      }
    }
    return items;
  }, []);

  return (
    <group position={[x, 0, z]} onClick={onClick}>
      {/* Civic concrete plinth */}
      <mesh position={[0.4, 0.12, 0]} receiveShadow>
        <boxGeometry args={[14.2, 0.24, 12.8]} />
        <meshStandardMaterial color="#cbd5e1" roughness={0.85} />
      </mesh>

      {/* Interior light terrazzo floor */}
      <mesh position={[-0.2, 0.25, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[11.6, 11.4]} />
        <meshStandardMaterial color="#e2e8f0" roughness={0.55} />
      </mesh>

      {/* Structural walls (West back wall, North & South walls, East front with wide open doorway) */}
      <RigidBody type="fixed">
        {/* Back wall (-X) */}
        <mesh position={[-6.0, 2.75, 0]} castShadow receiveShadow userData={{ camCollider: true }}>
          <boxGeometry args={[0.5, 5.2, 12.0]} />
          <meshStandardMaterial color="#e7e5e4" roughness={0.82} />
        </mesh>
        {/* North wall (-Z) */}
        <mesh position={[-0.2, 2.75, -5.85]} castShadow receiveShadow userData={{ camCollider: true }}>
          <boxGeometry args={[12.0, 5.2, 0.45]} />
          <meshStandardMaterial color="#d6d3d1" roughness={0.82} />
        </mesh>
        {/* South wall (+Z) */}
        <mesh position={[-0.2, 2.75, 5.85]} castShadow receiveShadow userData={{ camCollider: true }}>
          <boxGeometry args={[12.0, 5.2, 0.45]} />
          <meshStandardMaterial color="#d6d3d1" roughness={0.82} />
        </mesh>
        {/* Front glass-framed wing walls (+X) leaving 4.4m wide center entrance */}
        <mesh position={[5.6, 2.75, -4.0]} castShadow userData={{ camCollider: true }}>
          <boxGeometry args={[0.42, 5.2, 3.8]} />
          <meshStandardMaterial color="#cbd5e1" roughness={0.7} />
        </mesh>
        <mesh position={[5.6, 2.75, 4.0]} castShadow userData={{ camCollider: true }}>
          <boxGeometry args={[0.42, 5.2, 3.8]} />
          <meshStandardMaterial color="#cbd5e1" roughness={0.7} />
        </mesh>
      </RigidBody>

      {/* Architectural glass display windows in front wings */}
      <mesh position={[5.84, 2.1, -3.9]}>
        <boxGeometry args={[0.08, 2.9, 2.6]} />
        <meshStandardMaterial color="#7dd3fc" transparent opacity={0.45} metalness={0.5} roughness={0.12} />
      </mesh>
      <mesh position={[5.84, 2.1, 3.9]}>
        <boxGeometry args={[0.08, 2.9, 2.6]} />
        <meshStandardMaterial color="#7dd3fc" transparent opacity={0.45} metalness={0.5} roughness={0.12} />
      </mesh>

      {/* Permanent roof slab with civic red-slate parapet trim */}
      <mesh position={[0.2, 5.5, 0]} castShadow receiveShadow>
        <boxGeometry args={[13.2, 0.48, 12.6]} />
        <meshStandardMaterial color="#334155" roughness={0.72} />
      </mesh>
      <mesh position={[6.72, 5.5, 0]}>
        <boxGeometry args={[0.24, 0.62, 12.6]} />
        <meshStandardMaterial color="#b91c1c" roughness={0.55} />
      </mesh>

      {/* Sheltered front portico overhang & columns */}
      <mesh position={[7.0, 4.3, 0]} castShadow receiveShadow>
        <boxGeometry args={[2.8, 0.28, 8.6]} />
        <meshStandardMaterial color="#92400e" roughness={0.7} />
      </mesh>
      {[-3.6, 3.6].map((cz, i) => (
        <mesh key={i} position={[8.0, 2.25, cz]} castShadow>
          <cylinderGeometry args={[0.18, 0.22, 4.1, 10]} />
          <meshStandardMaterial color="#1e293b" metalness={0.55} roughness={0.35} />
        </mesh>
      ))}

      {/* Plain Name Fascia Sign */}
      <Text
        position={[6.9, 5.5, 0]}
        rotation={[0, Math.PI / 2, 0]}
        fontSize={0.54}
        color="#ffffff"
        anchorX="center"
        anchorY="middle"
      >
        Burlington Post Office
      </Text>

      {/* Interior warm LED ceiling light */}
      <pointLight position={[0.5, 4.7, 0]} intensity={3.5} distance={15} color="#fff7ed" />
      <mesh position={[0.5, 5.18, -2.2]}>
        <boxGeometry args={[7.2, 0.08, 0.4]} />
        <meshBasicMaterial color="#fef9c3" />
      </mesh>
      <mesh position={[0.5, 5.18, 2.2]}>
        <boxGeometry args={[7.2, 0.08, 0.4]} />
        <meshBasicMaterial color="#fef9c3" />
      </mesh>

      {/* Service Counters (3 open civic desks with scales & monitors) */}
      <group position={[0.6, 0.25, 0]}>
        <RigidBody type="fixed">
          <mesh position={[0, 0.52, 0]} castShadow receiveShadow>
            <boxGeometry args={[1.05, 1.04, 7.6]} />
            <meshStandardMaterial color="#92400e" roughness={0.62} />
          </mesh>
        </RigidBody>
        {/* Counter top stone slab */}
        <mesh position={[0, 1.08, 0]} receiveShadow>
          <boxGeometry args={[1.22, 0.1, 7.8]} />
          <meshStandardMaterial color="#f1f5f9" roughness={0.35} />
        </mesh>
        {[-2.4, 0, 2.4].map((cz, i) => (
          <group key={i} position={[0, 1.13, cz]}>
            {/* Low-barrier glass divider */}
            <mesh position={[0.38, 0.42, 0]}>
              <boxGeometry args={[0.04, 0.84, 1.6]} />
              <meshStandardMaterial color="#bae6fd" transparent opacity={0.38} roughness={0.1} />
            </mesh>
            {/* Weighing scale pad */}
            <mesh position={[0.18, 0.04, -0.35]}>
              <boxGeometry args={[0.42, 0.08, 0.42]} />
              <meshStandardMaterial color="#334155" metalness={0.7} roughness={0.3} />
            </mesh>
            {/* Terminal monitor */}
            <mesh position={[-0.22, 0.26, 0.28]} rotation={[0, Math.PI / 2, 0]}>
              <boxGeometry args={[0.52, 0.34, 0.06]} />
              <meshStandardMaterial color="#0f172a" roughness={0.4} />
            </mesh>
          </group>
        ))}
      </group>

      {/* Customer packing island near entrance */}
      <group position={[3.3, 0.25, -2.5]}>
        <mesh position={[0, 0.48, 0]} castShadow>
          <boxGeometry args={[1.2, 0.96, 2.6]} />
          <meshStandardMaterial color="#cbd5e1" roughness={0.6} />
        </mesh>
        <mesh position={[0, 1.0, 0]}>
          <boxGeometry args={[1.35, 0.08, 2.75]} />
          <meshStandardMaterial color="#b47b48" roughness={0.75} />
        </mesh>
      </group>

      {/* Floor-to-ceiling parcel shelves behind counters */}
      <group position={[-4.9, 0.25, 0]}>
        <mesh position={[0, 1.85, 0]} castShadow>
          <boxGeometry args={[0.85, 3.7, 9.2]} />
          <meshStandardMaterial color="#475569" roughness={0.65} metalness={0.45} />
        </mesh>
        {[0.55, 1.25, 1.95, 2.65].map((sy, i) => (
          <mesh key={i} position={[0.1, sy, 0]}>
            <boxGeometry args={[0.92, 0.08, 9.1]} />
            <meshStandardMaterial color="#64748b" metalness={0.5} roughness={0.4} />
          </mesh>
        ))}
        {parcelBoxes.map((b, bi) => (
          <mesh key={bi} position={[0.18, b.y, b.z]} castShadow>
            <boxGeometry args={[b.w, b.h, b.d]} />
            <meshStandardMaterial color={b.c} roughness={0.86} />
          </mesh>
        ))}
      </group>

      {/* PO Box Locker Bank along North interior wall */}
      <group position={[-1.8, 0.25, -5.4]}>
        <mesh position={[0, 1.3, 0]}>
          <boxGeometry args={[4.2, 2.2, 0.36]} />
          <meshStandardMaterial color="#94a3b8" metalness={0.65} roughness={0.35} />
        </mesh>
        {[-1.5, -0.5, 0.5, 1.5].map((lx, i) => (
          <mesh key={i} position={[lx, 1.3, 0.2]}>
            <boxGeometry args={[0.82, 1.9, 0.04]} />
            <meshStandardMaterial color="#475569" metalness={0.7} roughness={0.3} />
          </mesh>
        ))}
      </group>

      {/* Iconic Red Pillar Post Box right outside the entrance */}
      <group position={[8.6, 0.12, 2.2]}>
        <RigidBody type="fixed">
          <mesh position={[0, 0.82, 0]} castShadow>
            <cylinderGeometry args={[0.3, 0.34, 1.64, 16]} />
            <meshStandardMaterial color="#dc2626" roughness={0.35} metalness={0.25} />
          </mesh>
        </RigidBody>
        <mesh position={[0, 1.72, 0]} castShadow>
          <sphereGeometry args={[0.32, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
          <meshStandardMaterial color="#b91c1c" roughness={0.35} metalness={0.25} />
        </mesh>
        {/* Mail slot */}
        <mesh position={[0.29, 1.24, 0]}>
          <boxGeometry args={[0.06, 0.09, 0.28]} />
          <meshStandardMaterial color="#0f172a" />
        </mesh>
      </group>
    </group>
  );
}
