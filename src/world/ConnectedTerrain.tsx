import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { useTexture } from "@react-three/drei";
import { RigidBody, CuboidCollider } from "@react-three/rapier";
import {
  AREA_CENTERS,
  AREA_DIRS,
  AREA_ENTRANCE_DIST,
  RADIATION_ZONE,
  getRoadDistance,
  getTerrainHeight,
} from "../data/worldLayout";

const WORLD_SIZE = 280;
const SEGMENTS = 160;

function colorAt(x: number, z: number, target: THREE.Color) {
  const distCamp = Math.hypot(x, z);
  const roadDist = getRoadDistance(x, z);
  const radDist = Math.hypot(x - RADIATION_ZONE.center[0], z - RADIATION_ZONE.center[1]);

  if (radDist < RADIATION_ZONE.radius + 0.6) {
    target.setRGB(0.45, 0.78, 0.25);
    return;
  }
  if (distCamp < 17 || roadDist < 3.1) {
    target.setRGB(0.88, 0.85, 0.8); // Tinted light stone under cobbled overlays
    return;
  }
  if (Math.hypot(x - AREA_CENTERS.quarry[0], z - AREA_CENTERS.quarry[1]) < 24) {
    target.setRGB(0.95, 0.72, 0.48); // Warm ochre Quarry ground
    return;
  }
  if (Math.hypot(x - AREA_CENTERS.burlington[0], z - AREA_CENTERS.burlington[1]) < 24) {
    target.setRGB(0.45, 0.72, 0.36); // Town meadow green
    return;
  }
  if (Math.hypot(x - AREA_CENTERS.greenwoods[0], z - AREA_CENTERS.greenwoods[1]) < 24) {
    target.setRGB(0.4, 0.68, 0.32); // Forest meadow
    return;
  }
  target.setRGB(0.46, 0.74, 0.38);
}

function PavedRoad({
  dirX,
  dirZ,
  yaw,
  roadTex,
}: {
  dirX: number;
  dirZ: number;
  yaw: number;
  roadTex: THREE.Texture;
}) {
  // Straight paved road from r=14m (Base Camp plaza edge) to r=45m (area entrance)
  const startR = 14;
  const endR = AREA_ENTRANCE_DIST + 2;
  const len = endR - startR;
  const midR = (startR + endR) / 2;
  const mx = dirX * midR;
  const mz = dirZ * midR;
  const y = getTerrainHeight(mx, mz) + 0.05;

  return (
    <group position={[mx, y, mz]} rotation={[0, yaw, 0]}>
      {/* Main stone road surface */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[5.4, len]} />
        <meshStandardMaterial map={roadTex} color="#e2ddd5" roughness={0.86} />
      </mesh>
      {/* Left & right stone curbs */}
      <mesh position={[-2.8, 0.09, 0]} receiveShadow castShadow>
        <boxGeometry args={[0.35, 0.18, len]} />
        <meshStandardMaterial color="#94a3b8" roughness={0.9} />
      </mesh>
      <mesh position={[2.8, 0.09, 0]} receiveShadow castShadow>
        <boxGeometry args={[0.35, 0.18, len]} />
        <meshStandardMaterial color="#94a3b8" roughness={0.9} />
      </mesh>
    </group>
  );
}

export function ConnectedTerrain() {
  const [forestTex, gravelTex] = useTexture([
    "./textures/world/forest_floor_diff.webp",
    "./textures/world/gravel_diff.webp",
  ]);

  useMemo(() => {
    forestTex.wrapS = forestTex.wrapT = THREE.RepeatWrapping;
    forestTex.repeat.set(36, 36);
    forestTex.colorSpace = THREE.SRGBColorSpace;

    gravelTex.wrapS = gravelTex.wrapT = THREE.RepeatWrapping;
    gravelTex.repeat.set(2, 12);
    gravelTex.colorSpace = THREE.SRGBColorSpace;
  }, [forestTex, gravelTex]);

  const geometry = useMemo(() => {
    const geo = new THREE.PlaneGeometry(WORLD_SIZE, WORLD_SIZE, SEGMENTS, SEGMENTS);
    geo.rotateX(-Math.PI / 2);

    const pos = geo.attributes.position as THREE.BufferAttribute;
    const colors = new Float32Array(pos.count * 3);
    const c = new THREE.Color();

    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i);
      const vz = pos.getZ(i);
      const vy = getTerrainHeight(vx, vz);
      pos.setY(i, vy);
      colorAt(vx, vz, c);
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
    }

    geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    geo.computeVertexNormals();
    return geo;
  }, []);

  useEffect(() => {
    return () => {
      geometry.dispose();
    };
  }, [geometry]);

  return (
    <group>
      <RigidBody type="fixed" colliders="trimesh" friction={0}>
        <mesh geometry={geometry} receiveShadow userData={{ camCollider: true }}>
          <meshStandardMaterial map={forestTex} vertexColors roughness={0.92} metalness={0.02} />
        </mesh>
      </RigidBody>

      {/* Straight paved roads 120 deg apart from Base Camp to the 3 entrances */}
      <PavedRoad dirX={AREA_DIRS.greenwoods.dx} dirZ={AREA_DIRS.greenwoods.dz} yaw={AREA_DIRS.greenwoods.yaw} roadTex={gravelTex} />
      <PavedRoad dirX={AREA_DIRS.quarry.dx} dirZ={AREA_DIRS.quarry.dz} yaw={AREA_DIRS.quarry.yaw} roadTex={gravelTex} />
      <PavedRoad dirX={AREA_DIRS.burlington.dx} dirZ={AREA_DIRS.burlington.dz} yaw={AREA_DIRS.burlington.yaw} roadTex={gravelTex} />

      {/* Circular perimeter wall colliders */}
      <RigidBody type="fixed">
        <CuboidCollider args={[140, 20, 2]} position={[0, 10, -138]} />
        <CuboidCollider args={[140, 20, 2]} position={[0, 10, 138]} />
        <CuboidCollider args={[2, 20, 140]} position={[-138, 10, 0]} />
        <CuboidCollider args={[2, 20, 140]} position={[138, 10, 0]} />
      </RigidBody>
    </group>
  );
}
