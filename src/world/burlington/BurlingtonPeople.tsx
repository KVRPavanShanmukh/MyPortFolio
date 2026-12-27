import { Suspense, useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { useTexture } from "@react-three/drei";
import { RigidBody } from "@react-three/rapier";
import * as SkeletonUtils from "three/examples/jsm/utils/SkeletonUtils.js";
import { useMeshoptGLTF } from "../gltfLoader";
import { CITY_LANDMARKS, NAMED_TOWERS, SIDEWALK_PATHS } from "./cityLayout";

type CharType = "employee" | "p1" | "w1";
type AnimMode = "walk" | "idle" | "sad" | "bang" | "hover";

interface Outfit {
  suit: string;
  shirt: string;
  pants: string;
  tie: string;
  skin: string;
  hair: string;
  shoe: string;
}

interface PersonSpec {
  id: string;
  type: CharType;
  mode: AnimMode;
  seated?: boolean;
  x: number;
  z: number;
  ry: number;
  pathIdx?: number;
  tStart?: number;
  outfit: Outfit;
  phase: number;
}

const SUITS = ["#1e293b", "#1e3a5f", "#334155", "#27272a", "#3f3f46", "#1f2937"];
const SHIRTS = ["#e0f2fe", "#dbeafe", "#fef3c7", "#fce7f3", "#dcfce7", "#e2e8f0", "#ede9fe", "#ffedd5"];
const PANTS = ["#1e293b", "#334155", "#1e3a8a", "#27272a", "#3f3f46", "#44403c"];
const TIES = ["#b91c1c", "#0284c7", "#0f766e", "#6d28d9", "#d97706"];
const SKINS = ["#d9a982", "#c89268", "#e3be9e", "#b57d52"];
const HAIRS = ["#1f1814", "#18181b", "#3b2314", "#27272a"];

const FOOT_WALK_SPEED = 1.3; // Exact natural walking speed matching Mixamo walk animation (~1.3 m/s)

function makeOutfit(i: number): Outfit {
  return {
    suit: SUITS[i % SUITS.length],
    shirt: SHIRTS[(i * 3) % SHIRTS.length],
    pants: PANTS[(i * 2) % PANTS.length],
    tie: TIES[(i * 5) % TIES.length],
    skin: SKINS[i % SKINS.length],
    hair: HAIRS[i % HAIRS.length],
    shoe: "#18181b",
  };
}

// Shared live XZ positions so walking people steer smoothly around each other
const livePositions = new Map<string, { x: number; z: number }>();

function applyOutfit(clone: THREE.Object3D, type: CharType, outfit: Outfit, diffTex: THREE.Texture) {
  clone.traverse((obj) => {
    if (!(obj as THREE.Mesh).isMesh) return;
    const m = obj as THREE.Mesh;
    m.castShadow = true;
    m.receiveShadow = true;
    const name = (m.name || "").toLowerCase();

    const makeTexturedMat = (tintHex: string, useMap = true, rough = 0.72, metal = 0.04) =>
      new THREE.MeshStandardMaterial({
        map: useMap ? diffTex : null,
        color: new THREE.Color(tintHex),
        roughness: rough,
        metalness: metal,
      });

    if (type === "employee") {
      if (name.includes("body")) m.material = makeTexturedMat("#ffffff", true, 0.68, 0.02);
      else if (name.includes("suit")) m.material = makeTexturedMat(outfit.suit, true, 0.76, 0.05);
      else if (name.includes("shirt")) m.material = makeTexturedMat(outfit.shirt, true, 0.74, 0.03);
      else if (name.includes("tie")) m.material = makeTexturedMat(outfit.tie, true, 0.58, 0.08);
      else if (name.includes("pants")) m.material = makeTexturedMat(outfit.pants, true, 0.78, 0.04);
      else if (name.includes("shoe") || name.includes("belt")) m.material = makeTexturedMat("#ffffff", true, 0.5, 0.1);
      else if (name.includes("hair") || name.includes("eyelash")) m.material = makeTexturedMat(outfit.hair, false, 0.85, 0.02);
      else m.material = makeTexturedMat("#ffffff", true, 0.72, 0.04);
    } else if (type === "w1") {
      if (name.includes("body")) m.material = makeTexturedMat("#ffffff", true, 0.68, 0.02);
      else if (name.includes("shirt")) m.material = makeTexturedMat(outfit.shirt, true, 0.74, 0.03);
      else if (name.includes("pants")) m.material = makeTexturedMat(outfit.pants, true, 0.78, 0.04);
      else if (name.includes("shoe")) m.material = makeTexturedMat("#ffffff", true, 0.55, 0.08);
      else if (name.includes("hair") || name.includes("eyeleash") || name.includes("eyelash")) m.material = makeTexturedMat(outfit.hair, false, 0.85, 0.02);
      else m.material = makeTexturedMat("#ffffff", true, 0.72, 0.04);
    } else {
      // p1 single multi-material mesh: real diffuse texture on body/clothes, natural hair color on hair group
      if (Array.isArray(m.material)) {
        m.material = m.material.map((_, idx) =>
          idx === 0
            ? makeTexturedMat("#ffffff", true, 0.72, 0.03)
            : makeTexturedMat(outfit.hair, false, 0.85, 0.02),
        );
      } else {
        m.material = makeTexturedMat("#ffffff", true, 0.72, 0.03);
      }
    }
  });
}

/** Real Mixamo character loaded from converted GLB with real diffuse skin/clothes textures */
function MixamoPerson({ spec }: { spec: PersonSpec }) {
  const gltfPath =
    spec.type === "employee"
      ? "./models/characters/employee.glb"
      : spec.type === "w1"
        ? "./models/characters/w1.glb"
        : "./models/characters/p1.glb";
  const texPath =
    spec.type === "employee"
      ? "./models/characters/tex/emp_diff.webp"
      : spec.type === "w1"
        ? "./models/characters/tex/w1_diff.webp"
        : "./models/characters/tex/p1_diff.webp";

  const gltf = useMeshoptGLTF(gltfPath);
  const diffTex = useTexture(texPath);
  useMemo(() => {
    diffTex.flipY = false;
    diffTex.colorSpace = THREE.SRGBColorSpace;
    diffTex.needsUpdate = true;
  }, [diffTex]);

  const rootRef = useRef<THREE.Group>(null);
  const mixerRef = useRef<THREE.AnimationMixer | null>(null);
  const bonesRef = useRef<{
    hips?: THREE.Object3D;
    lUpLeg?: THREE.Object3D;
    rUpLeg?: THREE.Object3D;
    lLeg?: THREE.Object3D;
    rLeg?: THREE.Object3D;
  }>({});

  const posRef = useRef({ x: spec.x, z: spec.z, t: spec.tStart ?? 0, dir: 1 });
  const hoverZRef = useRef(spec.z);
  const hoverDirRef = useRef(spec.z > -30 ? -1 : 1);

  const cloned = useMemo(() => {
    const clone = SkeletonUtils.clone(gltf.scene);
    applyOutfit(clone, spec.type, spec.outfit, diffTex);
    return clone;
  }, [gltf, spec.type, spec.outfit, diffTex]);

  // Cache leg/hip bones so seated Employees pose hips and knees bent while keeping arm animations!
  useEffect(() => {
    const b: typeof bonesRef.current = {};
    cloned.traverse((o) => {
      const n = o.name.toLowerCase();
      if (n.includes("hips") && !b.hips) b.hips = o;
      else if (n.includes("leftupleg")) b.lUpLeg = o;
      else if (n.includes("rightupleg")) b.rUpLeg = o;
      else if (n.includes("leftleg") && !n.includes("upleg")) b.lLeg = o;
      else if (n.includes("rightleg") && !n.includes("upleg")) b.rLeg = o;
    });
    bonesRef.current = b;
  }, [cloned]);

  useEffect(() => {
    const mixer = new THREE.AnimationMixer(cloned);
    mixerRef.current = mixer;
    const targetName = spec.mode === "hover" ? "idle" : spec.mode;
    const clip =
      gltf.animations.find((a) => a.name === targetName) ??
      gltf.animations.find((a) => a.name === "idle") ??
      gltf.animations[0];
    if (clip) {
      const act = mixer.clipAction(clip);
      act.reset().play();
      act.time = spec.phase % Math.max(0.1, clip.duration);
    }
    livePositions.set(spec.id, { x: spec.x, z: spec.z });
    return () => {
      livePositions.delete(spec.id);
      mixer.stopAllAction();
      mixer.uncacheRoot(cloned);
    };
  }, [cloned, gltf, spec.id, spec.mode, spec.phase, spec.x, spec.z]);

  const path = spec.pathIdx !== undefined ? SIDEWALK_PATHS[spec.pathIdx] : null;
  const pathLen = useMemo(() => {
    if (!path) return 1;
    const [ax, az] = path.waypoints[0];
    const [bx, bz] = path.waypoints[1];
    return Math.max(0.1, Math.hypot(bx - ax, bz - az));
  }, [path]);

  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 0.05);
    mixerRef.current?.update(dt);

    // Pose seated hips & knees AFTER mixer.update so arm frustration (sad / bang) stays fully animated!
    if (spec.seated) {
      const b = bonesRef.current;
      if (b.lUpLeg) b.lUpLeg.rotation.x = -1.45;
      if (b.rUpLeg) b.rUpLeg.rotation.x = -1.45;
      if (b.lLeg) b.lLeg.rotation.x = 1.48;
      if (b.rLeg) b.rLeg.rotation.x = 1.48;
    }

    const g = rootRef.current;
    if (!g) return;

    if (spec.mode === "walk" && path) {
      const [ax, az] = path.waypoints[0];
      const [bx, bz] = path.waypoints[1];
      // True meter-accurate speed: strictly 1.3 m/s!
      const dtNorm = (FOOT_WALK_SPEED * dt) / pathLen;
      posRef.current.t += dtNorm * posRef.current.dir;
      if (posRef.current.t >= 1) {
        posRef.current.t = 1;
        posRef.current.dir = -1;
      } else if (posRef.current.t <= 0) {
        posRef.current.t = 0;
        posRef.current.dir = 1;
      }
      let nx = THREE.MathUtils.lerp(ax, bx, posRef.current.t);
      let nz = THREE.MathUtils.lerp(az, bz, posRef.current.t);

      // Gentle steering separation so people don't walk through each other
      livePositions.forEach((other, oid) => {
        if (oid === spec.id) return;
        const dx = nx - other.x;
        const dz = nz - other.z;
        const d = Math.hypot(dx, dz);
        if (d > 0.01 && d < 0.85) {
          const push = (0.85 - d) * 0.28;
          nx += (dx / d) * push;
          nz += (dz / d) * push;
        }
      });

      g.position.set(nx, 0.15, nz);
      livePositions.set(spec.id, { x: nx, z: nz });
      const dx = (bx - ax) * posRef.current.dir;
      const dz = (bz - az) * posRef.current.dir;
      const yaw = Math.atan2(dx, dz);
      const diff = Math.atan2(Math.sin(yaw - g.rotation.y), Math.cos(yaw - g.rotation.y));
      g.rotation.y += diff * Math.min(1, dt * 8);
    } else if (spec.mode === "hover") {
      // Hoverboard commuter gliding smoothly down the Main Boulevard roadway
      hoverZRef.current += 4.6 * dt * hoverDirRef.current;
      if (hoverZRef.current < -64) hoverDirRef.current = 1;
      else if (hoverZRef.current > 14) hoverDirRef.current = -1;
      g.position.set(spec.x, 0.32 + Math.sin(performance.now() * 0.004 + spec.phase) * 0.05, hoverZRef.current);
      g.rotation.y = hoverDirRef.current > 0 ? 0 : Math.PI;
      livePositions.set(spec.id, { x: spec.x, z: hoverZRef.current });
    }
  });

  // Mixamo FBX raw height is ~176cm -> scale 0.01 gives natural ~1.76m humans
  const yBase = spec.seated ? -0.1 : spec.mode === "hover" ? 0.32 : 0.15;

  return (
    <group ref={rootRef} position={[spec.x, yBase, spec.z]} rotation={[0, spec.ry, 0]}>
      {/* Solid collider so player cannot pass through any person */}
      <RigidBody type="fixed" colliders="hull">
        <mesh position={[0, 0.88, 0]} visible={false}>
          <cylinderGeometry args={[0.3, 0.3, 1.72, 6]} />
        </mesh>
      </RigidBody>

      {/* Hoverboard deck for hovering Employees */}
      {spec.mode === "hover" && (
        <group position={[0, 0.06, 0]}>
          <mesh castShadow>
            <boxGeometry args={[0.42, 0.06, 1.32]} />
            <meshStandardMaterial color="#0f172a" metalness={0.7} roughness={0.28} />
          </mesh>
          <mesh position={[0, -0.04, 0]}>
            <boxGeometry args={[0.32, 0.04, 0.9]} />
            <meshStandardMaterial color="#38bdf8" emissive="#0ea5e9" emissiveIntensity={1.6} />
          </mesh>
        </group>
      )}

      <primitive object={cloned} scale={0.01} />
    </group>
  );
}

