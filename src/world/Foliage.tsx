import { Suspense, useEffect, useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useTexture } from "@react-three/drei";
import { AREA_CENTERS, getRoadDistance, getTerrainHeight } from "../data/worldLayout";
import { useMeshoptGLTF } from "./gltfLoader";

function mulberry32(seed: number) {
  let a = seed;
  return () => {
    let t = (a += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function createFoliageTexture(palette: string[], seed: number): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext("2d")!;
  ctx.clearRect(0, 0, 256, 256);

  const rng = mulberry32(seed);
  // Draw dense overlapping organic leaves/blossoms inside a circular canopy silhouette
  for (let i = 0; i < 190; i++) {
    const a = rng() * Math.PI * 2;
    const r = Math.sqrt(rng()) * 102;
    const x = 128 + Math.cos(a) * r;
    const y = 128 + Math.sin(a) * r;
    const w = 13 + rng() * 14;
    const h = 8 + rng() * 9;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rng() * Math.PI * 2);
    ctx.fillStyle = palette[Math.floor(rng() * palette.length)];
    ctx.beginPath();
    ctx.ellipse(0, 0, w, h, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createGrassTexture(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext("2d")!;
  ctx.clearRect(0, 0, 128, 128);

  const greens = ["#3f7d2c", "#4d9335", "#60aa42", "#75bf4e"];
  const rng = mulberry32(991);
  for (let i = 0; i < 18; i++) {
    const bx = 18 + (i / 17) * 92 + (rng() - 0.5) * 6;
    const lean = (rng() - 0.5) * 28;
    const topY = 14 + rng() * 44;
    ctx.fillStyle = greens[i % greens.length];
    ctx.beginPath();
    ctx.moveTo(bx - 5, 128);
    ctx.quadraticCurveTo(bx + lean * 0.4, (128 + topY) / 2, bx + lean, topY);
    ctx.quadraticCurveTo(bx + lean * 0.5 + 4, (128 + topY) / 2, bx + 5, 128);
    ctx.closePath();
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function isClearZone(x: number, z: number): boolean {
  if (Math.hypot(x, z) < 18.5) return true;
  if (getRoadDistance(x, z) < 5.6) return true;
  if (Math.hypot(x - AREA_CENTERS.greenwoods[0], z - AREA_CENTERS.greenwoods[1]) < 21.5) return true;
  if (Math.hypot(x - AREA_CENTERS.quarry[0], z - AREA_CENTERS.quarry[1]) < 21.5) return true;
  if (Math.hypot(x - AREA_CENTERS.burlington[0], z - AREA_CENTERS.burlington[1]) < 21.5) return true;
  return false;
}

function RealisticBoulders() {
  const boulder = useMeshoptGLTF("./models/props/boulder_01.glb");
  const rockSet = useMeshoptGLTF("./models/props/rock_moss_set_01.glb");

  const placements = useMemo(() => {
    const rng = mulberry32(4219);
    const items: { x: number; z: number; s: number; ry: number; kind: number }[] = [];
    for (let i = 0; i < 60; i++) {
      const ang = rng() * Math.PI * 2;
      const rad = 28 + rng() * 68;
      const x = Math.cos(ang) * rad;
      const z = Math.sin(ang) * rad;
      if (isClearZone(x, z)) continue;
      items.push({ x, z, s: 0.75 + rng() * 0.95, ry: rng() * Math.PI * 2, kind: i % 2 });
    }
    return items;
  }, []);

  return (
    <group>
      {placements.slice(0, 24).map((b, idx) => {
        // Sink boulder deeply into soil so it never floats
        const y = getTerrainHeight(b.x, b.z) - 0.55 * b.s;
        const src = b.kind === 0 ? boulder.scene : rockSet.scene;
        return (
          <primitive
            key={idx}
            object={src.clone()}
            position={[b.x, y, b.z]}
            rotation={[0, b.ry, 0]}
            scale={b.kind === 0 ? b.s : b.s * 0.85}
          />
        );
      })}
    </group>
  );
}

export function Foliage() {
  const barkTex = useTexture("./textures/world/bark_diff.webp");
  const greenLeafTex = useMemo(() => createFoliageTexture(["#2e7d32", "#388e3c", "#43a047", "#66bb6a"], 101), []);
  const blossomLeafTex = useMemo(() => createFoliageTexture(["#ec4899", "#f472b6", "#f9a8d4", "#fbcfe8"], 202), []);
  const grassTex = useMemo(() => createGrassTexture(), []);

  useMemo(() => {
    barkTex.wrapS = barkTex.wrapT = THREE.RepeatWrapping;
    barkTex.colorSpace = THREE.SRGBColorSpace;
  }, [barkTex]);

  useEffect(() => {
    return () => {
      greenLeafTex.dispose();
      blossomLeafTex.dispose();
      grassTex.dispose();
    };
  }, [greenLeafTex, blossomLeafTex, grassTex]);

  const { greenTrees, blossomTrees, grassTufts, bushes } = useMemo(() => {
    const rng = mulberry32(8831);
    const green: { x: number; y: number; z: number; s: number; ry: number }[] = [];
    const blossom: { x: number; y: number; z: number; s: number; ry: number }[] = [];
    const grass: { x: number; y: number; z: number; s: number; ry: number }[] = [];
    const bush: { x: number; y: number; z: number; s: number; ry: number }[] = [];

    for (let i = 0; i < 24; i++) {
      const ang = (i / 24) * Math.PI * 2 + (rng() - 0.5) * 0.14;
      const rad = 19.0 + rng() * 5.2;
      const x = Math.cos(ang) * rad;
      const z = Math.sin(ang) * rad;
      if (getRoadDistance(x, z) < 5.4) continue;
      const list = i % 2 === 0 ? blossom : green;
      list.push({ x, y: getTerrainHeight(x, z) - 0.15, z, s: 0.95 + rng() * 0.35, ry: rng() * Math.PI * 2 });
    }

    for (let i = 0; i < 185; i++) {
      const ang = rng() * Math.PI * 2;
      const rad = 25 + rng() * 78;
      const x = Math.cos(ang) * rad;
      const z = Math.sin(ang) * rad;
      if (isClearZone(x, z)) continue;
      const target = rng() < 0.28 ? blossom : green;
      target.push({ x, y: getTerrainHeight(x, z) - 0.15, z, s: 0.9 + rng() * 0.6, ry: rng() * Math.PI * 2 });
    }

    // Organic dense grass blades (no stripes!)
    for (let i = 0; i < 1100; i++) {
      const ang = rng() * Math.PI * 2;
      const rad = 17.5 + Math.sqrt(rng()) * 84;
      const x = Math.cos(ang) * rad;
      const z = Math.sin(ang) * rad;
      if (getRoadDistance(x, z) < 4.2) continue;
      if (Math.hypot(x - AREA_CENTERS.quarry[0], z - AREA_CENTERS.quarry[1]) < 19.5) continue;
      if (Math.hypot(x - AREA_CENTERS.burlington[0], z - AREA_CENTERS.burlington[1]) < 19.5) continue;
      grass.push({ x, y: getTerrainHeight(x, z) - 0.04, z, s: 0.8 + rng() * 0.8, ry: rng() * Math.PI * 2 });
    }

    for (let i = 0; i < 140; i++) {
      const ang = rng() * Math.PI * 2;
      const rad = 18.5 + rng() * 72;
      const x = Math.cos(ang) * rad;
      const z = Math.sin(ang) * rad;
      if (isClearZone(x, z)) continue;
      bush.push({ x, y: getTerrainHeight(x, z) - 0.05, z, s: 0.85 + rng() * 0.6, ry: rng() * Math.PI * 2 });
    }

    return { greenTrees: green, blossomTrees: blossom, grassTufts: grass, bushes: bush };
  }, []);

  // Build 4 crossed canopy planes per tree so every tree has a lush 3D full canopy
  const canopyOffsets = useMemo(
    () => [
      { ox: 0, oy: 4.0, oz: 0, rx: 0, ry: 0, sc: 4.4 },
      { ox: 0, oy: 4.0, oz: 0, rx: 0, ry: Math.PI / 2, sc: 4.4 },
      { ox: 0, oy: 4.4, oz: 0, rx: Math.PI / 4, ry: Math.PI / 4, sc: 3.9 },
      { ox: 0, oy: 3.6, oz: 0, rx: -Math.PI / 4, ry: -Math.PI / 4, sc: 3.8 },
    ],
    [],
  );

  const gTrunkRef = useRef<THREE.InstancedMesh>(null);
  const gLeafRef = useRef<THREE.InstancedMesh>(null);
  const bTrunkRef = useRef<THREE.InstancedMesh>(null);
  const bLeafRef = useRef<THREE.InstancedMesh>(null);
  const grassARef = useRef<THREE.InstancedMesh>(null);
  const grassBRef = useRef<THREE.InstancedMesh>(null);
  const bushARef = useRef<THREE.InstancedMesh>(null);
  const bushBRef = useRef<THREE.InstancedMesh>(null);

  useLayoutEffect(() => {
    const dummy = new THREE.Object3D();

    greenTrees.forEach((t, i) => {
      dummy.position.set(t.x, t.y + 1.6 * t.s, t.z);
      dummy.rotation.set(0, t.ry, 0);
      dummy.scale.set(t.s, t.s, t.s);
      dummy.updateMatrix();
      gTrunkRef.current?.setMatrixAt(i, dummy.matrix);

      canopyOffsets.forEach((co, ci) => {
        dummy.position.set(t.x + co.ox * t.s, t.y + co.oy * t.s, t.z + co.oz * t.s);
        dummy.rotation.set(co.rx, t.ry + co.ry, 0);
        dummy.scale.setScalar(co.sc * t.s);
        dummy.updateMatrix();
        gLeafRef.current?.setMatrixAt(i * 4 + ci, dummy.matrix);
      });
    });

    blossomTrees.forEach((t, i) => {
      dummy.position.set(t.x, t.y + 1.55 * t.s, t.z);
      dummy.rotation.set(0, t.ry, 0);
      dummy.scale.set(t.s, t.s, t.s);
      dummy.updateMatrix();
      bTrunkRef.current?.setMatrixAt(i, dummy.matrix);

      canopyOffsets.forEach((co, ci) => {
        dummy.position.set(t.x + co.ox * t.s, t.y + (co.oy - 0.15) * t.s, t.z + co.oz * t.s);
        dummy.rotation.set(co.rx, t.ry + co.ry, 0);
        dummy.scale.setScalar(co.sc * 1.05 * t.s);
        dummy.updateMatrix();
        bLeafRef.current?.setMatrixAt(i * 4 + ci, dummy.matrix);
      });
    });

    grassTufts.forEach((g, i) => {
      dummy.position.set(g.x, g.y + 0.32 * g.s, g.z);
      dummy.rotation.set(0, g.ry, 0);
      dummy.scale.set(0.85 * g.s, 0.7 * g.s, 0.85 * g.s);
      dummy.updateMatrix();
      grassARef.current?.setMatrixAt(i, dummy.matrix);

      dummy.rotation.set(0, g.ry + Math.PI / 2, 0);
      dummy.updateMatrix();
      grassBRef.current?.setMatrixAt(i, dummy.matrix);
    });

    bushes.forEach((b, i) => {
      dummy.position.set(b.x, b.y + 0.72 * b.s, b.z);
      dummy.rotation.set(0, b.ry, 0);
      dummy.scale.setScalar(1.9 * b.s);
      dummy.updateMatrix();
      bushARef.current?.setMatrixAt(i, dummy.matrix);

      dummy.rotation.set(0, b.ry + Math.PI / 2, 0);
      dummy.updateMatrix();
      bushBRef.current?.setMatrixAt(i, dummy.matrix);
    });

    [gTrunkRef, gLeafRef, bTrunkRef, bLeafRef, grassARef, grassBRef, bushARef, bushBRef].forEach((r) => {
      if (r.current) r.current.instanceMatrix.needsUpdate = true;
    });
  }, [greenTrees, blossomTrees, grassTufts, bushes, canopyOffsets]);

  return (
    <group>
      {/* Full-Canopy Textured Green Trees */}
      <instancedMesh ref={gTrunkRef} args={[undefined, undefined, greenTrees.length]} castShadow receiveShadow>
        <cylinderGeometry args={[0.2, 0.36, 3.2, 8]} />
        <meshStandardMaterial map={barkTex} color="#8c6d53" roughness={0.92} />
      </instancedMesh>
      <instancedMesh ref={gLeafRef} args={[undefined, undefined, greenTrees.length * 4]} castShadow receiveShadow>
        <planeGeometry args={[1, 1]} />
        <meshStandardMaterial map={greenLeafTex} alphaTest={0.4} side={THREE.DoubleSide} roughness={0.85} />
      </instancedMesh>

      {/* Hydrilla-Style Cherry Blossom Trees */}
      <instancedMesh ref={bTrunkRef} args={[undefined, undefined, blossomTrees.length]} castShadow receiveShadow>
        <cylinderGeometry args={[0.19, 0.34, 3.1, 8]} />
        <meshStandardMaterial map={barkTex} color="#785340" roughness={0.9} />
      </instancedMesh>
      <instancedMesh ref={bLeafRef} args={[undefined, undefined, blossomTrees.length * 4]} castShadow receiveShadow>
        <planeGeometry args={[1, 1]} />
        <meshStandardMaterial map={blossomLeafTex} alphaTest={0.4} side={THREE.DoubleSide} roughness={0.8} />
      </instancedMesh>

      {/* Crossed Realistic Grass Blade Tufts */}
      <instancedMesh ref={grassARef} args={[undefined, undefined, grassTufts.length]} receiveShadow>
        <planeGeometry args={[1, 1]} />
        <meshStandardMaterial map={grassTex} alphaTest={0.35} side={THREE.DoubleSide} roughness={0.9} />
      </instancedMesh>
      <instancedMesh ref={grassBRef} args={[undefined, undefined, grassTufts.length]} receiveShadow>
        <planeGeometry args={[1, 1]} />
        <meshStandardMaterial map={grassTex} alphaTest={0.35} side={THREE.DoubleSide} roughness={0.9} />
      </instancedMesh>

      {/* Textured Bushes */}
      <instancedMesh ref={bushARef} args={[undefined, undefined, bushes.length]} castShadow receiveShadow>
        <planeGeometry args={[1, 1]} />
        <meshStandardMaterial map={greenLeafTex} alphaTest={0.4} side={THREE.DoubleSide} roughness={0.85} />
      </instancedMesh>
      <instancedMesh ref={bushBRef} args={[undefined, undefined, bushes.length]} castShadow receiveShadow>
        <planeGeometry args={[1, 1]} />
        <meshStandardMaterial map={greenLeafTex} alphaTest={0.4} side={THREE.DoubleSide} roughness={0.85} />
      </instancedMesh>

      {/* Realistic Poly Haven Boulders separating areas */}
      <Suspense fallback={null}>
        <RealisticBoulders />
      </Suspense>
    </group>
  );
}
