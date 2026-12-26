import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { RigidBody, CuboidCollider } from "@react-three/rapier";
import { getTerrainHeight, getTrailCenterX } from "../../data/worldLayout";
import { useGameStore } from "../../state/useGameStore";
import { useOptimizedGLTF } from "../loaders/gltfLoaders";
import { assetUrl } from "../../utils/assetUrl";

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

interface InstanceTransform {
  pos: [number, number, number];
  rot: [number, number, number];
  scale: [number, number, number];
}

function InstancedGLB({
  url,
  instances,
  windAmp = 0,
  alphaCutoff = 0.22,
  tintHex,
  castShadow = true,
  receiveShadow = true,
  camCollider = false,
}: {
  url: string;
  instances: InstanceTransform[];
  windAmp?: number;
  alphaCutoff?: number;
  tintHex?: string;
  castShadow?: boolean;
  receiveShadow?: boolean;
  camCollider?: boolean;
}) {
  const gltf = useOptimizedGLTF(url);
  const meshRefs = useRef<THREE.InstancedMesh[]>([]);
  const windUniform = useMemo(() => ({ value: 0 }), []);

  const subMeshes = useMemo(() => {
    if (!gltf) return [];
    const list: { geometry: THREE.BufferGeometry; material: THREE.Material; matrix: THREE.Matrix4 }[] = [];
    gltf.scene.updateMatrixWorld(true);
    gltf.scene.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const m = obj as THREE.Mesh;
        const baseMat = Array.isArray(m.material) ? m.material[0] : m.material;
        const mat = baseMat.clone();
        if (mat instanceof THREE.MeshStandardMaterial) {
          if (mat.transparent || mat.alphaTest > 0) {
            mat.transparent = false;
            mat.alphaTest = alphaCutoff;
            mat.side = THREE.DoubleSide;
          }
          if (tintHex) {
            mat.color.multiply(new THREE.Color(tintHex));
          }
          if (windAmp > 0) {
            mat.customProgramCacheKey = () => `gw-wind-${windAmp.toFixed(2)}`;
            mat.onBeforeCompile = (shader) => {
              shader.uniforms.uWindTime = windUniform;
              shader.uniforms.uWindAmp = { value: windAmp };
              shader.vertexShader = shader.vertexShader
                .replace(
                  "#include <common>",
                  `#include <common>
                   uniform float uWindTime;
                   uniform float uWindAmp;`,
                )
                .replace(
                  "#include <begin_vertex>",
                  `#include <begin_vertex>
                   vec4 instWp = modelMatrix * instanceMatrix * vec4(transformed, 1.0);
                   float swayMask = smoothstep(0.05, 0.9, max(0.0, transformed.y));
                   float gust = sin(uWindTime * 1.9 + instWp.x * 0.42 + instWp.z * 0.37) * 0.7
                              + cos(uWindTime * 3.1 + instWp.x * 0.9) * 0.3;
                   transformed.x += gust * uWindAmp * swayMask;
                   transformed.z += gust * uWindAmp * 0.55 * swayMask;`,
                );
            };
          }
        }
        list.push({
          geometry: m.geometry,
          material: mat,
          matrix: m.matrixWorld.clone(),
        });
      }
    });
    return list;
  }, [gltf, windAmp, alphaCutoff, windUniform]);

  useEffect(() => {
    if (!subMeshes.length || !instances.length) return;
    const dummy = new THREE.Object3D();
    const finalMat = new THREE.Matrix4();

    subMeshes.forEach((sub, sIdx) => {
      const im = meshRefs.current[sIdx];
      if (!im) return;
      for (let i = 0; i < instances.length; i++) {
        const t = instances[i];
        dummy.position.set(t.pos[0], t.pos[1], t.pos[2]);
        dummy.rotation.set(t.rot[0], t.rot[1], t.rot[2]);
        dummy.scale.set(t.scale[0], t.scale[1], t.scale[2]);
        dummy.updateMatrix();
        finalMat.multiplyMatrices(dummy.matrix, sub.matrix);
        im.setMatrixAt(i, finalMat);
      }
      im.instanceMatrix.needsUpdate = true;
      im.computeBoundingSphere();
    });
  }, [subMeshes, instances]);

  useEffect(() => {
    return () => {
      subMeshes.forEach((s) => s.material.dispose());
    };
  }, [subMeshes]);

  useFrame(({ clock }) => {
    if (windAmp > 0) {
      windUniform.value = clock.elapsedTime;
    }
  });

  if (!subMeshes.length || !instances.length) return null;

  return (
    <>
      {subMeshes.map((sub, idx) => (
        <instancedMesh
          key={idx}
          ref={(el) => {
            if (el) meshRefs.current[idx] = el;
          }}
          args={[sub.geometry, sub.material, instances.length]}
          castShadow={castShadow}
          receiveShadow={receiveShadow}
          userData={camCollider ? { camCollider: true } : undefined}
        />
      ))}
    </>
  );
}

