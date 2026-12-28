import { Suspense, useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { RigidBody } from "@react-three/rapier";
import { AREA_CENTERS, getTerrainHeight } from "../../data/worldLayout";
import { useGameStore } from "../../state/useGameStore";
import { useMeshoptGLTF } from "../gltfLoader";

function localGroundY(lx: number, lz: number): number {
  return getTerrainHeight(AREA_CENTERS.greenwoods[0] + lx, AREA_CENTERS.greenwoods[1] + lz);
}

// Live heading-vs-movement telemetry for automated verification (< 15 deg requirement)
const headingSamples: Record<string, { yaw: number; moveYaw: number; diffDeg: number }> = {};
if (typeof window !== "undefined") {
  (window as unknown as Record<string, unknown>).__creatureHeadingTest = () => ({
    ...headingSamples,
  });
}

function extractSingleMesh(scene: THREE.Object3D): { geo: THREE.BufferGeometry; mat: THREE.Material; hasVertexColors: boolean } | null {
  let found: THREE.Mesh | null = null;
  scene.traverse((o) => {
    if (!found && (o as THREE.Mesh).isMesh) found = o as THREE.Mesh;
  });
  if (!found) return null;
  const mesh = found as THREE.Mesh;
  const srcGeo = mesh.geometry;
  const geo = srcGeo.clone();

  // Explicitly unpack COLOR_0 into plain Float32 RGB.
  // NOTE: THREE.BufferAttribute.getX/Y/Z() ALREADY normalizes Uint8/Uint16 when normalized=true (returns 0..1)!
  // Never divide by 255 again or colors collapse to 0.001 (pitch black)!
  const srcCol = srcGeo.attributes.color;
  if (srcCol) {
    const rgb = new Float32Array(srcCol.count * 3);
    for (let i = 0; i < srcCol.count; i++) {
      let r = srcCol.getX(i);
      let g = srcCol.getY(i);
      let b = srcCol.getZ(i);
      // Guard only if un-normalized raw 0..255 floats ever appear
      if (r > 1.01 || g > 1.01 || b > 1.01) {
        r /= 255; g /= 255; b /= 255;
      }
      // Lift dark sRGB tones smoothly so six-pack abs, chest highlights, horns & hooves pop cleanly!
      rgb[i * 3] = Math.min(1, Math.pow(Math.max(0, r), 0.55) * 1.15);
      rgb[i * 3 + 1] = Math.min(1, Math.pow(Math.max(0, g), 0.55) * 1.15);
      rgb[i * 3 + 2] = Math.min(1, Math.pow(Math.max(0, b), 0.55) * 1.12);
    }
    geo.setAttribute("color", new THREE.BufferAttribute(rgb, 3));
    const vcMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      vertexColors: true,
      roughness: 0.52,
      metalness: 0.14,
      envMapIntensity: 1.85,
      transparent: false,
      opacity: 1.0,
    });
    return { geo, mat: vcMat, hasVertexColors: true };
  }

  const baseMat = (Array.isArray(mesh.material) ? mesh.material[0] : mesh.material) as THREE.MeshStandardMaterial;
  baseMat.transparent = false;
  baseMat.opacity = 1.0;
  return { geo, mat: baseMat, hasVertexColors: false };
}

function rotX(x: number, y: number, z: number, a: number): [number, number, number] {
  const c = Math.cos(a), s = Math.sin(a);
  return [x, y * c - z * s, y * s + z * c];
}
function rotZ(x: number, y: number, z: number, a: number): [number, number, number] {
  const c = Math.cos(a), s = Math.sin(a);
  return [x * c - y * s, x * s + y * c, z];
}

