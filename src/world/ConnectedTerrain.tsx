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
  isInsideBurlington,
} from "../data/worldLayout";

const WORLD_SIZE = 420;
const SEGMENTS = 160;

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0 || 1e-6)));
  return t * t * (3 - 2 * t);
}

const C_GRASS = new THREE.Color("#4f7d3d");
const C_GRASS_DRY = new THREE.Color("#6e8446");
const C_SOIL = new THREE.Color("#7f6545");
const C_QUARRY = new THREE.Color("#b4834c");
const C_GRAVEL = new THREE.Color("#9c9588");
const C_FOREST = new THREE.Color("#426e37");
const C_TOWN = new THREE.Color("#5c8044");
const C_RAD = new THREE.Color("#6b912b");

function colorAt(x: number, z: number, target: THREE.Color) {
  // Subtle natural variation across meadow
  const patchNoise = Math.sin(x * 0.08 + z * 0.06) * Math.cos(z * 0.09 - x * 0.04) * 0.5 + 0.5;
  target.copy(C_GRASS).lerp(C_GRASS_DRY, patchNoise * 0.45);

  // Softly blend toward Greenwoods forest floor
  const dGw = Math.hypot(x - AREA_CENTERS.greenwoods[0], z - AREA_CENTERS.greenwoods[1]);
  target.lerp(C_FOREST, 1 - smoothstep(14, 34, dGw));

  // Softly blend toward expanded Burlington urban slate tone
  if (isInsideBurlington(x, z, 8)) {
    const bCore = isInsideBurlington(x, z, 0) ? 0.92 : 0.45;
    target.lerp(C_TOWN, bCore);
  }

  // Softly blend toward warm Quarry ochre soil (enlarged yard)
  const dQ = Math.hypot(x - AREA_CENTERS.quarry[0], z - AREA_CENTERS.quarry[1]);
  target.lerp(C_QUARRY, 1 - smoothstep(28, 46, dQ));

  // Softly blend gravel shoulders along roads and around base camp
  const dCamp = Math.hypot(x, z);
  const campBlend = 1 - smoothstep(14, 21, dCamp);
  target.lerp(C_SOIL, campBlend * 0.55);

  const roadDist = getRoadDistance(x, z);
  const shoulderBlend = 1 - smoothstep(2.4, 6.2, roadDist);
  target.lerp(C_GRAVEL, shoulderBlend * 0.85);

  // Radiation corner glow tint
  const radDist = Math.hypot(x - RADIATION_ZONE.center[0], z - RADIATION_ZONE.center[1]);
  target.lerp(C_RAD, (1 - smoothstep(RADIATION_ZONE.radius * 0.8, RADIATION_ZONE.radius + 5.5, radDist)) * 0.9);
}

/** Blended gravel & stone path with natural earthy shoulders (no harsh plain white curbs!) */
function GravelPath({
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
  const startR = 14.5;
  const endR = AREA_ENTRANCE_DIST + 2.5;
  const len = endR - startR;
  const midR = (startR + endR) / 2;
  const mx = dirX * midR;
  const mz = dirZ * midR;
  const y = getTerrainHeight(mx, mz) + 0.04;

  // Soft alpha edge gradient so the path blends organically into grass
  const roadMaskTex = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = 128;
    c.height = 32;
    const ctx = c.getContext("2d")!;
    const g = ctx.createLinearGradient(0, 0, 128, 0);
    g.addColorStop(0, "rgba(0,0,0,0)");
    g.addColorStop(0.16, "rgba(255,255,255,0.75)");
    g.addColorStop(0.3, "rgba(255,255,255,1)");
    g.addColorStop(0.7, "rgba(255,255,255,1)");
    g.addColorStop(0.84, "rgba(255,255,255,0.75)");
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 32);
    return new THREE.CanvasTexture(c);
  }, []);

  useEffect(() => {
    return () => {
      roadMaskTex.dispose();
    };
  }, [roadMaskTex]);

  return (
    <group position={[mx, y, mz]} rotation={[0, yaw, 0]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[6.8, len]} />
        <meshStandardMaterial
          map={roadTex}
          alphaMap={roadMaskTex}
          transparent
          color="#cfc5b5"
          roughness={0.92}
          depthWrite={false}
        />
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
        <mesh geometry={geometry} receiveShadow userData={{ isTerrain: true }}>
          <meshStandardMaterial map={forestTex} vertexColors roughness={0.94} metalness={0.01} />
        </mesh>
      </RigidBody>

      {/* Softly blended gravel paths 120 deg apart */}
      <GravelPath dirX={AREA_DIRS.greenwoods.dx} dirZ={AREA_DIRS.greenwoods.dz} yaw={AREA_DIRS.greenwoods.yaw} roadTex={gravelTex} />
      <GravelPath dirX={AREA_DIRS.quarry.dx} dirZ={AREA_DIRS.quarry.dz} yaw={AREA_DIRS.quarry.yaw} roadTex={gravelTex} />
      <GravelPath dirX={AREA_DIRS.burlington.dx} dirZ={AREA_DIRS.burlington.dz} yaw={AREA_DIRS.burlington.yaw} roadTex={gravelTex} />

      {/* Expanded world perimeter wall colliders */}
      <RigidBody type="fixed">
        <CuboidCollider args={[210, 20, 2]} position={[0, 10, -206]} />
        <CuboidCollider args={[210, 20, 2]} position={[0, 10, 206]} />
        <CuboidCollider args={[2, 20, 210]} position={[-206, 10, 0]} />
        <CuboidCollider args={[2, 20, 210]} position={[206, 10, 0]} />
      </RigidBody>
    </group>
  );
}
