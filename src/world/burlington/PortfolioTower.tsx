import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { Text } from "@react-three/drei";
import { RigidBody } from "@react-three/rapier";
import { AREA_CENTERS, areaLocalToWorld, getTerrainHeight } from "../../data/worldLayout";
import { useGameStore } from "../../state/useGameStore";
import { CITY_LANDMARKS, PORTFOLIO_TOWER } from "./cityLayout";

const TOP_Y = PORTFOLIO_TOWER.topFloorY; // 52.0m
const FLOOR_COUNT = PORTFOLIO_TOWER.totalFloors; // 22
const LIFT_SPEED = 11.5; // m/s => ~4.5s smooth ride counting 1..22

// Shared mutable state for PlayerRig & HUD lift controls
export const liftCabinState = {
  active: false,
  worldX: 0,
  worldY: 0,
  worldZ: 0,
  floor: 1,
  targetFloor: 1,
  doorsOpen: true,
  nearLift: false,
};

export function PortfolioTower() {
  const { x, z } = CITY_LANDMARKS.portfolioTower;
  const cabRef = useRef<THREE.Group | null>(null);
  const leftDoorRef = useRef<THREE.Mesh | null>(null);
  const rightDoorRef = useRef<THREE.Mesh | null>(null);
  const lobbyLeftDoorRef = useRef<THREE.Mesh | null>(null);
  const lobbyRightDoorRef = useRef<THREE.Mesh | null>(null);
  const topLeftDoorRef = useRef<THREE.Mesh | null>(null);
  const topRightDoorRef = useRef<THREE.Mesh | null>(null);

  const cabYRef = useRef(0.15);
  const targetFloorRef = useRef(1);
  const ridingRef = useRef(false);
  const doorOpenAmtRef = useRef(1); // 1 = open, 0 = closed
  const [displayFloor, setDisplayFloor] = useState(1);

  const setLiftState = useGameStore((s) => s.setLiftState);

  const triggerLift = (toFloor: 1 | 22) => {
    if (ridingRef.current) return;
    if (liftCabinState.floor === toFloor && Math.abs(cabYRef.current - (toFloor === 22 ? TOP_Y + 0.15 : 0.15)) < 0.5) {
      liftCabinState.doorsOpen = true;
      return;
    }
    targetFloorRef.current = toFloor;
    ridingRef.current = true;
    liftCabinState.doorsOpen = false;
    const [wx, wz] = areaLocalToWorld("burlington", x, z);
    liftCabinState.active = true;
    liftCabinState.worldX = wx;
    liftCabinState.worldZ = wz;
    liftCabinState.targetFloor = toFloor;
    liftCabinState.floor = displayFloor;
    setLiftState(true, displayFloor, toFloor);
  };

  useEffect(() => {
    const w = window as unknown as Record<string, unknown>;
    w.__portfolioLift = {
      goUp: () => triggerLift(22),
      goDown: () => triggerLift(1),
      getState: () => ({
        floor: liftCabinState.floor,
        riding: ridingRef.current,
        doorsOpen: liftCabinState.doorsOpen,
        y: Number(cabYRef.current.toFixed(2)),
      }),
    };
    return () => {
      liftCabinState.active = false;
      liftCabinState.nearLift = false;
      delete w.__portfolioLift;
    };
  });

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === "KeyE" && liftCabinState.nearLift && !ridingRef.current) {
        useGameStore.getState().setLiftState(false, liftCabinState.floor, liftCabinState.floor);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 0.05);

    const desiredOpen = ridingRef.current ? 0 : 1;
    doorOpenAmtRef.current = THREE.MathUtils.lerp(doorOpenAmtRef.current, desiredOpen, Math.min(1, dt * 6));
    const slideOffset = 0.72 + doorOpenAmtRef.current * 1.1; // 0.72 closed -> 1.82 wide open
    if (leftDoorRef.current) leftDoorRef.current.position.x = -slideOffset;
    if (rightDoorRef.current) rightDoorRef.current.position.x = slideOffset;

    const atLobby = !ridingRef.current && liftCabinState.floor === 1;
    const atTop = !ridingRef.current && liftCabinState.floor === 22;
    const lobbySlide = atLobby ? slideOffset : 0.72;
    const topSlide = atTop ? slideOffset : 0.72;
    if (lobbyLeftDoorRef.current) lobbyLeftDoorRef.current.position.x = -lobbySlide;
    if (lobbyRightDoorRef.current) lobbyRightDoorRef.current.position.x = lobbySlide;
    if (topLeftDoorRef.current) topLeftDoorRef.current.position.x = -topSlide;
    if (topRightDoorRef.current) topRightDoorRef.current.position.x = topSlide;

    const pPos = useGameStore.getState().playerPos;
    const [wx, wz] = areaLocalToWorld("burlington", x, z);
    const horizDist = Math.hypot(pPos[0] - wx, pPos[2] - wz);
    const baseGroundY = getTerrainHeight(AREA_CENTERS.burlington[0], AREA_CENTERS.burlington[1]);
    const localY = pPos[1] - baseGroundY;
    liftCabinState.nearLift = horizDist < 7.5 && (localY < 6.5 || localY > TOP_Y - 3.5);

    if (!ridingRef.current) return;

    const targetY = targetFloorRef.current === 22 ? TOP_Y + 0.15 : 0.15;
    const dy = targetY - cabYRef.current;
    const step = LIFT_SPEED * dt;

    if (Math.abs(dy) <= step) {
      cabYRef.current = targetY;
      ridingRef.current = false;
      const finalFloor = targetFloorRef.current;
      liftCabinState.active = false;
      liftCabinState.doorsOpen = true;
      liftCabinState.floor = finalFloor;
      liftCabinState.worldY = targetY;
      setDisplayFloor(finalFloor);
      setLiftState(false, finalFloor, finalFloor);
      const [exitWx, exitWz] = areaLocalToWorld("burlington", x, z + 4.2);
      useGameStore.getState().requestTeleport([exitWx, baseGroundY + targetY + 0.45, exitWz]);
    } else {
      cabYRef.current += Math.sign(dy) * step;
      const frac = THREE.MathUtils.clamp((cabYRef.current - 0.15) / TOP_Y, 0, 1);
      const fNum = Math.round(1 + frac * (FLOOR_COUNT - 1));
      liftCabinState.worldY = cabYRef.current;
      liftCabinState.floor = fNum;
      if (fNum !== displayFloor) {
        setDisplayFloor(fNum);
        setLiftState(true, fNum, targetFloorRef.current);
      }
    }

    if (cabRef.current) {
      cabRef.current.position.y = cabYRef.current;
    }
  });

  const floorBands = Array.from({ length: FLOOR_COUNT - 2 }, (_, i) => i + 2);

  return (
    <group position={[x, 0, z]}>
      {/* === GROUND FLOOR ENTERABLE LOBBY (14m x 14m, height 5.5m) === */}
      <mesh position={[0, 0.08, 0]} receiveShadow>
        <boxGeometry args={[14, 0.16, 14]} />
        <meshStandardMaterial color="#e2e8f0" roughness={0.45} />
      </mesh>
      <RigidBody type="fixed">
        <mesh position={[0, 2.75, -6.8]} castShadow receiveShadow userData={{ camCollider: true }}>
          <boxGeometry args={[14, 5.5, 0.45]} />
          <meshStandardMaterial color="#1e293b" roughness={0.5} metalness={0.35} />
        </mesh>
        <mesh position={[-6.8, 2.75, 0]} castShadow receiveShadow userData={{ camCollider: true }}>
          <boxGeometry args={[0.45, 5.5, 14]} />
          <meshStandardMaterial color="#1e293b" roughness={0.5} metalness={0.35} />
        </mesh>
        <mesh position={[6.8, 2.75, 0]} castShadow receiveShadow userData={{ camCollider: true }}>
          <boxGeometry args={[0.45, 5.5, 14]} />
          <meshStandardMaterial color="#1e293b" roughness={0.5} metalness={0.35} />
        </mesh>
        <mesh position={[-5.1, 2.75, 6.8]} castShadow userData={{ camCollider: true }}>
          <boxGeometry args={[3.8, 5.5, 0.45]} />
          <meshStandardMaterial color="#334155" roughness={0.4} metalness={0.5} />
        </mesh>
        <mesh position={[5.1, 2.75, 6.8]} castShadow userData={{ camCollider: true }}>
          <boxGeometry args={[3.8, 5.5, 0.45]} />
          <meshStandardMaterial color="#334155" roughness={0.4} metalness={0.5} />
        </mesh>
      </RigidBody>
      <mesh position={[0, 5.55, 0]} castShadow>
        <boxGeometry args={[14.4, 0.35, 14.4]} />
        <meshStandardMaterial color="#0f172a" roughness={0.55} />
      </mesh>
      <pointLight position={[0, 4.6, 2.2]} intensity={3.8} distance={15} color="#e0f2fe" />

      {/* Tower Name Sign above Lobby Entrance */}
      <mesh position={[0, 6.25, 7.25]}>
        <boxGeometry args={[9.2, 1.35, 0.25]} />
        <meshStandardMaterial color="#0f172a" metalness={0.6} roughness={0.3} />
      </mesh>
      <Text position={[0, 6.25, 7.42]} fontSize={0.78} color="#38bdf8" anchorX="center" anchorY="middle">
        Portfolio Tower
      </Text>

      {/* Lobby Landing Glass Sliding Doors */}
      <mesh ref={lobbyLeftDoorRef} position={[-1.82, 1.65, 2.85]}>
        <boxGeometry args={[1.42, 3.1, 0.1]} />
        <meshStandardMaterial color="#bae6fd" transparent opacity={0.42} metalness={0.5} roughness={0.1} />
      </mesh>
      <mesh ref={lobbyRightDoorRef} position={[1.82, 1.65, 2.85]}>
        <boxGeometry args={[1.42, 3.1, 0.1]} />
        <meshStandardMaterial color="#bae6fd" transparent opacity={0.42} metalness={0.5} roughness={0.1} />
      </mesh>

      {/* Lobby Lift Call Panel */}
      <group
        position={[2.75, 1.45, 2.85]}
        onClick={(e) => {
          if (e.delta <= 6) {
            e.stopPropagation();
            triggerLift(22);
          }
        }}
      >
        <mesh castShadow>
          <boxGeometry args={[1.25, 1.1, 0.16]} />
          <meshStandardMaterial color="#0f172a" roughness={0.4} />
        </mesh>
        <mesh position={[0, -0.22, 0.1]}>
          <boxGeometry args={[0.92, 0.36, 0.06]} />
          <meshStandardMaterial color="#0284c7" emissive="#38bdf8" emissiveIntensity={1.2} />
        </mesh>
        <Text position={[0, 0.24, 0.1]} fontSize={0.22} color="#38bdf8" anchorX="center" anchorY="middle">
          {`FL ${displayFloor}`}
        </Text>
        <Text position={[0, -0.22, 0.15]} fontSize={0.17} color="#ffffff" anchorX="center" anchorY="middle">
          GO UP
        </Text>
      </group>

      {/* === TRANSPARENT GLASS LIFT SHAFT WITH VISIBLE PASSING FLOOR BANDS === */}
      {[-2.8, 2.8].map((cx) =>
        [-2.8, 2.8].map((cz) => (
          <mesh key={`${cx}-${cz}`} position={[cx, TOP_Y / 2, cz]} castShadow>
            <boxGeometry args={[0.45, TOP_Y, 0.45]} />
            <meshStandardMaterial color="#1e293b" metalness={0.75} roughness={0.3} />
          </mesh>
        )),
      )}
      <mesh position={[0, TOP_Y / 2 + 2.5, 0]}>
        <boxGeometry args={[5.4, TOP_Y - 5.0, 5.4]} />
        <meshStandardMaterial color="#7dd3fc" metalness={0.6} roughness={0.12} transparent opacity={0.16} depthWrite={false} />
      </mesh>
      {floorBands.map((fl) => {
        const fy = 0.15 + ((fl - 1) / (FLOOR_COUNT - 1)) * TOP_Y;
        return (
          <group key={fl} position={[0, fy, 0]}>
            <mesh position={[0, 0, -2.75]}>
              <boxGeometry args={[5.6, 0.22, 0.18]} />
              <meshStandardMaterial color="#334155" metalness={0.6} roughness={0.35} />
            </mesh>
            <Text position={[0, 0.42, 2.9]} fontSize={0.55} color="#e0f2fe" outlineWidth={0.04} outlineColor="#0f172a" anchorX="center" anchorY="middle">
              {`${fl}`}
            </Text>
          </group>
        );
      })}

      {/* === GLASS LIFT CABIN WITH SLIDING DOORS === */}
      <group ref={cabRef} position={[0, 0.15, 0]}>
        <mesh position={[0, 0.12, 0]} receiveShadow>
          <boxGeometry args={[4.4, 0.24, 4.4]} />
          <meshStandardMaterial color="#334155" metalness={0.7} roughness={0.3} />
        </mesh>
        <mesh position={[0, 3.15, 0]}>
          <boxGeometry args={[4.4, 0.18, 4.4]} />
          <meshStandardMaterial color="#0f172a" />
        </mesh>
        <mesh position={[-2.15, 1.65, 0]}>
          <boxGeometry args={[0.08, 2.9, 4.3]} />
          <meshStandardMaterial color="#e0f2fe" transparent opacity={0.22} roughness={0.08} metalness={0.4} depthWrite={false} />
        </mesh>
        <mesh position={[2.15, 1.65, 0]}>
          <boxGeometry args={[0.08, 2.9, 4.3]} />
          <meshStandardMaterial color="#e0f2fe" transparent opacity={0.22} roughness={0.08} metalness={0.4} depthWrite={false} />
        </mesh>
        <mesh position={[0, 1.65, -2.15]}>
          <boxGeometry args={[4.3, 2.9, 0.08]} />
          <meshStandardMaterial color="#e0f2fe" transparent opacity={0.22} roughness={0.08} metalness={0.4} depthWrite={false} />
        </mesh>
        <mesh ref={leftDoorRef} position={[-1.82, 1.65, 2.15]}>
          <boxGeometry args={[1.42, 2.9, 0.08]} />
          <meshStandardMaterial color="#bae6fd" transparent opacity={0.45} metalness={0.5} roughness={0.1} />
        </mesh>
        <mesh ref={rightDoorRef} position={[1.82, 1.65, 2.15]}>
          <boxGeometry args={[1.42, 2.9, 0.08]} />
          <meshStandardMaterial color="#bae6fd" transparent opacity={0.45} metalness={0.5} roughness={0.1} />
        </mesh>
        <mesh position={[0, 2.55, 2.02]}>
          <boxGeometry args={[1.8, 0.56, 0.08]} />
          <meshBasicMaterial color="#0f172a" />
        </mesh>
        <Text position={[0, 2.55, 2.1]} fontSize={0.36} color="#38bdf8" anchorX="center" anchorY="middle">
          {`FL ${displayFloor}`}
        </Text>
        <pointLight position={[0, 2.6, 0]} intensity={2.2} distance={8} color="#7dd3fc" />
      </group>

      {/* === FLOOR 22 OBSERVATION DECK — BALCONIES, SAFE RAILINGS & VIEW ONLY (NO BOARDS!) === */}
      <group>
        <RigidBody type="fixed">
          <mesh position={[0, TOP_Y - 0.2, 0]} receiveShadow castShadow>
            <boxGeometry args={[18, 0.4, 18]} />
            <meshStandardMaterial color="#334155" roughness={0.55} metalness={0.3} />
          </mesh>
        </RigidBody>

        <mesh ref={topLeftDoorRef} position={[-0.72, TOP_Y + 1.65, 2.85]}>
          <boxGeometry args={[1.42, 3.1, 0.1]} />
          <meshStandardMaterial color="#bae6fd" transparent opacity={0.42} metalness={0.5} roughness={0.1} />
        </mesh>
        <mesh ref={topRightDoorRef} position={[0.72, TOP_Y + 1.65, 2.85]}>
          <boxGeometry args={[1.42, 3.1, 0.1]} />
          <meshStandardMaterial color="#bae6fd" transparent opacity={0.42} metalness={0.5} roughness={0.1} />
        </mesh>

        {[
          { p: [0, TOP_Y + 0.9, 8.85], args: [18.2, 1.8, 0.32] },
          { p: [0, TOP_Y + 0.9, -8.85], args: [18.2, 1.8, 0.32] },
          { p: [-8.85, TOP_Y + 0.9, 0], args: [0.32, 1.8, 18.2] },
          { p: [8.85, TOP_Y + 0.9, 0], args: [0.32, 1.8, 18.2] },
        ].map((rail, i) => (
          <group key={i}>
            <RigidBody type="fixed">
              <mesh position={rail.p as [number, number, number]}>
                <boxGeometry args={rail.args as [number, number, number]} />
                <meshStandardMaterial color="#bae6fd" transparent opacity={0.26} metalness={0.5} roughness={0.1} />
              </mesh>
            </RigidBody>
            <mesh position={[rail.p[0], TOP_Y + 1.82, rail.p[2]]}>
              <boxGeometry args={[rail.args[0], 0.1, rail.args[2]]} />
              <meshStandardMaterial color="#e2e8f0" metalness={0.8} roughness={0.2} />
            </mesh>
          </group>
        ))}

        {/* Floor 22 Lift Call Panel */}
        <group
          position={[2.75, TOP_Y + 1.45, 2.85]}
          onClick={(e) => {
            if (e.delta <= 6) {
              e.stopPropagation();
              triggerLift(1);
            }
          }}
        >
          <mesh castShadow>
            <boxGeometry args={[1.35, 1.1, 0.16]} />
            <meshStandardMaterial color="#0f172a" roughness={0.4} />
          </mesh>
          <mesh position={[0, -0.22, 0.1]}>
            <boxGeometry args={[1.0, 0.36, 0.06]} />
            <meshStandardMaterial color="#e11d48" emissive="#f43f5e" emissiveIntensity={1.2} />
          </mesh>
          <Text position={[0, 0.24, 0.1]} fontSize={0.22} color="#38bdf8" anchorX="center" anchorY="middle">
            {`FL ${displayFloor}`}
          </Text>
          <Text position={[0, -0.22, 0.15]} fontSize={0.16} color="#ffffff" anchorX="center" anchorY="middle">
            GO DOWN
          </Text>
        </group>
      </group>
    </group>
  );
}
