import { Suspense, useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { RigidBody } from "@react-three/rapier";
import * as SkeletonUtils from "three/examples/jsm/utils/SkeletonUtils.js";
import {
  getConcreteTexture,
  getSandstoneTexture,
  getWoodTexture,
  mulberry32,
} from "./proceduralTextures";
import { useMeshoptGLTF } from "./gltfLoader";
import { useGameStore } from "../state/useGameStore";
import { areaLocalToWorld, getTerrainHeight } from "../data/worldLayout";

/** Giant rotating mining crane standing behind the Quarry landmark */
export function GiantMiningCrane({ position }: { position: [number, number, number] }) {
  const turretRef = useRef<THREE.Group>(null);
  const mats = useMemo(
    () => ({
      rust: new THREE.MeshStandardMaterial({ color: "#7f4826", roughness: 0.8, metalness: 0.45 }),
      darkSteel: new THREE.MeshStandardMaterial({ color: "#3d3935", roughness: 0.72, metalness: 0.58 }),
      yellow: new THREE.MeshStandardMaterial({ color: "#c99f2c", roughness: 0.62, metalness: 0.25 }),
      concrete: new THREE.MeshStandardMaterial({ map: getConcreteTexture(2, 1), color: "#9f9b92", roughness: 0.92 }),
      windowDark: new THREE.MeshStandardMaterial({ color: "#1e293b", roughness: 0.28, metalness: 0.45 }),
    }),
    [],
  );

  useFrame(({ clock }) => {
    if (turretRef.current) {
      // Very slow menacing/industrial sweep across the quarry skyline
      turretRef.current.rotation.y = Math.sin(clock.getElapsedTime() * 0.14) * 0.75 + 0.4;
    }
  });

  const towerSegs = 6;
  const boomSegs = 8;

  return (
    <group position={position} name="giant-mining-crane">
      {/* Solid round rusty/concrete base pedestal */}
      <RigidBody type="fixed">
        <mesh position={[0, 1.35, 0]} material={mats.concrete} castShadow receiveShadow userData={{ camCollider: true }}>
          <cylinderGeometry args={[4.4, 5.1, 2.7, 20]} />
        </mesh>
      </RigidBody>
      <mesh position={[0, 3.05, 0]} material={mats.rust} castShadow receiveShadow>
        <cylinderGeometry args={[3.7, 4.1, 0.9, 20]} />
      </mesh>
      <mesh position={[0, 3.6, 0]} material={mats.darkSteel}>
        <cylinderGeometry args={[3.15, 3.15, 0.45, 18]} />
      </mesh>

      {/* Slowly rotating upper turret + cab + tall lattice tower + long lattice boom */}
      <group ref={turretRef} position={[0, 3.85, 0]}>
        {/* Hoist machinery house */}
        <mesh position={[0, 1.65, -0.6]} material={mats.rust} castShadow>
          <boxGeometry args={[4.2, 3.1, 6.2]} />
        </mesh>
        {/* Side cab window */}
        <mesh position={[2.12, 1.9, 1.2]} material={mats.windowDark}>
          <boxGeometry args={[0.12, 1.4, 1.9]} />
        </mesh>
        {/* Counterweight block */}
        <mesh position={[0, 1.65, -4.4]} material={mats.concrete} castShadow>
          <boxGeometry args={[3.8, 2.6, 2.1]} />
        </mesh>
        {/* Yellow warning stripe on counterweight */}
        <mesh position={[0, 0.9, -5.48]} material={mats.yellow}>
          <boxGeometry args={[3.6, 0.45, 0.08]} />
        </mesh>

        {/* Tall vertical lattice A-frame mast (height ~14m above turret) */}
        {Array.from({ length: towerSegs }).map((_, i) => {
          const y = 3.2 + i * 2.2;
          return (
            <group key={i} position={[0, y, -0.4]}>
              {[-1.1, 1.1].map((lx) =>
                [-1.1, 1.1].map((lz) => (
                  <mesh key={`${lx}-${lz}`} position={[lx, 1.1, lz]} material={mats.rust} castShadow>
                    <boxGeometry args={[0.24, 2.25, 0.24]} />
                  </mesh>
                ))
              )}
              <mesh position={[0, 2.2, 1.1]} material={mats.darkSteel}>
                <boxGeometry args={[2.35, 0.16, 0.16]} />
              </mesh>
              <mesh position={[0, 2.2, -1.1]} material={mats.darkSteel}>
                <boxGeometry args={[2.35, 0.16, 0.16]} />
              </mesh>
              <mesh position={[0, 1.1, 1.1]} rotation={[0, 0, i % 2 === 0 ? 0.78 : -0.78]} material={mats.rust}>
                <boxGeometry args={[0.14, 3.0, 0.14]} />
              </mesh>
              <mesh position={[0, 1.1, -1.1]} rotation={[0, 0, i % 2 === 0 ? -0.78 : 0.78]} material={mats.rust}>
                <boxGeometry args={[0.14, 3.0, 0.14]} />
              </mesh>
            </group>
          );
        })}

        {/* Long angled lattice boom (24m long reaching out over the quarry!) */}
        <group position={[0, 15.8, 0.2]} rotation={[0.38, 0, 0]}>
          {Array.from({ length: boomSegs }).map((_, i) => {
            const z = 1.6 + i * 2.9;
            const taper = Math.max(0.42, 1 - i * 0.065);
            return (
              <group key={i} position={[0, 0, z]}>
                {[-0.95 * taper, 0.95 * taper].map((bx) =>
                  [-0.95 * taper, 0.95 * taper].map((by) => (
                    <mesh key={`${bx}-${by}`} position={[bx, by, 0]} rotation={[Math.PI / 2, 0, 0]} material={mats.rust} castShadow>
                      <boxGeometry args={[0.18, 2.95, 0.18]} />
                    </mesh>
                  ))
                )}
                <mesh position={[0, 0.95 * taper, 0]} material={mats.darkSteel}>
                  <boxGeometry args={[1.95 * taper, 0.12, 0.12]} />
                </mesh>
                <mesh position={[0, -0.95 * taper, 0]} material={mats.darkSteel}>
                  <boxGeometry args={[1.95 * taper, 0.12, 0.12]} />
                </mesh>
                <mesh position={[0.95 * taper, 0, 0]} rotation={[0.78, 0, 0]} material={mats.yellow}>
                  <boxGeometry args={[0.1, 2.9, 0.1]} />
                </mesh>
              </group>
            );
          })}
          {/* Hanging hoist cable & heavy yellow hook block at boom tip */}
          <group position={[0, -0.4, 24.5]} rotation={[-0.38, 0, 0]}>
            <mesh position={[0, -6.5, 0]} material={mats.darkSteel}>
              <cylinderGeometry args={[0.055, 0.055, 13.0, 6]} />
            </mesh>
            <mesh position={[0, -13.1, 0]} material={mats.yellow} castShadow>
              <boxGeometry args={[0.9, 1.15, 0.65]} />
            </mesh>
          </group>
        </group>

        {/* Tension stay cable from counterweight to mast tip */}
        <mesh position={[0, 9.2, -3.1]} rotation={[-0.4, 0, 0]} material={mats.darkSteel}>
          <cylinderGeometry args={[0.07, 0.07, 15.2, 6]} />
        </mesh>
      </group>
    </group>
  );
}

/** Harmless patrolling Quarry Walker with gentle red outline when nearby */
function QuarryWalkerInner({
  startPos,
  patrolLocal,
  speed = 1.15,
}: {
  startPos: [number, number, number];
  patrolLocal: [number, number][];
  speed?: number;
}) {
  const gltf = useMeshoptGLTF("./models/characters/walker.glb");
  const groupRef = useRef<THREE.Group>(null);
  const mixerRef = useRef<THREE.AnimationMixer | null>(null);
  const outlineMatRef = useRef<THREE.MeshBasicMaterial | null>(null);
  const actionsRef = useRef<Record<string, THREE.AnimationAction>>({});
  const currentClip = useRef("idle");
  const wpIdx = useRef(0);

  const { cloned, outlineMat } = useMemo(() => {
    const clone = SkeletonUtils.clone(gltf.scene);
    const oMat = new THREE.MeshBasicMaterial({
      color: "#ef4444",
      side: THREE.BackSide,
      transparent: true,
      opacity: 0,
    });
    const toAdd: { parent: THREE.Object3D; mesh: THREE.Mesh }[] = [];
    clone.traverse((obj) => {
      if ((obj as THREE.SkinnedMesh).isSkinnedMesh) {
        const sm = obj as THREE.SkinnedMesh;
        sm.castShadow = true;
        sm.receiveShadow = true;
        // Clone skinned mesh for crisp red silhouette outline
        const outline = new THREE.SkinnedMesh(sm.geometry, oMat);
        outline.bind(sm.skeleton, sm.bindMatrix);
        outline.scale.setScalar(1.06);
        outline.frustumCulled = false;
        toAdd.push({ parent: sm.parent ?? clone, mesh: outline });
      }
    });
    for (const item of toAdd) item.parent.add(item.mesh);
    return { cloned: clone, outlineMat: oMat };
  }, [gltf]);

  useEffect(() => {
    outlineMatRef.current = outlineMat;
    const mixer = new THREE.AnimationMixer(cloned);
    mixerRef.current = mixer;
    const map: Record<string, THREE.AnimationAction> = {};
    for (const clip of gltf.animations) map[clip.name] = mixer.clipAction(clip);
    actionsRef.current = map;
    if (map.walk) {
      map.walk.reset().play();
      currentClip.current = "walk";
    } else if (map.idle) {
      map.idle.reset().play();
      currentClip.current = "idle";
    }
    return () => {
      mixer.stopAllAction();
      mixer.uncacheRoot(cloned);
      outlineMat.dispose();
    };
  }, [cloned, gltf, outlineMat]);

  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 0.05);
    const g = groupRef.current;
    const mixer = mixerRef.current;
    if (!g || !mixer) return;

    const pWorld = useGameStore.getState().playerPos;
    const [walkerWx, walkerWz] = areaLocalToWorld("quarry", g.position.x, g.position.z);
    const dxW = pWorld[0] - walkerWx;
    const dzW = pWorld[2] - walkerWz;
    const playerDist = Math.hypot(dxW, dzW);

    const actions = actionsRef.current;
    const setClip = (name: "walk" | "idle") => {
      if (currentClip.current === name || !actions[name]) return;
      actions[currentClip.current]?.crossFadeTo(actions[name].reset().play(), 0.25, true);
      currentClip.current = name;
    };

    const approaching = playerDist < 16.5;
    if (outlineMatRef.current) {
      outlineMatRef.current.opacity = THREE.MathUtils.lerp(
        outlineMatRef.current.opacity,
        approaching ? 0.92 : 0.0,
        Math.min(1, dt * 6),
      );
    }

    if (approaching) {
      // Turn toward player in Quarry local space and stop short at 3.8m (no attack/damage!)
      const yawWorld = Math.atan2(dxW, dzW);
      // Approximate yaw in Quarry local space (Quarry yaw = -2*PI/3)
      const localYaw = yawWorld + (2 * Math.PI) / 3;
      const diff = Math.atan2(Math.sin(localYaw - g.rotation.y), Math.cos(localYaw - g.rotation.y));
      g.rotation.y += diff * Math.min(1, dt * 6);

      if (playerDist > 3.8) {
        setClip("walk");
        const step = Math.min(playerDist - 3.8, 1.85 * dt);
        g.position.x += Math.sin(localYaw) * step;
        g.position.z += Math.cos(localYaw) * step;
      } else {
        setClip("idle");
      }
    } else {
      // Calm yard patrol
      const [tx, tz] = patrolLocal[wpIdx.current];
      const dx = tx - g.position.x;
      const dz = tz - g.position.z;
      const dist = Math.hypot(dx, dz);
      if (dist < 0.4) {
        wpIdx.current = (wpIdx.current + 1) % patrolLocal.length;
      } else {
        setClip("walk");
        const step = Math.min(dist, speed * dt);
        g.position.x += (dx / dist) * step;
        g.position.z += (dz / dist) * step;
        const yaw = Math.atan2(dx, dz);
        const diff = Math.atan2(Math.sin(yaw - g.rotation.y), Math.cos(yaw - g.rotation.y));
        g.rotation.y += diff * Math.min(1, dt * 5);
      }
    }

    // Keep walker seated on local ground
    g.position.y = getTerrainHeight(walkerWx, walkerWz) - getTerrainHeight(56.29, 32.5);
    mixer.update(dt);
  });

  return (
    <group ref={groupRef} position={startPos}>
      <primitive object={cloned} />
    </group>
  );
}

