import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useTexture } from "@react-three/drei";
import { AREA_CENTERS, getRoadDistance, getTerrainHeight } from "../data/worldLayout";
import { getLeafCardTexture, getPineCardTexture, mulberry32 } from "./proceduralTextures";

function createGrassTexture(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext("2d")!;
  ctx.clearRect(0, 0, 128, 128);

  const greens = ["#467a31", "#558d3a", "#659f46", "#7ab353"];
  const rng = mulberry32(991);
  for (let i = 0; i < 20; i++) {
    const bx = 14 + (i / 19) * 100 + (rng() - 0.5) * 6;
    const lean = (rng() - 0.5) * 32;
    const topY = 12 + rng() * 48;
    ctx.fillStyle = greens[i % greens.length];
    ctx.beginPath();
    ctx.moveTo(bx - 4.5, 128);
    ctx.quadraticCurveTo(bx + lean * 0.4, (128 + topY) / 2, bx + lean, topY);
    ctx.quadraticCurveTo(bx + lean * 0.5 + 3.5, (128 + topY) / 2, bx + 4.5, 128);
    ctx.closePath();
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function isClearZone(x: number, z: number): boolean {
  if (Math.hypot(x, z) < 18.5) return true;
  if (getRoadDistance(x, z) < 5.8) return true;
  if (Math.hypot(x - AREA_CENTERS.greenwoods[0], z - AREA_CENTERS.greenwoods[1]) < 21.5) return true;
  if (Math.hypot(x - AREA_CENTERS.quarry[0], z - AREA_CENTERS.quarry[1]) < 39.5) return true;
  if (Math.hypot(x - AREA_CENTERS.burlington[0], z - AREA_CENTERS.burlington[1]) < 21.5) return true;
  return false;
}

interface TreePlacement {
  x: number;
  y: number;
  z: number;
  s: number;
  ry: number;
}

const LEAF_CLUSTERS = [
  { ox: 0, oy: 4.55, oz: 0, rx: 0.12, ry: 0.0, sc: 2.75 },
  { ox: 0, oy: 4.55, oz: 0, rx: -0.1, ry: 1.57, sc: 2.75 },
  { ox: 1.15, oy: 3.7, oz: 0.45, rx: 0.35, ry: 0.5, sc: 2.2 },
  { ox: -1.1, oy: 3.85, oz: 0.55, rx: -0.25, ry: 1.2, sc: 2.25 },
  { ox: 0.35, oy: 3.75, oz: -1.15, rx: 0.2, ry: 2.3, sc: 2.3 },
  { ox: -0.55, oy: 3.55, oz: -0.95, rx: -0.35, ry: 0.9, sc: 2.05 },
  { ox: 0.85, oy: 3.45, oz: 1.05, rx: 0.45, ry: 1.9, sc: 1.95 },
  { ox: -0.95, oy: 3.9, oz: -0.25, rx: -0.2, ry: 2.7, sc: 2.1 },
  { ox: 0.0, oy: 5.25, oz: 0.15, rx: 1.25, ry: 0.4, sc: 2.2 },
  { ox: 0.2, oy: 3.25, oz: 0.2, rx: -1.15, ry: 1.1, sc: 2.3 },
];

const BRANCHES = [
  { ox: 0.36, oy: 2.9, oz: 0.12, rx: 0.12, rz: -0.68, len: 1.55 },
  { ox: -0.34, oy: 2.75, oz: -0.15, rx: -0.22, rz: 0.65, len: 1.5 },
  { ox: 0.08, oy: 3.05, oz: -0.35, rx: -0.68, rz: 0.08, len: 1.45 },
];

const PINE_TIERS = [
  { oy: 2.2, sc: 3.2 },
  { oy: 3.3, sc: 2.75 },
  { oy: 4.35, sc: 2.25 },
  { oy: 5.3, sc: 1.68 },
  { oy: 6.1, sc: 1.15 },
];

/** Multi-branch tapered trunks with layered leaf cards (full from every angle, never flat discs!) */
function BroadleafForest({
  trees,
  barkTex,
  barkTint,
  leafTex,
}: {
  trees: TreePlacement[];
  barkTex: THREE.Texture;
  barkTint: string;
  leafTex: THREE.Texture;
}) {
  const trunkRef = useRef<THREE.InstancedMesh>(null);
  const branchRef = useRef<THREE.InstancedMesh>(null);
  const leafRef = useRef<THREE.InstancedMesh>(null);

  useLayoutEffect(() => {
    const dummy = new THREE.Object3D();
    const rot = new THREE.Euler();
    const q = new THREE.Quaternion();
    const baseQ = new THREE.Quaternion();
    const off = new THREE.Vector3();

    trees.forEach((t, i) => {
      // Tapered trunk embedded slightly into ground
      dummy.position.set(t.x, t.y + 1.85 * t.s, t.z);
      dummy.rotation.set(0, t.ry, 0);
      dummy.scale.set(t.s, t.s, t.s);
      dummy.updateMatrix();
      trunkRef.current?.setMatrixAt(i, dummy.matrix);

      baseQ.setFromEuler(rot.set(0, t.ry, 0));

      // Angled wooden branches supporting the canopy
      BRANCHES.forEach((b, bi) => {
        off.set(b.ox * t.s, b.oy * t.s, b.oz * t.s).applyQuaternion(baseQ);
        dummy.position.set(t.x + off.x, t.y + off.y, t.z + off.z);
        q.setFromEuler(rot.set(b.rx, 0, b.rz));
        dummy.quaternion.copy(baseQ).multiply(q);
        dummy.scale.set(t.s, b.len * t.s, t.s);
        dummy.updateMatrix();
        branchRef.current?.setMatrixAt(i * BRANCHES.length + bi, dummy.matrix);
      });

      // Layered small leaf cards creating a voluminous 3D crown
      LEAF_CLUSTERS.forEach((lc, ci) => {
        off.set(lc.ox * t.s, lc.oy * t.s, lc.oz * t.s).applyQuaternion(baseQ);
        dummy.position.set(t.x + off.x, t.y + off.y, t.z + off.z);
        q.setFromEuler(rot.set(lc.rx, lc.ry, 0));
        dummy.quaternion.copy(baseQ).multiply(q);
        dummy.scale.setScalar(lc.sc * t.s);
        dummy.updateMatrix();
        leafRef.current?.setMatrixAt(i * LEAF_CLUSTERS.length + ci, dummy.matrix);
      });
    });

    [trunkRef, branchRef, leafRef].forEach((r) => {
      if (r.current) r.current.instanceMatrix.needsUpdate = true;
    });
  }, [trees]);

  if (trees.length === 0) return null;

  return (
    <group>
      <instancedMesh ref={trunkRef} args={[undefined, undefined, trees.length]} castShadow receiveShadow>
        <cylinderGeometry args={[0.14, 0.34, 3.8, 7]} />
        <meshStandardMaterial map={barkTex} color={barkTint} roughness={0.94} />
      </instancedMesh>
      <instancedMesh ref={branchRef} args={[undefined, undefined, trees.length * BRANCHES.length]} castShadow>
        <cylinderGeometry args={[0.055, 0.11, 1.0, 5]} />
        <meshStandardMaterial map={barkTex} color={barkTint} roughness={0.95} />
      </instancedMesh>
      <instancedMesh ref={leafRef} args={[undefined, undefined, trees.length * LEAF_CLUSTERS.length]} castShadow receiveShadow>
        <planeGeometry args={[1, 1]} />
        <meshStandardMaterial map={leafTex} alphaTest={0.38} side={THREE.DoubleSide} roughness={0.86} />
      </instancedMesh>
    </group>
  );
}

/** Layered conifer pine trees around Greenwoods and outer forest */
function PineForest({
  trees,
  barkTex,
  pineTex,
}: {
  trees: TreePlacement[];
  barkTex: THREE.Texture;
  pineTex: THREE.Texture;
}) {
  const trunkRef = useRef<THREE.InstancedMesh>(null);
  const boughRef = useRef<THREE.InstancedMesh>(null);

  useLayoutEffect(() => {
    const dummy = new THREE.Object3D();
    const q = new THREE.Quaternion();
    const baseQ = new THREE.Quaternion();
    const rot = new THREE.Euler();

    trees.forEach((t, i) => {
      dummy.position.set(t.x, t.y + 2.8 * t.s, t.z);
      dummy.rotation.set(0, t.ry, 0);
      dummy.scale.set(t.s, t.s, t.s);
      dummy.updateMatrix();
      trunkRef.current?.setMatrixAt(i, dummy.matrix);

      baseQ.setFromEuler(rot.set(0, t.ry, 0));

      // 2 crossed angled pine bough cards per tier (10 cards per tree)
      PINE_TIERS.forEach((tier, ti) => {
        for (let k = 0; k < 2; k++) {
          dummy.position.set(t.x, t.y + tier.oy * t.s, t.z);
          q.setFromEuler(rot.set(Math.PI * 0.5 + 0.14 * (k === 0 ? 1 : -1), k * 1.15 + ti * 0.65, 0));
          dummy.quaternion.copy(baseQ).multiply(q);
          dummy.scale.setScalar(tier.sc * t.s);
          dummy.updateMatrix();
          boughRef.current?.setMatrixAt(i * PINE_TIERS.length * 2 + ti * 2 + k, dummy.matrix);
        }
      });
    });

    if (trunkRef.current) trunkRef.current.instanceMatrix.needsUpdate = true;
    if (boughRef.current) boughRef.current.instanceMatrix.needsUpdate = true;
  }, [trees]);

  if (trees.length === 0) return null;

  return (
    <group>
      <instancedMesh ref={trunkRef} args={[undefined, undefined, trees.length]} castShadow receiveShadow>
        <cylinderGeometry args={[0.1, 0.28, 5.7, 7]} />
        <meshStandardMaterial map={barkTex} color="#5c402c" roughness={0.95} />
      </instancedMesh>
      <instancedMesh ref={boughRef} args={[undefined, undefined, trees.length * PINE_TIERS.length * 2]} castShadow receiveShadow>
        <planeGeometry args={[1, 1]} />
        <meshStandardMaterial map={pineTex} alphaTest={0.35} side={THREE.DoubleSide} roughness={0.88} />
      </instancedMesh>
    </group>
  );
}

/** Grounded procedural rock clusters rising directly out of terrain (zero floating bases) */
function GroundedRocks() {
  const rocks = useMemo(() => {
    const rng = mulberry32(4219);
    const items: { x: number; y: number; z: number; sx: number; sy: number; sz: number; ry: number; tone: string }[] = [];
    const tones = ["#78716c", "#8a7f72", "#6b655e", "#94846e"];
    for (let i = 0; i < 62; i++) {
      const ang = rng() * Math.PI * 2;
      const rad = 26 + rng() * 72;
      const x = Math.cos(ang) * rad;
      const z = Math.sin(ang) * rad;
      if (isClearZone(x, z)) continue;
      const sx = 0.7 + rng() * 1.4;
      const sy = 0.55 + rng() * 1.1;
      const sz = 0.65 + rng() * 1.3;
      // Sink rock firmly beneath ground surface
      const y = getTerrainHeight(x, z) + sy * 0.22;
      items.push({ x, y, z, sx, sy, sz, ry: rng() * Math.PI * 2, tone: tones[i % tones.length] });
    }
    return items;
  }, []);

  const ref = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const dummy = new THREE.Object3D();
    const col = new THREE.Color();
    rocks.forEach((r, i) => {
      dummy.position.set(r.x, r.y, r.z);
      dummy.rotation.set(0.18, r.ry, 0.12);
      dummy.scale.set(r.sx, r.sy, r.sz);
      dummy.updateMatrix();
      ref.current?.setMatrixAt(i, dummy.matrix);
      col.set(r.tone);
      ref.current?.setColorAt(i, col);
    });
    if (ref.current) {
      ref.current.instanceMatrix.needsUpdate = true;
      if (ref.current.instanceColor) ref.current.instanceColor.needsUpdate = true;
    }
  }, [rocks]);

  return (
    <instancedMesh ref={ref} args={[undefined, undefined, rocks.length]} castShadow receiveShadow>
      <dodecahedronGeometry args={[0.9, 1]} />
      <meshStandardMaterial roughness={0.94} />
    </instancedMesh>
  );
}