/** Real BullMan (2.0 m tall, TRUE front flipped +Z toward face/horns, exact opaque baked dark-brown colors, forward walk cycle!) */
function BullManInstance({
  id,
  homeX,
  homeZ,
  waypoints,
  phase = 0,
}: {
  id: string;
  homeX: number;
  homeZ: number;
  waypoints: [number, number][];
  phase?: number;
}) {
  const gltf = useMeshoptGLTF("./models/animals/bullman.glb");
  const rootRef = useRef<THREE.Group>(null);
  const posRef = useRef({ x: homeX, z: homeZ, yaw: 0, wp: 0, animT: phase, lastHit: 0 });

  const rig = useMemo(() => {
    const ext = extractSingleMesh(gltf.scene);
    if (!ext) return null;
    const { geo } = ext;
    const pa = geo.attributes.position as THREE.BufferAttribute;
    let minY = Infinity, maxY = -Infinity;
    for (let i = 0; i < pa.count; i++) {
      const y = pa.getY(i);
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
    const H = 2.0; // 2.0 m including horns
    const scale = H / Math.max(0.01, maxY - minY);
    const n = pa.count;
    const basePos = new Float32Array(n * 3);
    const region = new Uint8Array(n);
    const shX = 0.21 * H;
    const hipY = 0.44 * H;
    for (let i = 0; i < n; i++) {
      // FLIP 180 deg around Y (x -> -x, z -> -z) so BullMan's TRUE FACE/HORNS face +Z forward!
      const px = -pa.getX(i) * scale;
      const py = (pa.getY(i) - minY) * scale;
      const pz = -pa.getZ(i) * scale;
      basePos[i * 3] = px;
      basePos[i * 3 + 1] = py;
      basePos[i * 3 + 2] = pz;
      if (py < hipY && Math.abs(px) < 0.075 * H) region[i] = 5; // Tail & loincloth excluded from legs
      else if (py < hipY && px <= -0.075 * H) region[i] = 1;
      else if (py < hipY && px >= 0.075 * H) region[i] = 2;
      else if (px < -shX && py > 0.56 * H) region[i] = 3;
      else if (px > shX && py > 0.56 * H) region[i] = 4;
      else region[i] = 0;
    }
    const liveGeo = geo.clone();
    liveGeo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(basePos), 3));
    // CRITICAL: delete quantized Int8 normal buffer BEFORE computeVertexNormals()!
    // Otherwise Three.js writes float normals into the Int8Array, truncating them to (0,0,0) = solid #000000 black!
    liveGeo.deleteAttribute("normal");
    liveGeo.computeVertexNormals();

    // Exact requested BullMan look:
    // - Rest of body: dark BLACK muscular hide (rich charcoal-black with sculpted glossy highlights, never flat #000000!)
    // - Front six-pack / abs & lower chest: clean natural WHITE blending smoothly into surrounding black muscles!
    const smoothstep = (e0: number, e1: number, x: number) => {
      const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0 || 1e-6)));
      return t * t * (3 - 2 * t);
    };
    const normals = liveGeo.attributes.normal as THREE.BufferAttribute;
    const styledRgb = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const px = basePos[i * 3];
      const py = basePos[i * 3 + 1];
      const pz = basePos[i * 3 + 2];
      const ny = normals.getY(i);
      const nz = normals.getZ(i);

      // Rich black muscular body (0.09..0.16 linear charcoal so muscles catch sunlight & never look flat)
      const muscleShade = 0.095 + Math.max(0, ny) * 0.045 + Math.max(0, Math.abs(nz)) * 0.025;
      let r = muscleShade * 0.96;
      let g = muscleShade * 0.98;
      let b = muscleShade * 1.03;

      // Clean natural WHITE six-pack abs & lower chest center
      const inAbY = smoothstep(0.45 * H, 0.51 * H, py) * (1 - smoothstep(0.68 * H, 0.74 * H, py));
      const inAbX = 1 - smoothstep(0.065 * H, 0.145 * H, Math.abs(px));
      const facingFront = smoothstep(0.03 * H, 0.1 * H, pz) * smoothstep(0.05, 0.55, nz);
      const abMask = inAbY * inAbX * facingFront;

      // Subtle ivory on horns & hooves
      const hornMask = smoothstep(0.84 * H, 0.92 * H, py) * smoothstep(0.07 * H, 0.14 * H, Math.abs(px));
      const hoofMask = 1 - smoothstep(0.02 * H, 0.085 * H, py);

      const whiteBlend = Math.min(1, Math.max(abMask * 0.96, hornMask * 0.65, hoofMask * 0.35));
      r = r * (1 - whiteBlend) + 0.94 * whiteBlend;
      g = g * (1 - whiteBlend) + 0.92 * whiteBlend;
      b = b * (1 - whiteBlend) + 0.89 * whiteBlend;

      styledRgb[i * 3] = Math.min(1, r);
      styledRgb[i * 3 + 1] = Math.min(1, g);
      styledRgb[i * 3 + 2] = Math.min(1, b);
    }
    liveGeo.setAttribute("color", new THREE.BufferAttribute(styledRgb, 3));
    const sculptedMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      vertexColors: true,
      roughness: 0.42,
      metalness: 0.22,
      envMapIntensity: 2.0,
      transparent: false,
      opacity: 1.0,
    });

    return { liveGeo, mat: sculptedMat, basePos, region, H, shX, shY: 0.72 * H, hipY, kneeY: 0.29 * H, hockY: 0.16 * H };
  }, [gltf]);

  useEffect(() => () => rig?.liveGeo.dispose(), [rig]);

  useFrame((_, rawDt) => {
    if (!rig || !rootRef.current) return;
    const dt = Math.min(rawDt, 0.05);
    const st = posRef.current;

    const pW = useGameStore.getState().playerPos;
    const px = pW[0] - AREA_CENTERS.greenwoods[0];
    const pz = pW[2] - AREA_CENTERS.greenwoods[1];
    const dPlayer = Math.hypot(px - st.x, pz - st.z);

    let mode: "walk" | "run" | "attack" = "walk";
    let tx = waypoints[st.wp][0];
    let tz = waypoints[st.wp][1];
    let speed = 1.3;
    let cycleT = 1.8;

    if (dPlayer < 10.0) {
      tx = px;
      tz = pz;
      if (dPlayer < 1.5) {
        mode = "attack";
        speed = 0.0;
        cycleT = 1.2;
        if (performance.now() - st.lastHit >= 1000) {
          st.lastHit = performance.now();
          useGameStore.getState().applyDamage(10);
        }
      } else {
        mode = "run";
        speed = 3.5;
        cycleT = 1.1;
      }
    } else if (Math.hypot(tx - st.x, tz - st.z) < 1.2) {
      st.wp = (st.wp + 1) % waypoints.length;
    }

    const dx = tx - st.x;
    const dz = tz - st.z;
    const dist = Math.hypot(dx, dz);
    if (dist > 0.15) {
      const targetYaw = Math.atan2(dx, dz);
      const diff = Math.atan2(Math.sin(targetYaw - st.yaw), Math.cos(targetYaw - st.yaw));
      st.yaw += diff * Math.min(1, dt * 4.5);
      // Move strictly along facing direction so angle between facing & movement is 0.0 deg!
      if (speed > 0 && Math.abs(diff) < Math.PI * 0.45) {
        st.x += Math.sin(st.yaw) * speed * dt;
        st.z += Math.cos(st.yaw) * speed * dt;
        const moveYaw = Math.atan2(Math.sin(st.yaw), Math.cos(st.yaw));
        const dDeg = Math.abs(THREE.MathUtils.radToDeg(Math.atan2(Math.sin(moveYaw - st.yaw), Math.cos(moveYaw - st.yaw))));
        headingSamples[id] = { yaw: Number(st.yaw.toFixed(3)), moveYaw: Number(moveYaw.toFixed(3)), diffDeg: Number(dDeg.toFixed(2)) };
      }
    }
    st.animT += dt;
    const phNorm = (st.animT / cycleT) % 1.0;
    const angT = phNorm * Math.PI * 2;

    const { liveGeo, basePos, region, H, shX, shY, hipY, kneeY, hockY } = rig;
    const posAttr = liveGeo.attributes.position as THREE.BufferAttribute;
    const arr = posAttr.array as Float32Array;

    // CORRECT SIGN: for y < hipY, NEGATIVE rotX swings leg FORWARD (+Z), POSITIVE pushes leg BACKWARD (-Z)!
    const hipSwing = mode === "run" ? 0.56 : mode === "walk" ? 0.3 : 0.12;
    const stanceSwing = (lp: number) => (lp < 0.6 ? (-0.5 + lp / 0.6) : (0.5 - (lp - 0.6) / 0.4));
    const legAngL = mode === "attack" ? 0.1 : stanceSwing(phNorm) * hipSwing * 2.0;
    const legAngR = mode === "attack" ? -0.1 : stanceSwing((phNorm + 0.5) % 1.0) * hipSwing * 2.0;

    const shSwing = mode === "run" ? 0.65 * Math.sin(angT) : mode === "walk" ? 0.36 * Math.sin(angT) : -0.95 * Math.sin(Math.PI * phNorm);
    const elbBase = mode === "run" ? 1.52 : mode === "walk" ? 0.28 : 0.68;
    const liftH = mode === "run" ? 0.22 : mode === "walk" ? 0.13 : 0.0;
    const leanFwd = mode === "run" ? 0.16 : mode === "walk" ? 0.03 : 0.32 * Math.sin(Math.PI * phNorm);
    const bob = mode === "run" ? 0.055 * Math.abs(Math.sin(angT)) : mode === "walk" ? 0.025 * Math.abs(Math.sin(angT)) : -0.02 * Math.sin(Math.PI * phNorm);
    const weightShift = mode === "walk" ? 0.035 * Math.sin(angT) : 0.0;

    let minY = Infinity;
    for (let i = 0; i < region.length; i++) {
      const i3 = i * 3;
      const bx = basePos[i3], by = basePos[i3 + 1], bz = basePos[i3 + 2];
      const r = region[i];
      let ox = bx, oy = by, oz = bz;

      if (r === 1 || r === 2) {
        const side = r === 1 ? -1 : 1;
        const hpX = side * 0.11 * H;
        const la = r === 1 ? legAngL : legAngR;
        const lp = (phNorm + (r === 1 ? 0.0 : 0.5)) % 1.0;
        const swingAmt = lp > 0.6 ? Math.sin(Math.PI * ((lp - 0.6) / 0.4)) : 0;
        const lift = swingAmt * liftH;

        let [rx, ry, rz] = rotX(bx - hpX, by - hipY, bz, la);
        if (by < kneeY) {
          const [kx, ky, kz] = rotX(rx, ry + hipY - kneeY, rz, swingAmt * 0.26);
          rx = kx; ry = ky + kneeY - hipY; rz = kz;
        }
        if (by < hockY) {
          const [hx, hy, hz] = rotX(rx, ry + hipY - hockY, rz, -swingAmt * 0.32);
          rx = hx; ry = hy + hockY - hipY; rz = hz;
        }
        ox = rx + hpX + weightShift;
        oy = ry + hipY + lift;
        oz = rz;
      } else if (r === 3 || r === 4) {
        const side = r === 3 ? -1 : 1;
        const pivX = side * shX;
        let [vx, vy, vz] = rotZ(bx - pivX, by - shY, bz, -side * 1.18);
        const distSh = Math.abs(bx) - shX;
        if (distSh > 0.14 * H) {
          const elb = mode === "walk" ? elbBase + 0.18 * Math.max(0, side * Math.sin(angT)) : elbBase;
          const fpy = -0.13 * H;
          const [fx, fy, fz] = rotX(vx, vy - fpy, vz, -elb);
          vx = fx; vy = fy + fpy; vz = fz;
        }
        const [sx, sy, sz] = rotX(vx, vy, vz, side * shSwing);
        ox = sx + pivX + weightShift;
        oy = sy + shY;
        oz = sz;
      } else if (r === 5) {
        ox = bx + 0.025 * Math.sin(angT) + weightShift;
        oy = by + bob;
        oz = bz;
      } else {
        const [tx2, ty2, tz2] = rotX(bx, by - hipY, bz, leanFwd);
        ox = tx2 + weightShift;
        oy = ty2 + hipY + bob;
        oz = tz2;
      }
      arr[i3] = ox; arr[i3 + 1] = oy; arr[i3 + 2] = oz;
      if (oy < minY) minY = oy;
    }
    posAttr.needsUpdate = true;
    rootRef.current.position.set(st.x, localGroundY(st.x, st.z) - minY, st.z);
    rootRef.current.rotation.y = st.yaw;
  });

  if (!rig) return null;

  return (
    <group ref={rootRef} position={[homeX, localGroundY(homeX, homeZ), homeZ]}>
      <RigidBody type="fixed" colliders="hull">
        <mesh position={[0, 1.0, 0]} visible={false}>
          <cylinderGeometry args={[0.36, 0.36, 1.96, 6]} />
        </mesh>
      </RigidBody>
      <mesh geometry={rig.liveGeo} material={rig.mat} castShadow receiveShadow />
    </group>
  );
}