/** Perimeter corrugated/plank fence, angular boulder stacks, guard-rail pit edge, pipeline, drums, dead pines */
export function QuarrySurroundings() {
  const sandstoneTex = useMemo(() => getSandstoneTexture(2, 1.5), []);
  const woodTex = useMemo(() => getWoodTexture("#6e5238", "#3a2818"), []);
  const concreteTex = useMemo(() => getConcreteTexture(2, 1), []);

  const mats = useMemo(
    () => ({
      boulderWarm: new THREE.MeshStandardMaterial({ map: sandstoneTex, color: "#deb57a", roughness: 0.94 }),
      boulderDark: new THREE.MeshStandardMaterial({ map: sandstoneTex, color: "#a57d4d", roughness: 0.96 }),
      fenceWood: new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.92 }),
      steel: new THREE.MeshStandardMaterial({ color: "#433e39", roughness: 0.72, metalness: 0.52 }),
      rust: new THREE.MeshStandardMaterial({ color: "#764628", roughness: 0.82, metalness: 0.38 }),
      pipe: new THREE.MeshStandardMaterial({ color: "#68584b", roughness: 0.7, metalness: 0.48 }),
      concrete: new THREE.MeshStandardMaterial({ map: concreteTex, color: "#a8a399", roughness: 0.9 }),
      drumRed: new THREE.MeshStandardMaterial({ color: "#b91c1c", roughness: 0.65, metalness: 0.3 }),
      drumYellow: new THREE.MeshStandardMaterial({ color: "#ca9d28", roughness: 0.62, metalness: 0.25 }),
      drumOlive: new THREE.MeshStandardMaterial({ color: "#41543c", roughness: 0.8, metalness: 0.2 }),
      deadWood: new THREE.MeshStandardMaterial({ color: "#5c4d3e", roughness: 0.96 }),
    }),
    [sandstoneTex, woodTex, concreteTex],
  );

  // Fence segments around enlarged yard (wide open entrance at x in [-6, 6], z = 20.5)
  const fenceSegs: { x: number; z: number; len: number; ry: number }[] = useMemo(
    () => [
      // Front left & right wings
      { x: -18.5, z: 20.5, len: 24, ry: 0 },
      { x: 18.5, z: 20.5, len: 24, ry: 0 },
      // West & East sides
      { x: -30.5, z: -6.5, len: 54, ry: Math.PI / 2 },
      { x: 30.5, z: -6.5, len: 54, ry: Math.PI / 2 },
      // Rear fence behind giant crane
      { x: 0, z: -33.5, len: 61, ry: 0 },
    ],
    [],
  );

  // Huge angular golden boulder stacks flanking outer yard edges
  const boulders = useMemo(() => {
    const rng = mulberry32(31415);
    const list: { x: number; y: number; z: number; sx: number; sy: number; sz: number; ry: number; dark: boolean }[] = [
      // Prominent right cliff boulder cluster
      { x: 26.5, y: 1.6, z: 12.5, sx: 3.4, sy: 2.8, sz: 3.2, ry: 0.4, dark: false },
      { x: 27.2, y: 1.0, z: 16.0, sx: 2.6, sy: 2.1, sz: 2.4, ry: 1.2, dark: true },
      { x: 25.0, y: 1.3, z: -20.0, sx: 3.8, sy: 3.2, sz: 3.4, ry: 0.8, dark: false },
      // Left cliff boulder cluster
      { x: -26.8, y: 1.8, z: 13.5, sx: 3.2, sy: 3.0, sz: 3.0, ry: -0.6, dark: false },
      { x: -26.5, y: 1.5, z: -21.5, sx: 4.1, sy: 3.4, sz: 3.5, ry: 0.2, dark: true },
      // Rear boulder framing behind crane
      { x: -16.5, y: 2.0, z: -29.5, sx: 4.5, sy: 3.6, sz: 3.8, ry: 0.5, dark: false },
      { x: 16.5, y: 2.0, z: -29.5, sx: 4.5, sy: 3.6, sz: 3.8, ry: -0.4, dark: true },
    ];
    for (let i = 0; i < 10; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      list.push({
        x: side * (22 + rng() * 5.5),
        y: 0.55 + rng() * 0.55,
        z: -18 + rng() * 34,
        sx: 1.1 + rng() * 1.2,
        sy: 0.75 + rng() * 0.9,
        sz: 1.1 + rng() * 1.1,
        ry: rng() * Math.PI * 2,
        dark: rng() > 0.5,
      });
    }
    return list;
  }, []);

  // Instanced drum clusters around yard
  const drums = useMemo(
    () => [
      { x: -14.2, z: 10.5, c: 0 },
      { x: -13.4, z: 10.8, c: 1 },
      { x: -13.8, z: 10.0, c: 2 },
      { x: 14.5, z: 8.2, c: 0 },
      { x: 15.2, z: 8.6, c: 1 },
      { x: 14.6, z: -5.2, c: 0 },
      { x: 13.8, z: -5.6, c: 0 },
      { x: -13.2, z: -5.5, c: 1 },
      { x: -12.6, z: -6.2, c: 2 },
      { x: 6.5, z: 14.5, c: 1 },
      { x: 7.2, z: 14.9, c: 0 },
    ],
    [],
  );

  // Dead twisted pines matching quarry-2.png
  const deadPines = useMemo(
    () => [
      { x: -24.5, z: 18.0, s: 1.25 },
      { x: 24.5, z: 17.5, s: 1.15 },
      { x: -24.0, z: -18.5, s: 1.4 },
      { x: 24.0, z: -17.0, s: 1.3 },
      { x: 14.5, z: -26.5, s: 1.35 },
    ],
    [],
  );

  return (
    <group>
      {/* Giant Rotating Mining Crane behind the 1.4x landmark */}
      <GiantMiningCrane position={[0, 0, -25.5]} />

      {/* Elevated Industrial Pipeline on A-frame supports linking rear crane area to Crimson: DevOps */}
      <group position={[12.5, 0, -19.5]} rotation={[0, 0.45, 0]}>
        <mesh position={[0, 2.35, 0]} rotation={[0, 0, Math.PI / 2]} material={mats.pipe} castShadow>
          <cylinderGeometry args={[0.52, 0.52, 16.5, 14]} />
        </mesh>
        {[-6.5, -2.2, 2.2, 6.5].map((px, i) => (
          <group key={i} position={[px, 0, 0]}>
            <mesh position={[0, 1.15, -0.55]} rotation={[0.2, 0, 0]} material={mats.steel} castShadow>
              <boxGeometry args={[0.22, 2.4, 0.22]} />
            </mesh>
            <mesh position={[0, 1.15, 0.55]} rotation={[-0.2, 0, 0]} material={mats.steel} castShadow>
              <boxGeometry args={[0.22, 2.4, 0.22]} />
            </mesh>
            <mesh position={[0, 0.2, 0]} material={mats.concrete}>
              <boxGeometry args={[0.7, 0.4, 1.8]} />
            </mesh>
          </group>
        ))}
      </group>

      {/* Perimeter Fence with angled barbed-wire posts (solid colliders) */}
      {fenceSegs.map((fs, i) => (
        <group key={i} position={[fs.x, 0, fs.z]} rotation={[0, fs.ry, 0]}>
          <RigidBody type="fixed">
            <mesh position={[0, 1.1, 0]} material={mats.fenceWood} castShadow receiveShadow userData={{ camCollider: true }}>
              <boxGeometry args={[fs.len, 2.2, 0.22]} />
            </mesh>
          </RigidBody>
          {/* Fence posts & top steel rail */}
          {Array.from({ length: Math.floor(fs.len / 4) + 1 }).map((_, pi) => {
            const px = -fs.len / 2 + pi * 4;
            return (
              <mesh key={pi} position={[px, 1.4, 0]} material={mats.steel}>
                <boxGeometry args={[0.16, 2.8, 0.28]} />
              </mesh>
            );
          })}
          <mesh position={[0, 2.55, 0]} material={mats.steel}>
            <boxGeometry args={[fs.len, 0.06, 0.06]} />
          </mesh>
        </group>
      ))}

      {/* Railed pit edge guard-rail along right cliff curve */}
      <group position={[11.5, 0, 18.2]} rotation={[0, -0.2, 0]}>
        <RigidBody type="fixed">
          <mesh position={[0, 0.82, 0]} material={mats.steel} castShadow>
            <boxGeometry args={[9.2, 0.16, 0.18]} />
          </mesh>
        </RigidBody>
        {[-4, -2, 0, 2, 4].map((px, i) => (
          <mesh key={i} position={[px, 0.5, 0]} material={mats.concrete} castShadow>
            <boxGeometry args={[0.26, 1.0, 0.26]} />
          </mesh>
        ))}
      </group>

      {/* Huge Angular Golden Boulder Stacks (solid colliders) */}
      {boulders.map((b, i) => (
        <RigidBody key={i} type="fixed">
          <mesh
            position={[b.x, b.y, b.z]}
            rotation={[0.14, b.ry, 0.08]}
            scale={[b.sx, b.sy, b.sz]}
            material={b.dark ? mats.boulderDark : mats.boulderWarm}
            castShadow
            receiveShadow
            userData={{ camCollider: true }}
          >
            <dodecahedronGeometry args={[1.0, 0]} />
          </mesh>
        </RigidBody>
      ))}

      {/* Red, Yellow & Olive 55-Gallon Drum Clusters */}
      {drums.map((d, i) => (
        <RigidBody key={i} type="fixed">
          <mesh
            position={[d.x, 0.48, d.z]}
            material={d.c === 0 ? mats.drumRed : d.c === 1 ? mats.drumYellow : mats.drumOlive}
            castShadow
          >
            <cylinderGeometry args={[0.3, 0.3, 0.96, 10]} />
          </mesh>
        </RigidBody>
      ))}

      {/* Dead Twisted Pines matching quarry-2.png */}
      {deadPines.map((p, i) => (
        <group key={i} position={[p.x, 0, p.z]} scale={p.s}>
          <mesh position={[0, 3.0, 0]} rotation={[0.04, 0, 0.05]} material={mats.deadWood} castShadow>
            <cylinderGeometry args={[0.09, 0.28, 6.2, 6]} />
          </mesh>
          <mesh position={[0.6, 3.8, 0]} rotation={[0, 0, -1.05]} material={mats.deadWood}>
            <cylinderGeometry args={[0.03, 0.08, 1.8, 5]} />
          </mesh>
          <mesh position={[-0.5, 4.6, 0.2]} rotation={[0.2, 0.3, 1.1]} material={mats.deadWood}>
            <cylinderGeometry args={[0.025, 0.06, 1.5, 5]} />
          </mesh>
        </group>
      ))}

      {/* Two harmless Quarry Walkers */}
      <Suspense fallback={null}>
        <QuarryWalkerInner
          startPos={[8.5, 0, 8.5]}
          patrolLocal={[
            [8.5, 8.5],
            [12.5, 2.5],
            [9.5, -2.0],
            [6.0, 4.5],
          ]}
          speed={1.15}
        />
        <QuarryWalkerInner
          startPos={[-8.5, 0, 3.0]}
          patrolLocal={[
            [-8.5, 3.0],
            [-12.5, -2.5],
            [-9.0, -7.5],
            [-6.5, 0.5],
          ]}
          speed={1.0}
        />
      </Suspense>
    </group>
  );
}