export function GreenwoodsFoliage() {
  const quality = useGameStore((s) => s.quality);
  const densityScale = quality === "high" ? 1.0 : quality === "medium" ? 0.8 : 0.5;

  const mountainGltf = useOptimizedGLTF(assetUrl("models/greenwoods/mountainside.glb"));

  const placements = useMemo(() => {
    const rand = mulberry32(4219);
    // Keep Radio Station pad + approach front corridor clear
    const isNearPad = (x: number, z: number) => Math.hypot(x - 6.5, z + 142) < 6.4;
    const onTrail = (x: number, z: number) => Math.abs(x - getTrailCenterX(z)) < 2.1;

    const isSteep = (x: number, z: number) =>
      Math.abs(getTerrainHeight(x + 0.6, z) - getTerrainHeight(x - 0.6, z)) > 0.32 ||
      Math.abs(getTerrainHeight(x, z + 0.6) - getTerrainHeight(x, z - 0.6)) > 0.32;

    // 1. Dense waist-high grass clumps along trail verges and glade (greenwoods-1)
    const grassA: InstanceTransform[] = [];
    const grassB: InstanceTransform[] = [];
    const grassTotal = Math.round(2200 * densityScale);
    for (let i = 0; i < grassTotal; i++) {
      const z = -104 - rand() * 78;
      const trailX = getTrailCenterX(z);
      const nearTrailBias = rand() < 0.8;
      const x = nearTrailBias
        ? trailX + (rand() < 0.5 ? -1 : 1) * (1.75 + Math.pow(rand(), 1.25) * 7.8)
        : (rand() - 0.5) * 68;
      if (onTrail(x, z) || isNearPad(x, z) || x < -14.2 || isSteep(x, z)) continue;
      const y = getTerrainHeight(x, z) - 0.05;
      if (i % 2 === 0) {
        const s = 3.6 + rand() * 2.4;
        grassA.push({
          pos: [x, y, z],
          rot: [(rand() - 0.5) * 0.1, rand() * Math.PI * 2, (rand() - 0.5) * 0.1],
          scale: [s, s * (0.95 + rand() * 0.4), s],
        });
      } else {
        const s = 3.2 + rand() * 2.2;
        grassB.push({
          pos: [x, y, z],
          rot: [(rand() - 0.5) * 0.12, rand() * Math.PI * 2, (rand() - 0.5) * 0.12],
          scale: [s, s * (0.95 + rand() * 0.4), s],
        });
      }
    }

    // 2. Ferns & Shrubs
    const ferns: InstanceTransform[] = [];
    const shrubsA: InstanceTransform[] = [];
    const shrubsB: InstanceTransform[] = [];
    for (let i = 0; i < Math.round(260 * densityScale); i++) {
      const z = -104 - rand() * 74;
      const x = (rand() - 0.5) * 58;
      if (onTrail(x, z) || isNearPad(x, z) || x < -14) continue;
      const y = getTerrainHeight(x, z) - 0.06;
      const s = 1.45 + rand() * 1.3;
      ferns.push({ pos: [x, y, z], rot: [0, rand() * Math.PI * 2, 0], scale: [s, s, s] });
    }
    for (let i = 0; i < Math.round(130 * densityScale); i++) {
      const z = -104 - rand() * 74;
      const x = (rand() - 0.5) * 62;
      if (onTrail(x, z) || isNearPad(x, z) || x < -13) continue;
      const y = getTerrainHeight(x, z) - 0.08;
      const s = 1.15 + rand() * 1.1;
      const item: InstanceTransform = { pos: [x, y, z], rot: [0, rand() * Math.PI * 2, 0], scale: [s, s, s] };
      if (i % 2 === 0) shrubsA.push(item);
      else shrubsB.push(item);
    }

    // 3. Conifers: 4 variants forming tall 8m–16m forest canopy & dense horizon treeline
    const firs: InstanceTransform[] = [];
    const pineA: InstanceTransform[] = [];
    const pineB: InstanceTransform[] = [];
    const pineC: InstanceTransform[] = [];
    const distToCorridor = (px: number, pz: number) => {
      const ax = -6.6, az = -125.0, bx = 6.5, bz = -142.0;
      const dx = bx - ax, dz = bz - az;
      const t = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / (dx * dx + dz * dz)));
      return Math.hypot(px - (ax + t * dx), pz - (az + t * dz));
    };

    for (let i = 0; i < 185; i++) {
      const isHorizon = i >= 130;
      const z = isHorizon ? -174 - rand() * 24 : -102 - rand() * 88;
      const x = isHorizon ? (rand() - 0.5) * 105 : (rand() - 0.5) * 96;
      const trailX = getTrailCenterX(z);
      if (!isHorizon && (Math.abs(x - trailX) < 5.2 || Math.hypot(x - 6.5, z + 142) < 8.6)) continue;
      if (Math.hypot(x + 2.0, z + 118) < 6.5) continue; // Keep trailhead spawn clear
      if (!isHorizon && (Math.hypot(x + 6.6, z + 125.0) < 6.8 || distToCorridor(x, z) < 4.5)) continue;
      if (!isHorizon && x < -12 && x > -20 && z > -175) continue;
      const y = getTerrainHeight(x, z) - 0.25;
      const rotY = rand() * Math.PI * 2;
      const bucket = i % 4;
      if (bucket === 0) {
        const s = 0.85 + rand() * 0.45;
        firs.push({ pos: [x, y, z], rot: [0, rotY, 0], scale: [s, s, s] });
      } else {
        const s = 6.2 + rand() * 3.6;
        const item: InstanceTransform = { pos: [x, y, z], rot: [0, rotY, 0], scale: [s, s * (1.0 + rand() * 0.2), s] };
        if (bucket === 1) pineA.push(item);
        else if (bucket === 2) pineB.push(item);
        else pineC.push(item);
      }
    }

    // 4. Mossy Dark-Grey Cliff along right side of trail + grounded boulders
    const rockFace: InstanceTransform[] = [];
    const rockA: InstanceTransform[] = [];
    const rockB: InstanceTransform[] = [];
    const boulders: InstanceTransform[] = [];
    const rockColliders: { pos: [number, number, number]; args: [number, number, number] }[] = [];

    for (let i = 0; i < 18; i++) {
      const z = -106 - i * 4.2;
      if (z > -152 && z < -132) continue; // Keep Radio Station alcove clear
      const x = getTrailCenterX(z) + 8.6 + (i % 2) * 2.2;
      if (Math.hypot(x + 2.0, z + 118) < 7.5) continue; // Keep trailhead spawn clear
      const y = getTerrainHeight(x, z) - 0.55;
      const s = 1.35 + rand() * 0.7;
      rockFace.push({
        pos: [x, y, z],
        rot: [(rand() - 0.5) * 0.14, -Math.PI / 2 + (rand() - 0.5) * 0.45, (rand() - 0.5) * 0.1],
        scale: [s * 1.1, s * 1.25, s * 1.1],
      });
      rockColliders.push({ pos: [x, y + s * 1.3, z], args: [s * 1.35, s * 1.4, s * 1.35] });
    }

    for (let i = 0; i < 22; i++) {
      const z = -106 - rand() * 68;
      const trailX = getTrailCenterX(z);
      const side = rand() < 0.6 ? -1 : 1;
      const x = trailX + side * (4.6 + rand() * 14);
      if (Math.hypot(x - 6.5, z + 142) < 9.2 || Math.hypot(x + 2.0, z + 118) < 6.5 || Math.abs(x - trailX) < 4.2) continue;
      const y = getTerrainHeight(x, z) - 0.3;
      const s = 0.6 + rand() * 0.7;
      const item: InstanceTransform = {
        pos: [x, y, z],
        rot: [(rand() - 0.5) * 0.16, rand() * Math.PI * 2, (rand() - 0.5) * 0.16],
        scale: [s, s, s],
      };
      if (i % 3 === 0) rockA.push(item);
      else if (i % 3 === 1) rockB.push(item);
      else boulders.push(item);
      rockColliders.push({ pos: [x, y + s * 0.55, z], args: [s * 0.72, s * 0.68, s * 0.72] });
    }

    // Grounding rocks strictly along back/right edges of Radio Station (+X/+Z), leaving open SW front clear
    const stationEdgeAngles = [-0.25, 0.4, 1.05, 1.65];
    for (const a of stationEdgeAngles) {
      const rx = 6.5 + Math.cos(a) * 5.3;
      const rz = -142 + Math.sin(a) * 4.9;
      const ry = getTerrainHeight(rx, rz) - 0.32;
      rockA.push({
        pos: [rx, ry, rz],
        rot: [0, a + 0.5, 0],
        scale: [0.75, 0.7, 0.75],
      });
    }

    // 5. Fallen logs & stumps
    const logs: InstanceTransform[] = [
      {
        pos: [getTrailCenterX(-127) - 3.8, getTerrainHeight(getTrailCenterX(-127) - 3.8, -127) - 0.12, -127],
        rot: [0.05, 0.45, 0.04],
        scale: [1.1, 1.1, 1.1],
      },
      {
        pos: [getTrailCenterX(-153) - 4.6, getTerrainHeight(getTrailCenterX(-153) - 4.6, -153) - 0.12, -153],
        rot: [-0.04, -0.7, 0.05],
        scale: [1.25, 1.25, 1.25],
      },
    ];
    const stumps: InstanceTransform[] = [
      {
        pos: [getTrailCenterX(-122) + 3.4, getTerrainHeight(getTrailCenterX(-122) + 3.4, -122) - 0.08, -122],
        rot: [0, 1.2, 0],
        scale: [1.15, 1.15, 1.15],
      },
      {
        pos: [getTrailCenterX(-134) - 4.4, getTerrainHeight(getTrailCenterX(-134) - 4.4, -134) - 0.08, -134],
        rot: [0, 2.4, 0],
        scale: [1.0, 1.0, 1.0],
      },
    ];

    return { grassA, grassB, ferns, shrubsA, shrubsB, firs, pineA, pineB, pineC, rockFace, rockA, rockB, boulders, logs, stumps, rockColliders };
  }, [densityScale]);

  return (
    <group name="greenwoods-foliage-and-rocks">
      {/* Dense wind-swaying waist-high grass clumps */}
      <InstancedGLB url={assetUrl("models/greenwoods/grass_medium_01.glb")} instances={placements.grassA} windAmp={0.07} alphaCutoff={0.18} tintHex="#c9e07c" castShadow={false} />
      <InstancedGLB url={assetUrl("models/greenwoods/grass_medium_02.glb")} instances={placements.grassB} windAmp={0.06} alphaCutoff={0.18} tintHex="#cde885" castShadow={false} />

      {/* Ferns & Shrubs */}
      <InstancedGLB url={assetUrl("models/greenwoods/fern_02.glb")} instances={placements.ferns} windAmp={0.04} alphaCutoff={0.18} castShadow={false} />
      <InstancedGLB url={assetUrl("models/greenwoods/shrub_01.glb")} instances={placements.shrubsA} windAmp={0.03} alphaCutoff={0.2} />
      <InstancedGLB url={assetUrl("models/greenwoods/shrub_02.glb")} instances={placements.shrubsB} windAmp={0.03} alphaCutoff={0.2} />

      {/* 4 Tall Conifer Variants */}
      <InstancedGLB url={assetUrl("models/greenwoods/fir_tree_01.glb")} instances={placements.firs} windAmp={0.015} alphaCutoff={0.16} />
      <InstancedGLB url={assetUrl("models/greenwoods/pine_sapling_small.glb")} instances={placements.pineA} windAmp={0.015} alphaCutoff={0.16} />
      <InstancedGLB url={assetUrl("models/greenwoods/pine_var_b.glb")} instances={placements.pineB} windAmp={0.015} alphaCutoff={0.16} />
      <InstancedGLB url={assetUrl("models/greenwoods/pine_var_c.glb")} instances={placements.pineC} windAmp={0.015} alphaCutoff={0.16} />

      {/* Grounded Mossy Cliff & Single Centered Boulders */}
      <InstancedGLB url={assetUrl("models/greenwoods/rock_face_01.glb")} instances={placements.rockFace} tintHex="#798272" camCollider />
      <InstancedGLB url={assetUrl("models/greenwoods/rock_moss_a.glb")} instances={placements.rockA} tintHex="#879180" camCollider />
      <InstancedGLB url={assetUrl("models/greenwoods/rock_moss_b.glb")} instances={placements.rockB} tintHex="#879180" camCollider />
      <InstancedGLB url={assetUrl("models/greenwoods/boulder_01.glb")} instances={placements.boulders} tintHex="#7d8678" camCollider />

      {/* Fallen Logs & Stumps */}
      <InstancedGLB url={assetUrl("models/greenwoods/dead_tree_trunk.glb")} instances={placements.logs} camCollider />
      <InstancedGLB url={assetUrl("models/greenwoods/tree_stump_01.glb")} instances={placements.stumps} />

      {/* Invisible Rapier rock colliders */}
      <RigidBody type="fixed">
        {placements.rockColliders.map((rc, idx) => (
          <CuboidCollider key={idx} args={rc.args} position={rc.pos} />
        ))}
      </RigidBody>

      {/* Distant Textured Mountain Peak in Blue Atmospheric Haze */}
      {mountainGltf && (
        <primitive
          object={mountainGltf.scene}
          position={[-28, -3, -218]}
          rotation={[0, 0.35, 0]}
          scale={[11.5, 9.8, 11.5]}
        />
      )}
    </group>
  );
}