/** Real Mixamo crowd: walkers (1.3 m/s), seated frustrated Employees, hoverboard Employees, company entrance staff, Supermarket & Post Office NPCs */
export function BurlingtonPeople() {
  const specs = useMemo<PersonSpec[]>(() => {
    const list: PersonSpec[] = [];
    let i = 0;

    // 1. Seated frustrated Employees on boulevard bench (sad idle & banging fist)
    const b1 = CITY_LANDMARKS.benches[1];
    list.push({ id: "bench-bang-1", type: "employee", mode: "bang", seated: true, x: b1.x - 0.16, z: b1.z - 0.55, ry: b1.ry, outfit: makeOutfit(i++), phase: 0.2 });
    list.push({ id: "bench-sad-1", type: "employee", mode: "sad", seated: true, x: b1.x - 0.16, z: b1.z + 0.55, ry: b1.ry, outfit: makeOutfit(i++), phase: 1.1 });

    // 2. Two Employees gliding on hoverboards along the Main Boulevard roadway
    list.push({ id: "hover-emp-1", type: "employee", mode: "hover", x: -2.2, z: -8, ry: Math.PI, outfit: makeOutfit(i++), phase: 0.0 });
    list.push({ id: "hover-emp-2", type: "employee", mode: "hover", x: 2.2, z: -42, ry: 0, outfit: makeOutfit(i++), phase: 2.3 });

    // 3. People waiting at the Bus Stop
    list.push({ id: "bus-1", type: "p1", mode: "idle", x: CITY_LANDMARKS.busStop.x + 1.1, z: CITY_LANDMARKS.busStop.z - 1.1, ry: Math.PI / 2, outfit: makeOutfit(i++), phase: 0.4 });
    list.push({ id: "bus-2", type: "w1", mode: "idle", x: CITY_LANDMARKS.busStop.x + 1.1, z: CITY_LANDMARKS.busStop.z + 0.9, ry: Math.PI / 2, outfit: makeOutfit(i++), phase: 1.9 });

    // 4. Company entrance employees (1 person near each named tower entrance!)
    NAMED_TOWERS.forEach((t, ti) => {
      const sideX = t.x < 0 ? t.x + t.w / 2 + 1.6 : t.x - t.w / 2 - 1.6;
      const charType: CharType = ti % 3 === 0 ? "employee" : ti % 3 === 1 ? "w1" : "p1";
      list.push({
        id: `corp-${t.id}`,
        type: charType,
        mode: ti % 5 === 0 ? "sad" : "idle",
        x: sideX,
        z: t.z + 1.5,
        ry: t.x < 0 ? Math.PI / 2 : -Math.PI / 2,
        outfit: makeOutfit(i++),
        phase: ti * 0.7,
      });
    });

    // 5. Post Office: 1 officer behind the counter + 2 customers
    const po = CITY_LANDMARKS.postOffice;
    list.push({ id: "po-officer", type: "employee", mode: "idle", x: po.x - 1.2, z: po.z, ry: Math.PI / 2, outfit: makeOutfit(i++), phase: 0.5 });
    list.push({ id: "po-cust-1", type: "w1", mode: "idle", x: po.x + 2.4, z: po.z - 1.2, ry: -Math.PI / 2, outfit: makeOutfit(i++), phase: 1.3 });
    list.push({ id: "po-cust-2", type: "p1", mode: "idle", x: po.x + 2.5, z: po.z + 1.8, ry: -Math.PI / 2, outfit: makeOutfit(i++), phase: 2.1 });

    // 6. Supermarket: 1 manager, 1 staff, 2 shoppers inside aisles
    const sm = CITY_LANDMARKS.supermarket;
    list.push({ id: "sm-manager", type: "employee", mode: "idle", x: sm.x - 3.6, z: sm.z - 1.0, ry: -Math.PI / 2, outfit: makeOutfit(0), phase: 0.3 });
    list.push({ id: "sm-staff", type: "w1", mode: "idle", x: sm.x + 5.8, z: sm.z + 1.8, ry: -Math.PI / 2, outfit: makeOutfit(i++), phase: 1.4 });
    list.push({ id: "sm-shopper-1", type: "p1", mode: "idle", x: sm.x + 1.0, z: sm.z - 4.0, ry: 0, outfit: makeOutfit(i++), phase: 2.5 });
    list.push({ id: "sm-shopper-2", type: "w1", mode: "idle", x: sm.x + 2.2, z: sm.z + 3.6, ry: Math.PI, outfit: makeOutfit(i++), phase: 0.8 });

    // 7. Pavement walkers strictly at 1.3 m/s (Employee, W1, P1 mix)
    const walkTypes: CharType[] = ["employee", "w1", "p1"];
    for (let wi = 0; wi < 8; wi++) {
      const pathIdx = wi % SIDEWALK_PATHS.length;
      const p = SIDEWALK_PATHS[pathIdx];
      const tStart = ((wi * 0.29) % 0.8) + 0.1;
      list.push({
        id: `walk-${wi}`,
        type: walkTypes[wi % 3],
        mode: "walk",
        x: THREE.MathUtils.lerp(p.waypoints[0][0], p.waypoints[1][0], tStart),
        z: THREE.MathUtils.lerp(p.waypoints[0][1], p.waypoints[1][1], tStart),
        ry: 0,
        pathIdx,
        tStart,
        outfit: makeOutfit(i++),
        phase: wi * 0.85,
      });
    }

    return list;
  }, []);

  return (
    <group>
      {specs.map((spec) => (
        <Suspense key={spec.id} fallback={null}>
          <MixamoPerson spec={spec} />
        </Suspense>
      ))}
    </group>
  );
}
