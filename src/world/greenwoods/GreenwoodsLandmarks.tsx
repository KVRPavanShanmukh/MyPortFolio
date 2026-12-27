import { useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { Text } from "@react-three/drei";
import { RigidBody } from "@react-three/rapier";
import { AREA_CENTERS, getTerrainHeight } from "../../data/worldLayout";
import { useGameStore } from "../../state/useGameStore";
import { getWoodTexture, getConcreteTexture, getSandstoneTexture, getLeafCardTexture } from "../proceduralTextures";
import { GATE_HALF_WIDTH, GREENWOODS_WALL_SEGMENTS, GW_POS } from "./greenwoodsLayout";

function localGroundY(lx: number, lz: number): number {
  return getTerrainHeight(AREA_CENTERS.greenwoods[0] + lx, AREA_CENTERS.greenwoods[1] + lz);
}

/** 1. Hand-built Radio Station (separate planks, beams, gable roof, desk, 2 glowing monitors, chair, shelves, crates, mossy lattice tower, dish & vines) */
export function RadioStation({ position }: { position: [number, number] }) {
  const [lx, lz] = position;
  const ly = localGroundY(lx, lz);
  const woodTex = useMemo(() => getWoodTexture("#7c5637", "#3e2716"), []);
  const rustTex = useMemo(() => getConcreteTexture(2, 2), []);

  return (
    <group position={[lx, ly, lz]} rotation={[0, 0.35, 0]}>
      {/* Deep stone foundation extending 1.2 m below ground so shed never floats on slopes */}
      <mesh position={[0, -0.55, 0]} receiveShadow castShadow>
        <boxGeometry args={[6.8, 1.3, 5.2]} />
        <meshStandardMaterial color="#57534e" roughness={0.96} />
      </mesh>
      {/* Timber plank floor raised slightly on beams */}
      <mesh position={[0, 0.14, 0]} receiveShadow castShadow>
        <boxGeometry args={[6.4, 0.28, 4.8]} />
        <meshStandardMaterial map={woodTex} roughness={0.92} />
      </mesh>
      {/* Back wall built from separate vertical planks */}
      {Array.from({ length: 12 }).map((_, i) => (
        <mesh key={`bp-${i}`} position={[-2.75 + i * 0.5, 1.55, -2.15]} castShadow receiveShadow>
          <boxGeometry args={[0.46, 2.7, 0.12]} />
          <meshStandardMaterial map={woodTex} color={i % 2 === 0 ? "#b8906e" : "#9c7454"} roughness={0.94} />
        </mesh>
      ))}
      {/* Side walls built from planks */}
      {Array.from({ length: 8 }).map((_, i) => (
        <group key={`sp-${i}`}>
          <mesh position={[-3.05, 1.55, -1.75 + i * 0.5]} castShadow>
            <boxGeometry args={[0.12, 2.7, 0.46]} />
            <meshStandardMaterial map={woodTex} roughness={0.92} />
          </mesh>
          <mesh position={[3.05, 1.55, -1.75 + i * 0.5]} castShadow>
            <boxGeometry args={[0.12, 2.7, 0.46]} />
            <meshStandardMaterial map={woodTex} roughness={0.92} />
          </mesh>
        </group>
      ))}
      {/* Corner structural timber posts */}
      {[[-3.05, -2.15], [3.05, -2.15], [-3.05, 2.15], [3.05, 2.15]].map(([px, pz], i) => (
        <mesh key={`post-${i}`} position={[px, 1.65, pz]} castShadow>
          <boxGeometry args={[0.24, 3.1, 0.24]} />
          <meshStandardMaterial color="#4a311d" roughness={0.94} />
        </mesh>
      ))}
      {/* Gable pitched roof panels + moss trim */}
      <mesh position={[0, 3.45, -1.1]} rotation={[0.42, 0, 0]} castShadow>
        <boxGeometry args={[6.9, 0.18, 2.9]} />
        <meshStandardMaterial map={rustTex} color="#5e5a50" roughness={0.88} />
      </mesh>
      <mesh position={[0, 3.45, 1.1]} rotation={[-0.42, 0, 0]} castShadow>
        <boxGeometry args={[6.9, 0.18, 2.9]} />
        <meshStandardMaterial map={rustTex} color="#4f613f" roughness={0.92} />
      </mesh>
      {/* Interior desk, chair & two glowing CRT monitors */}
      <mesh position={[0.2, 0.92, -1.25]} castShadow>
        <boxGeometry args={[2.8, 0.12, 1.1]} />
        <meshStandardMaterial map={woodTex} roughness={0.88} />
      </mesh>
      <mesh position={[-0.45, 1.28, -1.35]} castShadow>
        <boxGeometry args={[0.68, 0.52, 0.42]} />
        <meshStandardMaterial color="#27272a" roughness={0.5} />
      </mesh>
      <mesh position={[-0.45, 1.28, -1.13]}>
        <planeGeometry args={[0.56, 0.38]} />
        <meshBasicMaterial color="#4ade80" />
      </mesh>
      <mesh position={[0.65, 1.28, -1.35]} castShadow>
        <boxGeometry args={[0.68, 0.52, 0.42]} />
        <meshStandardMaterial color="#27272a" roughness={0.5} />
      </mesh>
      <mesh position={[0.65, 1.28, -1.13]}>
        <planeGeometry args={[0.56, 0.38]} />
        <meshBasicMaterial color="#38bdf8" />
      </mesh>
      {/* Wooden chair */}
      <mesh position={[0.1, 0.52, -0.15]}>
        <boxGeometry args={[0.56, 0.08, 0.56]} />
        <meshStandardMaterial color="#5c4028" roughness={0.9} />
      </mesh>
      {/* Green supply crates & shelves */}
      <mesh position={[-2.1, 0.55, -1.3]} castShadow>
        <boxGeometry args={[0.9, 0.72, 0.85]} />
        <meshStandardMaterial color="#3f6212" roughness={0.85} />
      </mesh>
      <mesh position={[2.25, 0.55, -1.3]} castShadow>
        <boxGeometry args={[0.85, 0.75, 0.8]} />
        <meshStandardMaterial color="#365314" roughness={0.85} />
      </mesh>
      <mesh position={[-2.8, 1.6, 0.4]}>
        <boxGeometry args={[0.25, 0.55, 0.42]} />
        <meshStandardMaterial color="#52525b" metalness={0.5} roughness={0.55} />
      </mesh>
      {/* Mossy Lattice Radio Tower + Parabolic Dish */}
      <group position={[4.2, 0, -0.8]}>
        {[0, 1, 2, 3, 4].map((seg) => (
          <group key={seg} position={[0, seg * 2.2, 0]}>
            {[[-0.65, -0.65], [0.65, -0.65], [-0.65, 0.65], [0.65, 0.65]].map(([tx, tz], ti) => (
              <mesh key={ti} position={[tx * (1 - seg * 0.1), 1.1, tz * (1 - seg * 0.1)]} castShadow>
                <boxGeometry args={[0.12, 2.25, 0.12]} />
                <meshStandardMaterial color={seg % 2 === 0 ? "#4d5940" : "#6b4f35"} roughness={0.85} metalness={0.45} />
              </mesh>
            ))}
            <mesh position={[0, 2.2, 0]} rotation={[0, 0, 0.65]}>
              <boxGeometry args={[1.6 * (1 - seg * 0.08), 0.08, 0.08]} />
              <meshStandardMaterial color="#52525b" metalness={0.5} />
            </mesh>
          </group>
        ))}
        {/* Dish */}
        <mesh position={[0.45, 9.6, 0.65]} rotation={[0.5, 0.4, 0]}>
          <sphereGeometry args={[1.15, 14, 10, 0, Math.PI * 2, 0, 1.1]} />
          <meshStandardMaterial color="#d4d4d8" side={THREE.DoubleSide} roughness={0.55} metalness={0.35} />
        </mesh>
      </group>
      {/* Trailing vines on shed */}
      <mesh position={[-3.12, 2.1, 0.8]}>
        <boxGeometry args={[0.08, 1.8, 0.65]} />
        <meshStandardMaterial color="#3f6212" roughness={0.95} />
      </mesh>
      <pointLight position={[0.1, 2.4, -0.6]} intensity={2.2} distance={8} color="#86efac" />
    </group>
  );
}

/** 2. Hand-built Greenwoods Outpost (lattice tower, dish, sagging cables, moss-roofed shed, consoles, crates, hooded statues, NO floating rock base!) */
export function GreenwoodsOutpost({ position }: { position: [number, number] }) {
  const [lx, lz] = position;
  const ly = localGroundY(lx, lz);
  const woodTex = useMemo(() => getWoodTexture("#6b513b", "#3a291a"), []);
  const stoneTex = useMemo(() => getSandstoneTexture(2, 2), []);

  return (
    <group position={[lx, ly, lz]} rotation={[0, -0.35, 0]}>
      {/* Deep stone foundation extending 1.2 m below ground */}
      <mesh position={[0, -0.6, 0]} receiveShadow castShadow>
        <boxGeometry args={[6.2, 1.25, 4.8]} />
        <meshStandardMaterial color="#57534e" roughness={0.96} />
      </mesh>
      {/* Moss-roofed Shed resting directly on ground */}
      <RigidBody type="fixed">
        <mesh position={[0, 1.45, 0]} castShadow receiveShadow userData={{ camCollider: true }}>
          <boxGeometry args={[5.8, 2.9, 4.4]} />
          <meshStandardMaterial map={woodTex} roughness={0.92} />
        </mesh>
      </RigidBody>
      <mesh position={[0, 3.25, 0]} rotation={[0.12, 0, 0]} castShadow>
        <boxGeometry args={[6.4, 0.45, 5.1]} />
        <meshStandardMaterial color="#3f6212" roughness={0.95} />
      </mesh>
      {/* Exterior control console & crates */}
      <mesh position={[-1.4, 0.72, 2.85]} castShadow>
        <boxGeometry args={[1.9, 1.15, 0.85]} />
        <meshStandardMaterial color="#334155" metalness={0.5} roughness={0.48} />
      </mesh>
      <mesh position={[-1.4, 1.05, 3.29]}>
        <planeGeometry args={[1.4, 0.42]} />
        <meshBasicMaterial color="#38bdf8" />
      </mesh>
      <mesh position={[1.8, 0.48, 2.7]} castShadow>
        <boxGeometry args={[0.95, 0.9, 0.95]} />
        <meshStandardMaterial color="#4d7c0f" roughness={0.86} />
      </mesh>
      {/* Two hooded stone guardian statues flanking entrance */}
      {[-3.4, 3.4].map((sx, i) => (
        <group key={i} position={[sx, 0, 2.4]}>
          <mesh position={[0, 0.9, 0]} castShadow>
            <cylinderGeometry args={[0.38, 0.54, 1.8, 8]} />
            <meshStandardMaterial map={stoneTex} color="#78716c" roughness={0.92} />
          </mesh>
          <mesh position={[0, 2.0, 0]} castShadow>
            <coneGeometry args={[0.42, 0.72, 8]} />
            <meshStandardMaterial map={stoneTex} color="#57534e" roughness={0.94} />
          </mesh>
        </group>
      ))}
      {/* Outpost Lattice Tower + Dish */}
      <group position={[4.1, 0, -1.2]}>
        {[0, 1, 2, 3, 4, 5].map((seg) => (
          <group key={seg} position={[0, seg * 2.1, 0]}>
            {[[-0.6, -0.6], [0.6, -0.6], [-0.6, 0.6], [0.6, 0.6]].map(([tx, tz], ti) => (
              <mesh key={ti} position={[tx * (1 - seg * 0.09), 1.05, tz * (1 - seg * 0.09)]} castShadow>
                <boxGeometry args={[0.11, 2.15, 0.11]} />
                <meshStandardMaterial color="#57534e" metalness={0.55} roughness={0.7} />
              </mesh>
            ))}
          </group>
        ))}
        <mesh position={[-0.3, 11.4, 0.6]} rotation={[0.45, -0.35, 0]}>
          <sphereGeometry args={[1.05, 14, 10, 0, Math.PI * 2, 0, 1.1]} />
          <meshStandardMaterial color="#e4e4e7" side={THREE.DoubleSide} roughness={0.5} />
        </mesh>
      </group>
      {/* Sagging cable spanning tower to shed */}
      <mesh position={[2.2, 6.2, -0.6]} rotation={[0, 0, 0.92]}>
        <cylinderGeometry args={[0.035, 0.035, 6.4, 5]} />
        <meshStandardMaterial color="#18181b" />
      </mesh>
    </group>
  );
}

/** 3. Closed 4 m slope-following stone compound wall + posts at every joint + exact toll gate (captcha) */
export function GreenwoodsCheckpost() {
  const passed = useGameStore((s) => s.greenwoodsGatePassed);
  const openPanel = useGameStore((s) => s.openPanel);
  const armRef = useRef<THREE.Group>(null);
  const [gx, gz] = GW_POS.checkpost;
  const gy = localGroundY(gx, gz);
  const stoneTex = useMemo(() => getSandstoneTexture(2, 2), []);

  useFrame((_, rawDt) => {
    if (!armRef.current) return;
    const targetZ = passed ? 1.38 : 0.0;
    armRef.current.rotation.z = THREE.MathUtils.lerp(armRef.current.rotation.z, targetZ, Math.min(1, rawDt * 4));
  });

  // Precompute every slope-following wall section so base is sunk >= 1 m below lower end and top >= 4 m above higher end
  const wallBuilt = useMemo(() => {
    return GREENWOODS_WALL_SEGMENTS.map((s) => {
      const ya = localGroundY(s.ax, s.az);
      const yb = localGroundY(s.bx, s.bz);
      const minY = Math.min(ya, yb) - 1.2;
      const maxY = Math.max(ya, yb) + 4.1;
      const h = maxY - minY;
      const cx = (s.ax + s.bx) / 2;
      const cz = (s.az + s.bz) / 2;
      const len = Math.hypot(s.bx - s.ax, s.bz - s.az) + 0.14; // slight overlap eliminates hairline gaps
      const ry = Math.atan2(s.bx - s.ax, s.bz - s.az) - Math.PI / 2;
      return { id: s.id, cx, cz, cy: minY + h / 2, len, h, ry, ax: s.ax, az: s.az, ya };
    });
  }, []);

  return (
    <group>
      {/* Closed loop of short 4 m slope-following stone wall sections with continuous collision */}
      {wallBuilt.map((w) => (
        <group key={w.id}>
          <RigidBody type="fixed">
            <mesh position={[w.cx, w.cy, w.cz]} rotation={[0, w.ry, 0]} castShadow receiveShadow userData={{ camCollider: true }}>
              <boxGeometry args={[w.len, w.h, 0.72]} />
              <meshStandardMaterial map={stoneTex} color="#78716c" roughness={0.94} />
            </mesh>
          </RigidBody>
          {/* Joint post covering every seam (sunk 1.2 m below ground, rising above wall) */}
          <mesh position={[w.ax, w.ya + 1.55, w.az]} castShadow receiveShadow>
            <boxGeometry args={[0.92, 5.7, 0.92]} />
            <meshStandardMaterial map={stoneTex} color="#57534e" roughness={0.92} />
          </mesh>
        </group>
      ))}

      {/* Checkpost gate piers joining the wall EXACTLY at x = -5.0 and x = +5.0 */}
      {[-GATE_HALF_WIDTH, GATE_HALF_WIDTH].map((px, i) => {
        const py = localGroundY(px, gz);
        return (
          <RigidBody key={i} type="fixed">
            <mesh position={[px, py + 2.0, gz]} castShadow receiveShadow userData={{ camCollider: true }}>
              <boxGeometry args={[1.15, 6.4, 1.25]} />
              <meshStandardMaterial map={stoneTex} color="#44403c" roughness={0.9} />
            </mesh>
          </RigidBody>
        );
      })}
      {/* Overhead toll gate beam */}
      <mesh position={[0, gy + 4.85, gz]} castShadow>
        <boxGeometry args={[GATE_HALF_WIDTH * 2 + 1.3, 0.9, 1.35]} />
        <meshStandardMaterial color="#1e293b" roughness={0.65} />
      </mesh>
      <Text position={[0, gy + 4.85, gz + 0.72]} fontSize={0.55} color="#fef08a" anchorX="center" anchorY="middle">
        {passed ? "Greenwoods Gate Open" : "Greenwoods Checkpost"}
      </Text>

      {/* Checkpost Guard Cabin (sunk 1.2 m stone foundation) */}
      <group
        position={[-7.6, gy, gz + 2.2]}
        onClick={(e) => {
          if (e.delta <= 6 && !passed) {
            e.stopPropagation();
            openPanel({ type: "captcha" });
          }
        }}
      >
        <mesh position={[0, -0.5, 0]} receiveShadow>
          <boxGeometry args={[4.0, 1.2, 4.0]} />
          <meshStandardMaterial color="#57534e" roughness={0.96} />
        </mesh>
        <RigidBody type="fixed">
          <mesh position={[0, 1.5, 0]} castShadow userData={{ camCollider: true }}>
            <boxGeometry args={[3.6, 3.0, 3.6]} />
            <meshStandardMaterial color="#d6d3d1" roughness={0.8} />
          </mesh>
        </RigidBody>
        <mesh position={[0, 3.15, 0]} castShadow>
          <boxGeometry args={[4.1, 0.35, 4.1]} />
          <meshStandardMaterial color="#15803d" roughness={0.7} />
        </mesh>
        <mesh position={[1.82, 1.8, 0]}>
          <boxGeometry args={[0.08, 1.2, 2.2]} />
          <meshStandardMaterial color="#bae6fd" metalness={0.5} roughness={0.15} />
        </mesh>
        <Text position={[0, 3.8, 0]} fontSize={0.38} color="#fef08a" outlineWidth={0.04} outlineColor="#0f172a" anchorX="center">
          {passed ? "Open" : "Click / E for Captcha"}
        </Text>
      </group>

      {/* Full-height invisible gate collider while closed (cannot ride over, under, or around!) */}
      {!passed && (
        <RigidBody type="fixed">
          <mesh position={[0, gy + 2.2, gz]} visible={false}>
            <boxGeometry args={[GATE_HALF_WIDTH * 2 + 0.4, 6.2, 0.9]} />
          </mesh>
        </RigidBody>
      )}

      {/* Animated visible Toll Barrier Arm */}
      <group position={[-GATE_HALF_WIDTH + 0.4, gy + 1.05, gz]}>
        <mesh position={[0, -0.45, 0]}>
          <boxGeometry args={[0.45, 1.1, 0.45]} />
          <meshStandardMaterial color="#eab308" />
        </mesh>
        <group ref={armRef}>
          <mesh position={[GATE_HALF_WIDTH - 0.4, 0, 0]} castShadow>
            <boxGeometry args={[GATE_HALF_WIDTH * 2 - 0.8, 0.22, 0.22]} />
            <meshStandardMaterial color="#dc2626" />
          </mesh>
        </group>
      </group>
    </group>
  );
}

/** 4. Greenwood Bank (03 My Khata) perched on top of the tall central hill */
export function GreenwoodBank() {
  const [lx, lz] = GW_POS.projBank;
  const ly = localGroundY(lx, lz);
  return (
    <group position={[lx, ly, lz]}>
      <mesh position={[0, 0.5, 0]} receiveShadow castShadow>
        <boxGeometry args={[16, 1.0, 13]} />
        <meshStandardMaterial color="#cbd5e1" roughness={0.8} />
      </mesh>
      <RigidBody type="fixed">
        <mesh position={[0, 4.4, -0.8]} castShadow receiveShadow userData={{ camCollider: true }}>
          <boxGeometry args={[14, 7.0, 10]} />
          <meshStandardMaterial color="#f1f5f9" roughness={0.72} />
        </mesh>
      </RigidBody>
      {/* Classical front portico columns */}
      {[-5.2, -2.6, 2.6, 5.2].map((cx, i) => (
        <mesh key={i} position={[cx, 4.2, 5.0]} castShadow>
          <cylinderGeometry args={[0.42, 0.5, 6.6, 12]} />
          <meshStandardMaterial color="#e2e8f0" roughness={0.62} />
        </mesh>
      ))}
      <mesh position={[0, 7.9, 5.0]} castShadow>
        <boxGeometry args={[13.6, 0.85, 2.6]} />
        <meshStandardMaterial color="#1e3a5f" roughness={0.6} />
      </mesh>
      <Text position={[0, 7.9, 6.38]} fontSize={0.75} color="#fde047" anchorX="center" anchorY="middle">
        Greenwood Bank
      </Text>
    </group>
  );
}

/** 5. SelectShans Security Station on the side of the central hill (NOT its foot!) */
export function SecurityStation() {
  const [lx, lz] = GW_POS.projSecurity;
  const ly = localGroundY(lx, lz);
  return (
    <group position={[lx, ly, lz]} rotation={[0, 0.45, 0]}>
      <mesh position={[0, 0.6, 0]} receiveShadow castShadow>
        <boxGeometry args={[8.5, 1.2, 7.2]} />
        <meshStandardMaterial color="#475569" roughness={0.82} />
      </mesh>
      <RigidBody type="fixed">
        <mesh position={[0, 2.9, 0]} castShadow receiveShadow userData={{ camCollider: true }}>
          <boxGeometry args={[7.4, 3.6, 5.8]} />
          <meshStandardMaterial color="#1e293b" metalness={0.45} roughness={0.55} />
        </mesh>
      </RigidBody>
      <mesh position={[0, 3.1, 2.94]}>
        <boxGeometry args={[5.2, 1.4, 0.1]} />
        <meshStandardMaterial color="#22c55e" emissive="#16a34a" emissiveIntensity={0.65} />
      </mesh>
      <mesh position={[2.8, 6.2, -1.8]}>
        <cylinderGeometry args={[0.1, 0.22, 4.6, 6]} />
        <meshStandardMaterial color="#94a3b8" metalness={0.7} />
      </mesh>
      <Text position={[0, 4.95, 2.98]} fontSize={0.46} color="#bbf7d0" anchorX="center" anchorY="middle">
        Security Station
      </Text>
    </group>
  );
}

/** 6. Placeholder removed — LexiTree signboard now stands next to the nearby windmill on open ground! */

/** 7. 2x enlarged farm — soil & furrows painted into terrain, ONLY ground-hugging leafy crop plants & young saplings! */
export function FarmlandPlot() {
  const [lx, lz] = GW_POS.projFarmland;
  const leafTex = useMemo(
    () => getLeafCardTexture(["#2e7d32", "#43a047", "#66bb6a", "#1b5e20", "#81c784"], 811),
    [],
  );

  const plants = useMemo(() => {
    const list: { x: number; z: number; s: number }[] = [];
    for (let r = -5; r <= 5; r++) {
      const pz = r * 2.15;
      for (let c = -12; c <= 12; c += 2.2) {
        list.push({ x: c, z: pz, s: 0.72 + ((Math.abs(r + c) * 17) % 5) * 0.08 });
      }
    }
    return list;
  }, []);

  return (
    <group position={[lx, 0, lz]}>
      {/* Rows of individual leafy crop plants rooted directly on ground height (NO floating planks or blue strips!) */}
      {plants.map((p, i) => {
        const py = localGroundY(lx + p.x, lz + p.z) + p.s * 0.36;
        return (
          <group key={`pl-${i}`} position={[p.x, py, p.z]}>
            <mesh>
              <planeGeometry args={[p.s, p.s * 0.85]} />
              <meshStandardMaterial map={leafTex} alphaTest={0.35} side={THREE.DoubleSide} roughness={0.86} />
            </mesh>
            <mesh rotation={[0, Math.PI / 2, 0]}>
              <planeGeometry args={[p.s, p.s * 0.85]} />
              <meshStandardMaterial map={leafTex} alphaTest={0.35} side={THREE.DoubleSide} roughness={0.86} />
            </mesh>
          </group>
        );
      })}
      {/* Young saplings near tree-planting farmers */}
      {[[8.6, -2.2], [9.6, 5.2], [-10.0, 5.6]].map(([sx, sz], i) => (
        <group key={`sap-${i}`} position={[sx, localGroundY(lx + sx, lz + sz), sz]}>
          <mesh position={[0, 0.5, 0]} castShadow>
            <cylinderGeometry args={[0.04, 0.07, 1.15, 6]} />
            <meshStandardMaterial color="#5c4028" roughness={0.9} />
          </mesh>
          <mesh position={[0, 1.2, 0]}>
            <planeGeometry args={[1.1, 1.0]} />
            <meshStandardMaterial map={leafTex} alphaTest={0.35} side={THREE.DoubleSide} />
          </mesh>
          <mesh position={[0, 1.2, 0]} rotation={[0, Math.PI / 2, 0]}>
            <planeGeometry args={[1.1, 1.0]} />
            <meshStandardMaterial map={leafTex} alphaTest={0.35} side={THREE.DoubleSide} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/** 8. Natural jagged rock crags embedded into the steep Split Hill heightmap cliff walls (NO box walls!) */
export function SplitHillRocks() {
  const [lx, lz] = GW_POS.splitHill;
  const stoneTex = useMemo(() => getSandstoneTexture(3, 3), []);

  const crags = useMemo(() => {
    const list: { x: number; y: number; z: number; sx: number; sy: number; sz: number; ry: number }[] = [];
    for (let i = -4; i <= 4; i++) {
      const zOff = i * 4.8;
      // Left cliff wall face (~x = -5.2)
      const wl = localGroundY(lx - 5.4, lz + zOff);
      list.push({ x: lx - 5.4, y: wl * 0.55, z: lz + zOff, sx: 2.2 + (i % 2) * 0.7, sy: 4.5 + Math.abs(i % 3) * 1.4, sz: 3.1, ry: i * 0.6 });
      // Right cliff wall face (~x = +5.4)
      const wr = localGroundY(lx + 5.4, lz + zOff);
      list.push({ x: lx + 5.4, y: wr * 0.55, z: lz + zOff, sx: 2.3 + ((i + 1) % 2) * 0.6, sy: 4.6 + Math.abs((i + 1) % 3) * 1.3, sz: 3.0, ry: -i * 0.7 });
    }
    return list;
  }, [lx, lz]);

  return (
    <group>
      {crags.map((c, i) => (
        <mesh
          key={i}
          position={[c.x, c.y, c.z]}
          rotation={[0.15, c.ry, 0.1]}
          scale={[c.sx, c.sy, c.sz]}
          castShadow
          receiveShadow
        >
          <dodecahedronGeometry args={[1.0, 0]} />
          <meshStandardMaterial map={stoneTex} color={i % 2 === 0 ? "#6b655e" : "#57534e"} roughness={0.96} />
        </mesh>
      ))}
    </group>
  );
}

/** 9. Real Chemical Laboratory (brick/metal walls, windows, chimneys w/ smoke, elevated tanks on legs, pipes, valves, ladder) + Carved Radioactive River */
export function ChemicalLab() {
  const [lx, lz] = GW_POS.chemLab;
  const ly = localGroundY(lx, lz);
  const waterMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const smokeRef = useRef<THREE.Group>(null);
  const stoneTex = useMemo(() => getSandstoneTexture(2, 2), []);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (waterMatRef.current) {
      waterMatRef.current.emissiveIntensity = 0.75 + Math.sin(t * 2.4) * 0.2;
    }
    if (smokeRef.current) {
      smokeRef.current.children.forEach((p, i) => {
        const yOff = ((t * 0.8 + i * 0.55) % 2.8);
        p.position.y = 8.4 + yOff;
        p.scale.setScalar(0.45 + yOff * 0.35);
      });
    }
  });

  return (
    <group>
      {/* === REAL CHEMICAL LABORATORY === */}
      <group position={[lx, ly, lz]}>
        <mesh position={[0, -0.55, 0]} receiveShadow>
          <boxGeometry args={[13.2, 1.3, 9.6]} />
          <meshStandardMaterial color="#57534e" roughness={0.96} />
        </mesh>
        <RigidBody type="fixed">
          <mesh position={[0, 1.6, 0]} castShadow receiveShadow userData={{ camCollider: true }}>
            <boxGeometry args={[12.4, 3.2, 8.8]} />
            <meshStandardMaterial color="#8d5542" roughness={0.9} />
          </mesh>
          <mesh position={[0, 4.1, 0]} castShadow receiveShadow userData={{ camCollider: true }}>
            <boxGeometry args={[12.6, 2.0, 9.0]} />
            <meshStandardMaterial color="#475569" roughness={0.6} metalness={0.45} />
          </mesh>
        </RigidBody>
        <mesh position={[0, 5.25, 0]} castShadow>
          <boxGeometry args={[13.2, 0.38, 9.6]} />
          <meshStandardMaterial color="#334155" roughness={0.72} />
        </mesh>
        <mesh position={[-1.8, 5.8, -0.8]} castShadow>
          <boxGeometry args={[6.4, 0.85, 5.2]} />
          <meshStandardMaterial color="#1e293b" roughness={0.68} />
        </mesh>
        {[-4.2, -1.6, 2.2, 4.4].map((wx, i) => (
          <mesh key={i} position={[wx, 2.3, 4.45]}>
            <boxGeometry args={[1.6, 1.35, 0.1]} />
            <meshStandardMaterial color="#a3e635" emissive="#65a30d" emissiveIntensity={0.55} />
          </mesh>
        ))}
        <mesh position={[0.2, 1.25, 4.46]}>
          <boxGeometry args={[1.55, 2.4, 0.12]} />
          <meshStandardMaterial color="#1e293b" metalness={0.6} roughness={0.4} />
        </mesh>
        <mesh position={[0.2, 4.3, 4.58]}>
          <boxGeometry args={[5.8, 1.05, 0.14]} />
          <meshStandardMaterial color="#0f172a" />
        </mesh>
        <Text position={[0.2, 4.3, 4.68]} fontSize={0.62} color="#bef264" anchorX="center" anchorY="middle">
          Chemical Lab
        </Text>
        {[-4.2, -2.4].map((cx, i) => (
          <mesh key={i} position={[cx, 6.8, -2.6]} castShadow>
            <cylinderGeometry args={[0.38, 0.52, 4.6, 10]} />
            <meshStandardMaterial color="#52525b" metalness={0.5} roughness={0.6} />
          </mesh>
        ))}
        <group ref={smokeRef} position={[-3.3, 0, -2.6]}>
          {[0, 1, 2, 3].map((i) => (
            <mesh key={i} position={[(i % 2) * 0.6 - 0.3, 8.8 + i * 0.6, 0]}>
              <dodecahedronGeometry args={[0.55, 1]} />
              <meshBasicMaterial color="#e2e8f0" transparent opacity={0.35} depthWrite={false} />
            </mesh>
          ))}
        </group>
        {[8.2, 10.6].map((tx, ti) => (
          <group key={ti} position={[tx, 0, -0.8]}>
            {[[-0.6, -0.6], [0.6, -0.6], [-0.6, 0.6], [0.6, 0.6]].map(([ox, oz], li) => (
              <mesh key={li} position={[ox, 0.9, oz]}>
                <boxGeometry args={[0.16, 1.8, 0.16]} />
                <meshStandardMaterial color="#334155" metalness={0.6} />
              </mesh>
            ))}
            <mesh position={[0, 3.2, 0]} castShadow>
              <cylinderGeometry args={[0.92, 0.92, 3.1, 14]} />
              <meshStandardMaterial color={ti === 0 ? "#cbd5e1" : "#94a3b8"} metalness={0.65} roughness={0.32} />
            </mesh>
            <mesh position={[0, 2.1, 0.96]}>
              <torusGeometry args={[0.24, 0.05, 6, 12]} />
              <meshStandardMaterial color="#dc2626" />
            </mesh>
          </group>
        ))}
        {/* Effluent discharge pipe pouring from lab tanks straight into the Radiation Pond */}
        <mesh position={[12.5, 1.4, -3.2]} rotation={[0.35, 0.45, -0.42]}>
          <cylinderGeometry args={[0.28, 0.28, 12.0, 10]} />
          <meshStandardMaterial color="#3f6212" emissive="#84cc16" emissiveIntensity={0.65} metalness={0.4} />
        </mesh>
        <group position={[6.35, 0, 2.6]}>
          <mesh position={[0, 2.2, -0.25]}><cylinderGeometry args={[0.04, 0.04, 4.4, 6]} /><meshStandardMaterial color="#18181b" /></mesh>
          <mesh position={[0, 2.2, 0.25]}><cylinderGeometry args={[0.04, 0.04, 4.4, 6]} /><meshStandardMaterial color="#18181b" /></mesh>
          {[0.6, 1.2, 1.8, 2.4, 3.0, 3.6].map((ry, ri) => (
            <mesh key={ri} position={[0, ry, 0]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.025, 0.025, 0.5, 6]} /><meshStandardMaterial color="#eab308" /></mesh>
          ))}
        </group>
      </group>

      {/* === SMALL CARVED RADIATION POND LAKE (level rippling glowing water, bank rocks & reeds) === */}
      <group position={[GW_POS.radZone[0], localGroundY(GW_POS.radZone[0], GW_POS.radZone[1]) + 0.55, GW_POS.radZone[1]]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[GW_POS.radRadius, 32]} />
          <meshStandardMaterial
            ref={waterMatRef}
            color="#65a30d"
            emissive="#84cc16"
            emissiveIntensity={0.85}
            roughness={0.14}
            metalness={0.28}
            transparent
            opacity={0.9}
          />
        </mesh>
        {/* Grounded bank rocks, reeds, leaking barrels & clear Radiation Zone signs */}
        {[0, 0.9, 1.8, 2.7, 3.6, 4.5, 5.4].map((ang, i) => {
          const rx = Math.cos(ang) * (GW_POS.radRadius + 0.35);
          const rz = Math.sin(ang) * (GW_POS.radRadius + 0.35);
          const gy = localGroundY(GW_POS.radZone[0] + rx, GW_POS.radZone[1] + rz) - (localGroundY(GW_POS.radZone[0], GW_POS.radZone[1]) + 0.55);
          return (
            <group key={`bk-${i}`} position={[rx, gy, rz]}>
              <mesh position={[0, 0.12, 0]} castShadow scale={[1.1, 0.65, 1.0]}>
                <dodecahedronGeometry args={[0.85, 0]} />
                <meshStandardMaterial map={stoneTex} color="#57534e" roughness={0.96} />
              </mesh>
              {/* Bank reed tuft */}
              <mesh position={[0.45, 0.55, 0.2]}>
                <cylinderGeometry args={[0.04, 0.08, 1.25, 5]} />
                <meshStandardMaterial color="#4d7c0f" roughness={0.9} />
              </mesh>
              {i === 1 && (
                <mesh position={[-0.7, 0.28, 0.4]} rotation={[1.25, 0.4, 0.2]} castShadow>
                  <cylinderGeometry args={[0.32, 0.32, 0.95, 10]} />
                  <meshStandardMaterial color="#eab308" roughness={0.5} />
                </mesh>
              )}
              {(i === 0 || i === 3) && (
                <group position={[0.8, 0.0, 0.6]}>
                  <mesh position={[0, 0.8, 0]}><cylinderGeometry args={[0.06, 0.06, 1.7, 6]} /><meshStandardMaterial color="#eab308" /></mesh>
                  <mesh position={[0, 1.55, 0]}><boxGeometry args={[1.65, 0.55, 0.08]} /><meshBasicMaterial color="#18181b" /></mesh>
                  <Text position={[0, 1.55, 0.05]} fontSize={0.18} color="#facc15" anchorX="center" anchorY="middle">
                    Radiation Zone
                  </Text>
                </group>
              )}
            </group>
          );
        })}
      </group>
      <pointLight position={[GW_POS.radZone[0], localGroundY(GW_POS.radZone[0], GW_POS.radZone[1]) + 2.2, GW_POS.radZone[1]]} color="#84cc16" intensity={3.8} distance={16} />
    </group>
  );
}

/** 10. Solid, continuous 3D sloped bridge from valley floor up to Greenwood Bank entrance (replaces ghat road completely!) */
export function BankBridge() {
  const start = [0, -14] as const;
  const end = [GW_POS.projBank[0], GW_POS.projBank[1] + 10.5] as const; // Meets Bank front edge cleanly!
  const y0 = localGroundY(start[0], start[1]) + 0.1;
  const y1 = localGroundY(end[0], end[1]) + 0.5;

  const dx = end[0] - start[0];
  const dz = end[1] - start[1];
  const horizLen = Math.hypot(dx, dz);
  const dy = y1 - y0;
  const totalLen = Math.hypot(horizLen, dy) + 1.8; // Slight overlap at both ends = ZERO gaps!
  const yaw = Math.atan2(dx, dz);
  const pitch = -Math.atan2(dy, horizLen); // Slope cleanly upward toward -Z

  const cx = (start[0] + end[0]) / 2;
  const cz = (start[1] + end[1]) / 2;
  const cy = (y0 + y1) / 2;
  const stoneTex = useMemo(() => getSandstoneTexture(3, 3), []);

  // 5 tall vertical stone piers rooted 2 m BELOW ground under the bridge deck
  const piers = [0.16, 0.34, 0.52, 0.7, 0.88].map((t) => {
    const px = start[0] + dx * t;
    const pz = start[1] + dz * t;
    const deckY = y0 + dy * t;
    const groundY = localGroundY(px, pz) - 2.0;
    const h = Math.max(1.0, deckY - groundY);
    return { x: px, z: pz, y: groundY + h / 2, h };
  });

  // Lamp posts fixed directly onto both bridge railings
  const lamps = [-totalLen * 0.36, -totalLen * 0.12, totalLen * 0.12, totalLen * 0.36];

  return (
    <group>
      {/* Stone piers firmly anchored below ground */}
      {piers.map((p, i) => (
        <mesh key={i} position={[p.x, p.y, p.z]} castShadow receiveShadow>
          <boxGeometry args={[2.2, p.h, 2.2]} />
          <meshStandardMaterial map={stoneTex} color="#57534e" roughness={0.94} />
        </mesh>
      ))}

      {/* Continuous thick sloped 3D deck + solid guard railings + attached lamps */}
      <group position={[cx, cy, cz]} rotation={[0, yaw, 0]}>
        <group rotation={[pitch, 0, 0]}>
          <RigidBody type="fixed">
            {/* Solid thick deck */}
            <mesh position={[0, -0.35, 0]} castShadow receiveShadow userData={{ camCollider: true }}>
              <boxGeometry args={[6.4, 0.7, totalLen]} />
              <meshStandardMaterial map={stoneTex} color="#78716c" roughness={0.9} />
            </mesh>
            {/* Solid side railings (hoverboard cannot fall off!) */}
            <mesh position={[-3.05, 0.65, 0]} castShadow>
              <boxGeometry args={[0.36, 1.35, totalLen]} />
              <meshStandardMaterial map={stoneTex} color="#57534e" roughness={0.88} />
            </mesh>
            <mesh position={[3.05, 0.65, 0]} castShadow>
              <boxGeometry args={[0.36, 1.35, totalLen]} />
              <meshStandardMaterial map={stoneTex} color="#57534e" roughness={0.88} />
            </mesh>
          </RigidBody>

          {/* Lamps mounted directly onto both railings */}
          {lamps.map((lz, li) => (
            <group key={li}>
              {[-3.05, 3.05].map((lx, si) => (
                <group key={si} position={[lx, 1.35, lz]}>
                  <mesh position={[0, 1.15, 0]}>
                    <cylinderGeometry args={[0.05, 0.08, 2.3, 6]} />
                    <meshStandardMaterial color="#1e293b" metalness={0.7} />
                  </mesh>
                  <mesh position={[0, 2.35, 0]}>
                    <sphereGeometry args={[0.18, 8, 8]} />
                    <meshStandardMaterial color="#fef08a" emissive="#fbbf24" emissiveIntensity={1.8} />
                  </mesh>
                </group>
              ))}
            </group>
          ))}
        </group>
      </group>
    </group>
  );
}

/** 10. Distant turning Windmills on ridges */
export function GreenwoodsWindmills() {
  const spots: [number, number][] = [
    [-46, -28],
    [48, -32],
    [14, -108],
  ];
  return (
    <group>
      {spots.map(([wx, wz], i) => (
        <RidgeWindmill key={i} x={wx} z={wz} y={localGroundY(wx, wz)} />
      ))}
    </group>
  );
}

function RidgeWindmill({ x, y, z }: { x: number; y: number; z: number }) {
  const bladesRef = useRef<THREE.Group>(null);
  useFrame((_, dt) => {
    if (bladesRef.current) bladesRef.current.rotation.z += Math.min(dt, 0.05) * 1.4;
  });
  return (
    <group position={[x, y, z]}>
      <mesh position={[0, 7.5, 0]} castShadow>
        <cylinderGeometry args={[0.35, 0.72, 15, 8]} />
        <meshStandardMaterial color="#f1f5f9" roughness={0.65} />
      </mesh>
      <group ref={bladesRef} position={[0, 14.8, 0.6]}>
        {[0, 2.094, 4.188].map((a, i) => (
          <group key={i} rotation={[0, 0, a]}>
            <mesh position={[0, 2.6, 0]}>
              <boxGeometry args={[0.28, 5.2, 0.08]} />
              <meshStandardMaterial color="#e2e8f0" />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  );
}