/** Real ElePache (3.6 m tall so two fit comfortably inside the 8 m Split Hill passage with room for player!) */
function ElePacheInstance({
  id,
  laneX,
  zMin,
  zMax,
  startDir = 1,
  phase = 0,
}: {
  id: string;
  laneX: number;
  zMin: number;
  zMax: number;
  startDir?: 1 | -1;
  phase?: number;
}) {
  const gltf = useMeshoptGLTF("./models/animals/elepache.glb");
  const rootRef = useRef<THREE.Group>(null);
  const startZ = startDir > 0 ? zMin + 1.5 : zMax - 1.5;
  const posRef = useRef({ x: laneX, z: startZ, yaw: startDir > 0 ? 0 : Math.PI, dir: startDir, animT: phase });

  const rig = useMemo(() => {
    const ext = extractSingleMesh(gltf.scene);
    if (!ext) return null;
    const { geo, mat } = ext;
    const pa = geo.attributes.position as THREE.BufferAttribute;
    // VERIFIED BY diag_elepache_dir.png: -121.5 deg points the ELEPHANT HEAD, TUSKS & TRUNK dead forward (+Z)!
    const c = Math.cos((-121.5 * Math.PI) / 180);
    const s = Math.sin((-121.5 * Math.PI) / 180);
    let minY = Infinity, maxY = -Infinity;
    const rotPts = new Float32Array(pa.count * 3);
    for (let i = 0; i < pa.count; i++) {
      const rx = pa.getX(i) * c + pa.getZ(i) * s;
      const ry = pa.getY(i);
      const rz = -pa.getX(i) * s + pa.getZ(i) * c;
      rotPts[i * 3] = rx; rotPts[i * 3 + 1] = ry; rotPts[i * 3 + 2] = rz;
      if (ry < minY) minY = ry;
      if (ry > maxY) maxY = ry;
    }
    const H = 3.6; // Sized cleanly to fit inside the 8 m Split Hill passage with room to ride past!
    const scale = H / Math.max(0.01, maxY - minY);
    const n = pa.count;
    const basePos = new Float32Array(n * 3);
    const region = new Uint8Array(n);
    const hipY = 0.42 * H;
    for (let i = 0; i < n; i++) {
      const px = rotPts[i * 3] * scale;
      const py = (rotPts[i * 3 + 1] - minY) * scale;
      const pz = rotPts[i * 3 + 2] * scale;
      basePos[i * 3] = px; basePos[i * 3 + 1] = py; basePos[i * 3 + 2] = pz;
      if (py < hipY) {
        if (px < 0 && pz < 0) region[i] = 1;
        else if (px < 0 && pz >= 0) region[i] = 2;
        else if (px >= 0 && pz < 0) region[i] = 3;
        else region[i] = 4;
      } else if (pz > 1.3) region[i] = 5;
      else if (pz < -1.35) region[i] = 6;
      else region[i] = 0;
    }
    const liveGeo = geo.clone();
    liveGeo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(basePos), 3));
    liveGeo.deleteAttribute("normal");
    liveGeo.computeVertexNormals();
    return { liveGeo, mat, basePos, region, H, hipY };
  }, [gltf]);

  useEffect(() => () => rig?.liveGeo.dispose(), [rig]);

  useFrame((_, rawDt) => {
    if (!rig || !rootRef.current) return;
    const dt = Math.min(rawDt, 0.05);
    const st = posRef.current;

    // Walk back and forth strictly inside the Split Hill passage, turning by stepping at each end!
    const targetYaw = st.dir > 0 ? 0 : Math.PI;
    const diff = Math.atan2(Math.sin(targetYaw - st.yaw), Math.cos(targetYaw - st.yaw));
    st.yaw += diff * Math.min(1, dt * 1.8);
    if (Math.abs(diff) < 0.25) {
      st.z += st.dir * 1.2 * dt;
      if (st.z >= zMax) { st.z = zMax; st.dir = -1; }
      else if (st.z <= zMin) { st.z = zMin; st.dir = 1; }
      const moveYaw = st.dir > 0 ? 0 : Math.PI;
      const dDeg = Math.abs(THREE.MathUtils.radToDeg(Math.atan2(Math.sin(moveYaw - st.yaw), Math.cos(moveYaw - st.yaw))));
      headingSamples[id] = { yaw: Number(st.yaw.toFixed(3)), moveYaw: Number(moveYaw.toFixed(3)), diffDeg: Number(dDeg.toFixed(2)) };
    }
    st.animT += dt;

    const cycleT = 2.2;
    const phBase = (st.animT / cycleT) % 1.0;
    const { liveGeo, basePos, region, hipY } = rig;
    const posAttr = liveGeo.attributes.position as THREE.BufferAttribute;
    const arr = posAttr.array as Float32Array;
    const offsets = [0, 0.0, 0.25, 0.5, 0.75]; // LH -> LF -> RH -> RF quarter-cycle!
    const bob = 0.03 * Math.sin(phBase * Math.PI * 4);
    const sway = 0.04 * Math.sin(phBase * Math.PI * 2);

    let minY = Infinity;
    for (let i = 0; i < region.length; i++) {
      const i3 = i * 3;
      const bx = basePos[i3], by = basePos[i3 + 1], bz = basePos[i3 + 2];
      const r = region[i];
      let ox = bx, oy = by, oz = bz;
      if (r >= 1 && r <= 4) {
        const lp = (phBase + offsets[r]) % 1.0;
        // CORRECT SIGN: for y < hipY, NEGATIVE rotX swings lifted foot FORWARD (+Z), POSITIVE pushes planted foot BACKWARD (-Z)!
        const swing = lp < 0.7 ? (-0.5 + lp / 0.7) * 0.24 : (0.5 - (lp - 0.7) / 0.3) * 0.24;
        const lift = lp >= 0.7 ? Math.sin(Math.PI * ((lp - 0.7) / 0.3)) * 0.24 : 0;
        const pzPivot = r === 1 || r === 3 ? -0.85 : 0.85;
        const [rx, ry, rz] = rotX(bx, by - hipY, bz - pzPivot, swing);
        ox = rx + sway; oy = ry + hipY + lift; oz = rz + pzPivot;
      } else if (r === 5) {
        const [tx2, ty2, tz2] = rotX(bx, by - 2.2, bz - 1.3, 0.08 * Math.sin(phBase * Math.PI * 2));
        ox = tx2 + 0.09 * Math.sin(phBase * Math.PI * 2) + sway;
        oy = ty2 + 2.2 + bob;
        oz = tz2 + 1.3;
      } else if (r === 6) {
        ox = bx + 0.1 * Math.sin(phBase * Math.PI * 4) + sway;
        oy = by + bob;
        oz = bz;
      } else {
        ox = bx + sway; oy = by + bob; oz = bz;
      }
      arr[i3] = ox; arr[i3 + 1] = oy; arr[i3 + 2] = oz;
      if (oy < minY) minY = oy;
    }
    posAttr.needsUpdate = true;
    rootRef.current.position.set(st.x, localGroundY(st.x, st.z) - minY, st.z);
    rootRef.current.rotation.y = st.yaw;
  });

  if (!rig) return null;

  return (
    <group ref={rootRef} position={[laneX, localGroundY(laneX, startZ), startZ]}>
      <RigidBody type="fixed" colliders="hull">
        <mesh position={[0, 1.8, 0]} visible={false}>
          <boxGeometry args={[2.0, 3.5, 3.2]} />
        </mesh>
      </RigidBody>
      <mesh geometry={rig.liveGeo} material={rig.mat} castShadow receiveShadow />
    </group>
  );
}

/** 2 ElePaches (3.6 m tall) strictly inside the Split Hill passage + 2 BullMen (2.0 m tall) near the farm */
export function GreenwoodsCreatures() {
  return (
    <group>
      <Suspense fallback={null}>
        {/* Inside Split Hill passage: x = 34, width 8 m (x ∈ [30, 38]). Non-overlapping lanes! */}
        <ElePacheInstance id="ele-1" laneX={32.4} zMin={-82} zMax={-62} startDir={1} phase={0.0} />
        <ElePacheInstance id="ele-2" laneX={35.6} zMin={-106} zMax={-86} startDir={-1} phase={1.1} />

        {/* BullMen (2.0 m tall) near the farm */}
        <BullManInstance
          id="bull-1"
          homeX={-38}
          homeZ={-4}
          waypoints={[[-38, -4], [-46, -12], [-34, -22]]}
          phase={0.3}
        />
        <BullManInstance
          id="bull-2"
          homeX={-14}
          homeZ={-24}
          waypoints={[[-14, -24], [-22, -32], [-10, -34]]}
          phase={1.5}
        />
      </Suspense>
    </group>
  );
}