export function Foliage() {
  const barkTex = useTexture("./textures/world/bark_diff.webp");
  const greenLeafTex = useMemo(
    () => getLeafCardTexture(["#2d6a32", "#3a7d38", "#4d9442", "#68ad4d", "#245928"], 101),
    [],
  );
  const blossomLeafTex = useMemo(
    () => getLeafCardTexture(["#db5d95", "#eb79aa", "#f5a3c5", "#fbd1e2", "#e26da0"], 202),
    [],
  );
  const pineTex = useMemo(() => getPineCardTexture(3307), []);
  const grassTex = useMemo(() => createGrassTexture(), []);

  useMemo(() => {
    barkTex.wrapS = barkTex.wrapT = THREE.RepeatWrapping;
    barkTex.colorSpace = THREE.SRGBColorSpace;
  }, [barkTex]);

  useEffect(() => {
    return () => {
      grassTex.dispose();
    };
  }, [grassTex]);

  const { greenTrees, blossomTrees, pineTrees, grassTufts, bushes } = useMemo(() => {
    const rng = mulberry32(8831);
    const green: TreePlacement[] = [];
    const blossom: TreePlacement[] = [];
    const pines: TreePlacement[] = [];
    const grass: TreePlacement[] = [];
    const bush: TreePlacement[] = [];

    // Ring around Base Camp
    for (let i = 0; i < 24; i++) {
      const ang = (i / 24) * Math.PI * 2 + (rng() - 0.5) * 0.14;
      const rad = 19.2 + rng() * 5.2;
      const x = Math.cos(ang) * rad;
      const z = Math.sin(ang) * rad;
      if (getRoadDistance(x, z) < 5.6) continue;
      const list = i % 2 === 0 ? blossom : green;
      list.push({ x, y: getTerrainHeight(x, z) - 0.18, z, s: 0.92 + rng() * 0.34, ry: rng() * Math.PI * 2 });
    }

    // Forest across the valley (pines concentrated in the northern Greenwoods quadrant)
    for (let i = 0; i < 195; i++) {
      const ang = rng() * Math.PI * 2;
      const rad = 25 + rng() * 78;
      const x = Math.cos(ang) * rad;
      const z = Math.sin(ang) * rad;
      if (isClearZone(x, z)) continue;
      const nearGreenwoods = Math.hypot(x - AREA_CENTERS.greenwoods[0], z - AREA_CENTERS.greenwoods[1]) < 48;
      if (nearGreenwoods && rng() < 0.58) {
        pines.push({ x, y: getTerrainHeight(x, z) - 0.18, z, s: 0.95 + rng() * 0.55, ry: rng() * Math.PI * 2 });
      } else if (rng() < 0.28) {
        blossom.push({ x, y: getTerrainHeight(x, z) - 0.18, z, s: 0.88 + rng() * 0.45, ry: rng() * Math.PI * 2 });
      } else {
        green.push({ x, y: getTerrainHeight(x, z) - 0.18, z, s: 0.9 + rng() * 0.5, ry: rng() * Math.PI * 2 });
      }
    }

    // Organic grass tufts
    for (let i = 0; i < 1050; i++) {
      const ang = rng() * Math.PI * 2;
      const rad = 17.5 + Math.sqrt(rng()) * 84;
      const x = Math.cos(ang) * rad;
      const z = Math.sin(ang) * rad;
      if (getRoadDistance(x, z) < 4.5) continue;
      if (Math.hypot(x - AREA_CENTERS.quarry[0], z - AREA_CENTERS.quarry[1]) < 38.5) continue;
      if (Math.hypot(x - AREA_CENTERS.burlington[0], z - AREA_CENTERS.burlington[1]) < 19.5) continue;
      grass.push({ x, y: getTerrainHeight(x, z) - 0.04, z, s: 0.78 + rng() * 0.75, ry: rng() * Math.PI * 2 });
    }

    for (let i = 0; i < 130; i++) {
      const ang = rng() * Math.PI * 2;
      const rad = 18.5 + rng() * 72;
      const x = Math.cos(ang) * rad;
      const z = Math.sin(ang) * rad;
      if (isClearZone(x, z)) continue;
      bush.push({ x, y: getTerrainHeight(x, z) - 0.05, z, s: 0.8 + rng() * 0.55, ry: rng() * Math.PI * 2 });
    }

    return { greenTrees: green, blossomTrees: blossom, pineTrees: pines, grassTufts: grass, bushes: bush };
  }, []);

  const grassARef = useRef<THREE.InstancedMesh>(null);
  const grassBRef = useRef<THREE.InstancedMesh>(null);
  const bushARef = useRef<THREE.InstancedMesh>(null);
  const bushBRef = useRef<THREE.InstancedMesh>(null);

  useLayoutEffect(() => {
    const dummy = new THREE.Object3D();

    grassTufts.forEach((g, i) => {
      dummy.position.set(g.x, g.y + 0.3 * g.s, g.z);
      dummy.rotation.set(0, g.ry, 0);
      dummy.scale.set(0.82 * g.s, 0.65 * g.s, 0.82 * g.s);
      dummy.updateMatrix();
      grassARef.current?.setMatrixAt(i, dummy.matrix);
      dummy.rotation.set(0, g.ry + Math.PI / 2, 0);
      dummy.updateMatrix();
      grassBRef.current?.setMatrixAt(i, dummy.matrix);
    });

    bushes.forEach((b, i) => {
      dummy.position.set(b.x, b.y + 0.65 * b.s, b.z);
      dummy.rotation.set(0, b.ry, 0);
      dummy.scale.setScalar(1.75 * b.s);
      dummy.updateMatrix();
      bushARef.current?.setMatrixAt(i, dummy.matrix);
      dummy.rotation.set(0, b.ry + Math.PI / 2, 0);
      dummy.updateMatrix();
      bushBRef.current?.setMatrixAt(i, dummy.matrix);
    });

    [grassARef, grassBRef, bushARef, bushBRef].forEach((r) => {
      if (r.current) r.current.instanceMatrix.needsUpdate = true;
    });
  }, [grassTufts, bushes]);

  return (
    <group>
      <BroadleafForest trees={greenTrees} barkTex={barkTex} barkTint="#8b694c" leafTex={greenLeafTex} />
      <BroadleafForest trees={blossomTrees} barkTex={barkTex} barkTint="#75523d" leafTex={blossomLeafTex} />
      <PineForest trees={pineTrees} barkTex={barkTex} pineTex={pineTex} />

      <instancedMesh ref={grassARef} args={[undefined, undefined, grassTufts.length]} receiveShadow>
        <planeGeometry args={[1, 1]} />
        <meshStandardMaterial map={grassTex} alphaTest={0.35} side={THREE.DoubleSide} roughness={0.92} />
      </instancedMesh>
      <instancedMesh ref={grassBRef} args={[undefined, undefined, grassTufts.length]} receiveShadow>
        <planeGeometry args={[1, 1]} />
        <meshStandardMaterial map={grassTex} alphaTest={0.35} side={THREE.DoubleSide} roughness={0.92} />
      </instancedMesh>

      <instancedMesh ref={bushARef} args={[undefined, undefined, bushes.length]} castShadow receiveShadow>
        <planeGeometry args={[1, 1]} />
        <meshStandardMaterial map={greenLeafTex} alphaTest={0.4} side={THREE.DoubleSide} roughness={0.86} />
      </instancedMesh>
      <instancedMesh ref={bushBRef} args={[undefined, undefined, bushes.length]} castShadow receiveShadow>
        <planeGeometry args={[1, 1]} />
        <meshStandardMaterial map={greenLeafTex} alphaTest={0.4} side={THREE.DoubleSide} roughness={0.86} />
      </instancedMesh>

      <GroundedRocks />
    </group>
  );
}
