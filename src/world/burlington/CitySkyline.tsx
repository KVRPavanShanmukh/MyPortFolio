import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { Text } from "@react-three/drei";
import { RigidBody } from "@react-three/rapier";
import { getLeafCardTexture } from "../proceduralTextures";
import { dayNightState } from "../WorldEnvironment";
import {
  CITY_BOUNDS,
  CITY_LANDMARKS,
  CITY_TREES,
  FILLER_TOWERS,
  NAMED_TOWERS,
  STREET_LIGHTS,
  type TowerSpec,
} from "./cityLayout";

type ClickHandler = (e: { delta: number; stopPropagation: () => void }) => void;

/** Procedural reflective glass curtain-wall texture with floor bands & window mullions */
function createGlassFacadeTexture(baseHex: string, lineHex: string): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 512;
  const ctx = c.getContext("2d")!;

  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, baseHex);
  grad.addColorStop(0.5, "#334155");
  grad.addColorStop(1, "#0f172a");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 512);

  // Subtle vertical sky reflection streaks
  for (let i = 0; i < 6; i++) {
    const x = i * 44;
    const rg = ctx.createLinearGradient(x, 0, x + 28, 0);
    rg.addColorStop(0, "rgba(255,255,255,0)");
    rg.addColorStop(0.5, "rgba(186,230,253,0.16)");
    rg.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = rg;
    ctx.fillRect(x, 0, 28, 512);
  }

  // Horizontal floor slabs & occasional softly lit office windows
  const rows = 20;
  const cols = 8;
  const rh = 512 / rows;
  const cw = 256 / cols;
  for (let r = 0; r < rows; r++) {
    for (let col = 0; col < cols; col++) {
      const lit = ((r * 7 + col * 13) % 11) === 0;
      if (lit) {
        ctx.fillStyle = "rgba(186, 230, 253, 0.42)";
        ctx.fillRect(col * cw + 3, r * rh + 4, cw - 6, rh - 7);
      }
    }
    ctx.fillStyle = lineHex;
    ctx.fillRect(0, r * rh, 256, 3);
  }

  // Vertical mullions
  ctx.fillStyle = "rgba(203, 213, 225, 0.45)";
  for (let col = 0; col < cols; col++) {
    ctx.fillRect(col * cw, 0, 2, 512);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Procedural futuristic digital panel texture for the concrete boundary wall */
function createDigitalPanelTexture(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 64;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#082f49";
  ctx.fillRect(0, 0, 256, 64);

  const g = ctx.createLinearGradient(0, 0, 256, 64);
  g.addColorStop(0, "rgba(14,165,233,0.75)");
  g.addColorStop(0.5, "rgba(56,189,248,0.2)");
  g.addColorStop(1, "rgba(34,211,238,0.85)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 64);

  ctx.strokeStyle = "#7dd3fc";
  ctx.lineWidth = 2;
  for (let y = 12; y < 60; y += 12) {
    ctx.beginPath();
    ctx.moveTo(8, y);
    ctx.lineTo(248, y);
    ctx.stroke();
  }
  ctx.fillStyle = "#e0f2fe";
  for (let i = 0; i < 6; i++) {
    ctx.fillRect(16 + i * 38, 16 + (i % 2) * 14, 22, 16);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Individual named glass tower with varied Hyderabad IT-park silhouettes & plain text name (no logo!) */
function GlassTower({ spec, tex }: { spec: TowerSpec; tex: THREE.CanvasTexture }) {
  const { x, z, w, d, h, shape, name, frameColor, accentColor } = spec;
  const signY = Math.min(h - 3.2, Math.max(15, h * 0.72));
  const faceZ = shape === "cylinder" ? w * 0.52 : shape === "octagon" ? w * 0.5 : d / 2 + 0.14;

  const glassMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        map: tex,
        color: spec.glassColor,
        metalness: 0.82,
        roughness: 0.14,
        envMapIntensity: 1.8,
      }),
    [tex, spec.glassColor],
  );

  useEffect(() => () => glassMat.dispose(), [glassMat]);

  return (
    <group position={[x, 0, z]} rotation={[0, spec.rotationY ?? 0, 0]}>
      {/* Podium base with glass lobby entrance & HITEC-style planter */}
      <RigidBody type="fixed">
        <mesh position={[0, 1.8, 0]} castShadow receiveShadow userData={{ camCollider: true }}>
          <boxGeometry args={[w + 1.4, 3.6, d + 1.4]} />
          <meshStandardMaterial color="#334155" roughness={0.62} metalness={0.38} />
        </mesh>
      </RigidBody>
      {/* Glass podium entrance canopy facing boulevard */}
      <mesh position={[x < 0 ? w / 2 + 1.3 : -w / 2 - 1.3, 3.2, 0]} castShadow>
        <boxGeometry args={[2.2, 0.2, 5.2]} />
        <meshStandardMaterial color="#38bdf8" metalness={0.7} roughness={0.2} transparent opacity={0.72} />
      </mesh>
      <mesh position={[x < 0 ? w / 2 + 0.72 : -w / 2 - 0.72, 1.5, 0]}>
        <boxGeometry args={[0.1, 2.8, 4.4]} />
        <meshStandardMaterial color="#bae6fd" metalness={0.6} roughness={0.14} />
      </mesh>

      {/* Main tower body based on shape */}
      {shape === "stepped" && (
        <>
          <mesh position={[0, h * 0.34, 0]} material={glassMat} castShadow receiveShadow>
            <boxGeometry args={[w, h * 0.68, d]} />
          </mesh>
          <mesh position={[0, h * 0.78, -d * 0.08]} material={glassMat} castShadow>
            <boxGeometry args={[w * 0.74, h * 0.34, d * 0.76]} />
          </mesh>
          <mesh position={[0, h * 0.96, -d * 0.08]} castShadow>
            <boxGeometry args={[w * 0.52, h * 0.08, d * 0.52]} />
            <meshStandardMaterial color={frameColor} metalness={0.6} roughness={0.3} />
          </mesh>
        </>
      )}

      {shape === "twin" && (
        <>
          <mesh position={[-w * 0.26, h * 0.5, 0]} material={glassMat} castShadow receiveShadow>
            <boxGeometry args={[w * 0.46, h, d * 0.92]} />
          </mesh>
          <mesh position={[w * 0.26, h * 0.44, 0]} material={glassMat} castShadow receiveShadow>
            <boxGeometry args={[w * 0.46, h * 0.88, d * 0.92]} />
          </mesh>
          {/* Skybridge connecting twin wings */}
          <mesh position={[0, h * 0.62, 0]} castShadow>
            <boxGeometry args={[w * 0.22, 2.4, d * 0.45]} />
            <meshStandardMaterial color={frameColor} metalness={0.75} roughness={0.22} />
          </mesh>
        </>
      )}

      {shape === "cylinder" && (
        <>
          <mesh position={[0, h * 0.5, 0]} material={glassMat} castShadow receiveShadow>
            <cylinderGeometry args={[w * 0.48, w * 0.52, h, 24]} />
          </mesh>
          <mesh position={[0, h + 0.5, 0]}>
            <cylinderGeometry args={[w * 0.5, w * 0.5, 0.8, 24]} />
            <meshStandardMaterial color={frameColor} metalness={0.7} roughness={0.25} />
          </mesh>
        </>
      )}

      {shape === "octagon" && (
        <>
          <mesh position={[0, h * 0.5, 0]} material={glassMat} castShadow receiveShadow>
            <cylinderGeometry args={[w * 0.48, w * 0.5, h, 8]} />
          </mesh>
          <mesh position={[0, h + 0.6, 0]}>
            <cylinderGeometry args={[w * 0.36, w * 0.48, 1.2, 8]} />
            <meshStandardMaterial color={frameColor} metalness={0.7} roughness={0.28} />
          </mesh>
        </>
      )}

      {(shape === "sloped" || shape === "box") && (
        <>
          <mesh position={[0, h * 0.48, 0]} material={glassMat} castShadow receiveShadow>
            <boxGeometry args={[w, h * 0.96, d]} />
          </mesh>
          {shape === "sloped" && (
            <mesh position={[0, h * 0.98, 0]} rotation={[0.18, 0, 0]}>
              <boxGeometry args={[w + 0.2, 2.2, d + 0.2]} />
              <meshStandardMaterial color={frameColor} metalness={0.75} roughness={0.24} />
            </mesh>
          )}
        </>
      )}

      {/* Glowing architectural accent crown strip */}
      <mesh position={[0, h * 0.94, 0]}>
        <boxGeometry args={[shape === "cylinder" || shape === "octagon" ? w * 0.96 : w + 0.25, 0.35, shape === "cylinder" || shape === "octagon" ? w * 0.96 : d + 0.25]} />
        <meshStandardMaterial color={accentColor} emissive={accentColor} emissiveIntensity={1.6} />
      </mesh>

      {/* Rooftop antenna mast */}
      <mesh position={[0, h + 3.2, 0]}>
        <cylinderGeometry args={[0.08, 0.16, 6.2, 6]} />
        <meshStandardMaterial color="#cbd5e1" metalness={0.8} roughness={0.25} />
      </mesh>
      <mesh position={[0, h + 6.4, 0]}>
        <sphereGeometry args={[0.18, 6, 6]} />
        <meshBasicMaterial color="#38bdf8" />
      </mesh>

      {/* Plain text company name (NO logo!) on front & boulevard-facing sides */}
      {name && (
        <>
          <Text
            position={[0, signY, faceZ]}
            fontSize={Math.min(1.55, (w * 0.85) / Math.max(4, name.length * 0.56))}
            color="#f8fafc"
            outlineWidth={0.05}
            outlineColor="#0f172a"
            anchorX="center"
            anchorY="middle"
          >
            {name}
          </Text>
          <Text
            position={[x < 0 ? w / 2 + 0.18 : -w / 2 - 0.18, signY, 0]}
            rotation={[0, x < 0 ? Math.PI / 2 : -Math.PI / 2, 0]}
            fontSize={Math.min(1.45, (d * 0.82) / Math.max(4, name.length * 0.56))}
            color="#f8fafc"
            outlineWidth={0.05}
            outlineColor="#0f172a"
            anchorX="center"
            anchorY="middle"
          >
            {name}
          </Text>
        </>
      )}
    </group>
  );
}

/** Instanced unnamed filler glass towers for a dense skyline with minimal draw calls */
function FillerSkyline({ tex }: { tex: THREE.CanvasTexture }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const dummy = new THREE.Object3D();
    const col = new THREE.Color();
    FILLER_TOWERS.forEach((t, i) => {
      dummy.position.set(t.x, t.h / 2, t.z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(t.w, t.h, t.d);
      dummy.updateMatrix();
      ref.current?.setMatrixAt(i, dummy.matrix);
      col.set(t.glassColor);
      ref.current?.setColorAt(i, col);
    });
    if (ref.current) {
      ref.current.instanceMatrix.needsUpdate = true;
      if (ref.current.instanceColor) ref.current.instanceColor.needsUpdate = true;
    }
  }, []);

  return (
    <instancedMesh ref={ref} args={[undefined, undefined, FILLER_TOWERS.length]} castShadow receiveShadow>
      <boxGeometry args={[1, 1, 1]} />
      <meshStandardMaterial map={tex} metalness={0.78} roughness={0.18} envMapIntensity={1.6} />
    </instancedMesh>
  );
}

const CITY_BRANCHES = [
  { ox: 0.34, oy: 2.8, oz: 0.12, rx: 0.14, rz: -0.68, len: 1.5 },
  { ox: -0.32, oy: 2.65, oz: -0.14, rx: -0.2, rz: 0.65, len: 1.45 },
  { ox: 0.08, oy: 2.95, oz: -0.32, rx: -0.68, rz: 0.08, len: 1.4 },
];

const CITY_LEAF_CARDS = [
  { ox: 0, oy: 4.35, oz: 0, rx: 0.12, ry: 0.0, sc: 2.65 },
  { ox: 0, oy: 4.35, oz: 0, rx: -0.1, ry: 1.57, sc: 2.65 },
  { ox: 1.05, oy: 3.65, oz: 0.4, rx: 0.32, ry: 0.5, sc: 2.1 },
  { ox: -1.0, oy: 3.75, oz: 0.45, rx: -0.25, ry: 1.2, sc: 2.15 },
  { ox: 0.32, oy: 3.65, oz: -1.05, rx: 0.2, ry: 2.3, sc: 2.15 },
  { ox: -0.5, oy: 3.55, oz: -0.88, rx: -0.3, ry: 0.9, sc: 1.95 },
  { ox: 0.0, oy: 5.05, oz: 0.12, rx: 1.25, ry: 0.4, sc: 2.1 },
  { ox: 0.18, oy: 3.25, oz: 0.18, rx: -1.15, ry: 1.1, sc: 2.15 },
];

/** Instanced real branching trees with leafy canopies (NO spheres!) that burst into glowing blue blossom at night */
function FuturisticBlueTrees() {
  const trunkRef = useRef<THREE.InstancedMesh>(null);
  const branchRef = useRef<THREE.InstancedMesh>(null);
  const leafRef = useRef<THREE.InstancedMesh>(null);
  const leafMatRef = useRef<THREE.MeshStandardMaterial>(null);

  const leafTex = useMemo(
    () => getLeafCardTexture(["#1e40af", "#2563eb", "#0284c7", "#38bdf8", "#1d4ed8"], 709),
    [],
  );

  useLayoutEffect(() => {
    const dummy = new THREE.Object3D();
    const rot = new THREE.Euler();
    const q = new THREE.Quaternion();
    const baseQ = new THREE.Quaternion();
    const off = new THREE.Vector3();

    CITY_TREES.forEach((t, i) => {
      const ry = i * 1.13;
      dummy.position.set(t.x, 1.85 * t.s, t.z);
      dummy.rotation.set(0, ry, 0);
      dummy.scale.set(t.s, t.s, t.s);
      dummy.updateMatrix();
      trunkRef.current?.setMatrixAt(i, dummy.matrix);

      baseQ.setFromEuler(rot.set(0, ry, 0));

      CITY_BRANCHES.forEach((b, bi) => {
        off.set(b.ox * t.s, b.oy * t.s, b.oz * t.s).applyQuaternion(baseQ);
        dummy.position.set(t.x + off.x, off.y, t.z + off.z);
        q.setFromEuler(rot.set(b.rx, 0, b.rz));
        dummy.quaternion.copy(baseQ).multiply(q);
        dummy.scale.set(t.s, b.len * t.s, t.s);
        dummy.updateMatrix();
        branchRef.current?.setMatrixAt(i * CITY_BRANCHES.length + bi, dummy.matrix);
      });

      CITY_LEAF_CARDS.forEach((lc, ci) => {
        off.set(lc.ox * t.s, lc.oy * t.s, lc.oz * t.s).applyQuaternion(baseQ);
        dummy.position.set(t.x + off.x, off.y, t.z + off.z);
        q.setFromEuler(rot.set(lc.rx, lc.ry, 0));
        dummy.quaternion.copy(baseQ).multiply(q);
        dummy.scale.setScalar(lc.sc * t.s);
        dummy.updateMatrix();
        leafRef.current?.setMatrixAt(i * CITY_LEAF_CARDS.length + ci, dummy.matrix);
      });
    });

    [trunkRef, branchRef, leafRef].forEach((r) => {
      if (r.current) r.current.instanceMatrix.needsUpdate = true;
    });
  }, []);

  // At night, the canopy leaves burst into glowing cyan/blue blossom!
  useFrame(() => {
    if (!leafMatRef.current) return;
    const nf = dayNightState.nightFactor;
    leafMatRef.current.emissiveIntensity = THREE.MathUtils.lerp(0.08, 2.35, nf);
  });

  return (
    <group>
      <instancedMesh ref={trunkRef} args={[undefined, undefined, CITY_TREES.length]} castShadow receiveShadow>
        <cylinderGeometry args={[0.13, 0.29, 3.7, 7]} />
        <meshStandardMaterial color="#4b3a2e" roughness={0.92} />
      </instancedMesh>
      <instancedMesh ref={branchRef} args={[undefined, undefined, CITY_TREES.length * CITY_BRANCHES.length]} castShadow>
        <cylinderGeometry args={[0.05, 0.1, 1.0, 5]} />
        <meshStandardMaterial color="#4b3a2e" roughness={0.94} />
      </instancedMesh>
      <instancedMesh ref={leafRef} args={[undefined, undefined, CITY_TREES.length * CITY_LEAF_CARDS.length]} castShadow receiveShadow>
        <planeGeometry args={[1, 1]} />
        <meshStandardMaterial
          ref={leafMatRef}
          map={leafTex}
          alphaTest={0.36}
          side={THREE.DoubleSide}
          emissive="#38bdf8"
          emissiveIntensity={0.08}
          roughness={0.78}
        />
      </instancedMesh>
    </group>
  );
}

/** Instanced street lights with glowing LED heads */
function StreetLights() {
  const poleRef = useRef<THREE.InstancedMesh>(null);
  const lampRef = useRef<THREE.InstancedMesh>(null);

  useLayoutEffect(() => {
    const dummy = new THREE.Object3D();
    STREET_LIGHTS.forEach((l, i) => {
      dummy.position.set(l.x, 3.1, l.z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      poleRef.current?.setMatrixAt(i, dummy.matrix);

      dummy.position.set(l.x + l.armDir * 0.75, 6.25, l.z);
      dummy.updateMatrix();
      lampRef.current?.setMatrixAt(i, dummy.matrix);
    });
    if (poleRef.current) poleRef.current.instanceMatrix.needsUpdate = true;
    if (lampRef.current) lampRef.current.instanceMatrix.needsUpdate = true;
  }, []);

  return (
    <group>
      <instancedMesh ref={poleRef} args={[undefined, undefined, STREET_LIGHTS.length]} castShadow>
        <cylinderGeometry args={[0.07, 0.11, 6.2, 6]} />
        <meshStandardMaterial color="#334155" metalness={0.7} roughness={0.35} />
      </instancedMesh>
      <instancedMesh ref={lampRef} args={[undefined, undefined, STREET_LIGHTS.length]}>
        <boxGeometry args={[1.4, 0.12, 0.34]} />
        <meshStandardMaterial color="#e0f2fe" emissive="#7dd3fc" emissiveIntensity={1.8} />
      </instancedMesh>
    </group>
  );
}

/** Real streets, pavements, curb lines, and zebra crossings */
function CityStreets() {
  const asphalt = useMemo(() => new THREE.MeshStandardMaterial({ color: "#334155", roughness: 0.88 }), []);
  const pavement = useMemo(() => new THREE.MeshStandardMaterial({ color: "#94a3b8", roughness: 0.78 }), []);
  const marking = useMemo(() => new THREE.MeshBasicMaterial({ color: "#e2e8f0" }), []);
  const cyanStrip = useMemo(() => new THREE.MeshBasicMaterial({ color: "#38bdf8" }), []);

  useEffect(
    () => () => {
      asphalt.dispose();
      pavement.dispose();
      marking.dispose();
      cyanStrip.dispose();
    },
    [asphalt, pavement, marking, cyanStrip],
  );

  return (
    <group>
      {/* City Concrete Plaza Base (104m x 108m) */}
      <mesh position={[0, 0.03, -34]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[104, 108]} />
        <meshStandardMaterial color="#475569" roughness={0.9} />
      </mesh>

      {/* Main N-S Boulevard asphalt (x ∈ [-5, 5], z ∈ [-80, 20]) */}
      <mesh position={[0, 0.05, -30]} rotation={[-Math.PI / 2, 0, 0]} material={asphalt} receiveShadow>
        <planeGeometry args={[10, 100]} />
      </mesh>
      {/* Boulevard pavements (East & West) */}
      <mesh position={[-6.6, 0.08, -30]} material={pavement} receiveShadow>
        <boxGeometry args={[3.2, 0.14, 100]} />
      </mesh>
      <mesh position={[6.6, 0.08, -30]} material={pavement} receiveShadow>
        <boxGeometry args={[3.2, 0.14, 100]} />
      </mesh>
      {/* Subtle futuristic glowing curb lines */}
      <mesh position={[-5.02, 0.155, -30]} material={cyanStrip}>
        <boxGeometry args={[0.08, 0.02, 98]} />
      </mesh>
      <mesh position={[5.02, 0.155, -30]} material={cyanStrip}>
        <boxGeometry args={[0.08, 0.02, 98]} />
      </mesh>

      {/* Cross Avenue 1: South Avenue (z = -18, 8m wide) */}
      <mesh position={[0, 0.055, -18]} rotation={[-Math.PI / 2, 0, 0]} material={asphalt} receiveShadow>
        <planeGeometry args={[96, 8]} />
      </mesh>
      <mesh position={[0, 0.085, -12.75]} material={pavement} receiveShadow>
        <boxGeometry args={[96, 0.14, 2.5]} />
      </mesh>
      <mesh position={[0, 0.085, -23.25]} material={pavement} receiveShadow>
        <boxGeometry args={[96, 0.14, 2.5]} />
      </mesh>

      {/* Cross Avenue 2: North Avenue (z = -52, 8m wide) */}
      <mesh position={[0, 0.055, -52]} rotation={[-Math.PI / 2, 0, 0]} material={asphalt} receiveShadow>
        <planeGeometry args={[96, 8]} />
      </mesh>
      <mesh position={[0, 0.085, -46.75]} material={pavement} receiveShadow>
        <boxGeometry args={[96, 0.14, 2.5]} />
      </mesh>
      <mesh position={[0, 0.085, -57.25]} material={pavement} receiveShadow>
        <boxGeometry args={[96, 0.14, 2.5]} />
      </mesh>

      {/* Dashed center lane markings along Main Boulevard */}
      {Array.from({ length: 16 }).map((_, i) => (
        <mesh key={i} position={[0, 0.065, 16 - i * 6]} rotation={[-Math.PI / 2, 0, 0]} material={marking}>
          <planeGeometry args={[0.24, 2.6]} />
        </mesh>
      ))}

      {/* Zebra crossings at South Ave and North Ave intersections */}
      {[-14.5, -21.5, -48.5, -55.5].map((cz, ri) => (
        <group key={ri} position={[0, 0.07, cz]}>
          {[-3.6, -2.4, -1.2, 0, 1.2, 2.4, 3.6].map((cx, si) => (
            <mesh key={si} position={[cx, 0, 0]} rotation={[-Math.PI / 2, 0, 0]} material={marking}>
              <planeGeometry args={[0.62, 2.0]} />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
}

/** Tall concrete boundary wall with glowing digital panels + city gate at z=+20 (45m from Base Camp) */
function BoundaryWall() {
  const panelTex = useMemo(() => createDigitalPanelTexture(), []);
  useEffect(() => () => panelTex.dispose(), [panelTex]);

  const wallH = 6.2;
  const segments: { x: number; z: number; len: number; ry: number; panels: number }[] = [
    // Front wall left & right leaving wide 16m open entrance gate (x ∈ [-8, 8])
    { x: -30, z: CITY_BOUNDS.maxZ, len: 44, ry: 0, panels: 4 },
    { x: 30, z: CITY_BOUNDS.maxZ, len: 44, ry: 0, panels: 4 },
    // Back wall
    { x: 0, z: CITY_BOUNDS.minZ, len: 104, ry: 0, panels: 8 },
    // West & East perimeter walls
    { x: CITY_BOUNDS.minX, z: -34, len: 108, ry: Math.PI / 2, panels: 8 },
    { x: CITY_BOUNDS.maxX, z: -34, len: 108, ry: Math.PI / 2, panels: 8 },
  ];

  return (
    <group>
      {segments.map((s, idx) => (
        <group key={idx} position={[s.x, 0, s.z]} rotation={[0, s.ry, 0]}>
          <RigidBody type="fixed">
            <mesh position={[0, wallH / 2, 0]} castShadow receiveShadow userData={{ camCollider: true }}>
              <boxGeometry args={[s.len, wallH, 1.1]} />
              <meshStandardMaterial color="#64748b" roughness={0.85} metalness={0.18} />
            </mesh>
          </RigidBody>
          {/* Glowing top trim rail */}
          <mesh position={[0, wallH + 0.12, 0]}>
            <boxGeometry args={[s.len, 0.2, 1.2]} />
            <meshStandardMaterial color="#38bdf8" emissive="#0284c7" emissiveIntensity={1.4} />
          </mesh>
          {/* Digital display panels along inner & outer faces */}
          {Array.from({ length: s.panels }).map((_, pi) => {
            const px = -s.len / 2 + (pi + 0.5) * (s.len / s.panels);
            return (
              <group key={pi} position={[px, wallH * 0.52, 0]}>
                <mesh position={[0, 0, 0.58]}>
                  <planeGeometry args={[5.4, 2.0]} />
                  <meshBasicMaterial map={panelTex} />
                </mesh>
                <mesh position={[0, 0, -0.58]} rotation={[0, Math.PI, 0]}>
                  <planeGeometry args={[5.4, 2.0]} />
                  <meshBasicMaterial map={panelTex} />
                </mesh>
              </group>
            );
          })}
        </group>
      ))}

      {/* Futuristic City Entrance Gate Arch at (0, +20) */}
      <group position={[0, 0, CITY_BOUNDS.maxZ]}>
        <RigidBody type="fixed">
          <mesh position={[-8.2, 4.8, 0]} castShadow userData={{ camCollider: true }}>
            <boxGeometry args={[1.6, 9.6, 1.8]} />
            <meshStandardMaterial color="#1e293b" metalness={0.6} roughness={0.35} />
          </mesh>
          <mesh position={[8.2, 4.8, 0]} castShadow userData={{ camCollider: true }}>
            <boxGeometry args={[1.6, 9.6, 1.8]} />
            <meshStandardMaterial color="#1e293b" metalness={0.6} roughness={0.35} />
          </mesh>
        </RigidBody>
        <mesh position={[0, 9.2, 0]} castShadow>
          <boxGeometry args={[18.2, 1.8, 2.0]} />
          <meshStandardMaterial color="#0f172a" metalness={0.65} roughness={0.3} />
        </mesh>
        <mesh position={[0, 8.28, 0]}>
          <boxGeometry args={[16.2, 0.16, 2.06]} />
          <meshStandardMaterial color="#38bdf8" emissive="#0ea5e9" emissiveIntensity={2.0} />
        </mesh>
        {/* Small required disclaimer note at the city gate (no "Burlington" hoarding!) */}
        <mesh position={[12.8, 1.5, 0.85]}>
          <boxGeometry args={[5.8, 0.85, 0.12]} />
          <meshStandardMaterial color="#0f172a" roughness={0.6} />
        </mesh>
        <Text position={[12.8, 1.5, 0.94]} fontSize={0.21} maxWidth={5.4} color="#e2e8f0" anchorX="center" anchorY="middle" textAlign="center">
          Company names are for scenery only. No affiliation.
        </Text>
      </group>
    </group>
  );
}

/** City benches along the way in */
function CityBenches() {
  return (
    <group>
      {CITY_LANDMARKS.benches.map((b, i) => (
        <group key={i} position={[b.x, 0.15, b.z]} rotation={[0, b.ry, 0]}>
          <RigidBody type="fixed">
            <mesh position={[0, 0.44, 0]} castShadow receiveShadow>
              <boxGeometry args={[2.3, 0.1, 0.62]} />
              <meshStandardMaterial color="#9a5b2e" roughness={0.78} />
            </mesh>
          </RigidBody>
          <mesh position={[0, 0.84, -0.26]} rotation={[-0.14, 0, 0]} castShadow>
            <boxGeometry args={[2.3, 0.48, 0.08]} />
            <meshStandardMaterial color="#7c4a26" roughness={0.82} />
          </mesh>
          <mesh position={[-0.9, 0.22, 0]} castShadow>
            <boxGeometry args={[0.14, 0.44, 0.56]} />
            <meshStandardMaterial color="#1e293b" metalness={0.6} roughness={0.4} />
          </mesh>
          <mesh position={[0.9, 0.22, 0]} castShadow>
            <boxGeometry args={[0.14, 0.44, 0.56]} />
            <meshStandardMaterial color="#1e293b" metalness={0.6} roughness={0.4} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/** Bus Stop shelter (plain name "Bus Stop") */
function BusStop({ onClick }: { onClick?: ClickHandler }) {
  return (
    <group position={[CITY_LANDMARKS.busStop.x, 0.15, CITY_LANDMARKS.busStop.z]} rotation={[0, Math.PI / 2, 0]} onClick={onClick}>
      <RigidBody type="fixed">
        <mesh position={[0, 1.45, -1.05]} castShadow userData={{ camCollider: true }}>
          <boxGeometry args={[5.0, 2.9, 0.22]} />
          <meshStandardMaterial color="#1e293b" roughness={0.5} metalness={0.55} />
        </mesh>
      </RigidBody>
      <mesh position={[0, 2.95, -0.15]} castShadow>
        <boxGeometry args={[5.2, 0.22, 2.2]} />
        <meshStandardMaterial color="#0f172a" roughness={0.4} metalness={0.6} />
      </mesh>
      <mesh position={[0, 2.86, 0.92]}>
        <boxGeometry args={[5.0, 0.08, 0.08]} />
        <meshStandardMaterial color="#38bdf8" emissive="#0ea5e9" emissiveIntensity={1.6} />
      </mesh>
      {/* Glass side panels */}
      <mesh position={[-2.42, 1.45, -0.15]}>
        <boxGeometry args={[0.08, 2.6, 1.7]} />
        <meshStandardMaterial color="#bae6fd" transparent opacity={0.42} metalness={0.4} roughness={0.1} />
      </mesh>
      <mesh position={[2.42, 1.45, -0.15]}>
        <boxGeometry args={[0.08, 2.6, 1.7]} />
        <meshStandardMaterial color="#bae6fd" transparent opacity={0.42} metalness={0.4} roughness={0.1} />
      </mesh>
      {/* Waiting bench */}
      <mesh position={[0, 0.45, -0.58]} castShadow>
        <boxGeometry args={[3.4, 0.1, 0.48]} />
        <meshStandardMaterial color="#9a5b2e" roughness={0.8} />
      </mesh>
      <Text position={[0, 2.25, -0.9]} fontSize={0.38} color="#f8fafc" anchorX="center" anchorY="middle">
        Bus Stop
      </Text>
    </group>
  );
}

/** Large open 5-storey Burlington School campus (19m tall = exact half of the 38m Google tower!) with yard & flagpole */
function BurlingtonSchool({ onClick }: { onClick?: ClickHandler }) {
  const floors = [0, 1, 2, 3, 4];
  return (
    <group position={[CITY_LANDMARKS.school.x, 0, CITY_LANDMARKS.school.z]} onClick={onClick}>
      {/* Open paved school yard */}
      <mesh position={[2.2, 0.06, 0]} receiveShadow>
        <boxGeometry args={[16.8, 0.12, 12.6]} />
        <meshStandardMaterial color="#cbd5e1" roughness={0.82} />
      </mesh>
      {/* Low courtyard edge wall leaving wide open front entrance toward Main Boulevard */}
      <mesh position={[10.4, 0.45, -4.4]}>
        <boxGeometry args={[0.3, 0.9, 3.8]} />
        <meshStandardMaterial color="#475569" roughness={0.8} />
      </mesh>
      <mesh position={[10.4, 0.45, 4.4]}>
        <boxGeometry args={[0.3, 0.9, 3.8]} />
        <meshStandardMaterial color="#475569" roughness={0.8} />
      </mesh>
      {/* Main 5-storey open school building (height = 19.0m = half of 38m Google tower!) */}
      <RigidBody type="fixed">
        <mesh position={[-1.5, 9.5, 0]} castShadow receiveShadow userData={{ camCollider: true }}>
          <boxGeometry args={[11.2, 19.0, 9.8]} />
          <meshStandardMaterial color="#e2e8f0" roughness={0.78} />
        </mesh>
      </RigidBody>
      {/* Floor slab bands & wide classroom windows on every floor */}
      {floors.map((f) => {
        const fy = 2.0 + f * 3.65;
        return (
          <group key={f} position={[0, fy, 0]}>
            <mesh position={[-1.5, -1.55, 0]}>
              <boxGeometry args={[11.5, 0.28, 10.1]} />
              <meshStandardMaterial color="#1e3a8a" roughness={0.55} />
            </mesh>
            {/* Front boulevard-facing glass windows */}
            {[-3.0, 0, 3.0].map((wz, wi) => (
              <mesh key={wi} position={[4.14, 0.15, wz]}>
                <boxGeometry args={[0.1, 2.0, 2.2]} />
                <meshStandardMaterial color="#0284c7" metalness={0.75} roughness={0.16} />
              </mesh>
            ))}
          </group>
        );
      })}
      {/* Double-height covered main entrance portico */}
      <mesh position={[5.6, 5.2, 0]} castShadow>
        <boxGeometry args={[3.4, 0.35, 5.8]} />
        <meshStandardMaterial color="#1e3a8a" roughness={0.55} />
      </mesh>
      {[-2.4, 2.4].map((cz, i) => (
        <mesh key={i} position={[7.0, 2.6, cz]} castShadow>
          <cylinderGeometry args={[0.2, 0.24, 5.2, 10]} />
          <meshStandardMaterial color="#f8fafc" roughness={0.5} />
        </mesh>
      ))}
      <mesh position={[4.16, 2.1, 0]}>
        <boxGeometry args={[0.12, 4.0, 3.6]} />
        <meshStandardMaterial color="#bae6fd" transparent opacity={0.5} metalness={0.5} roughness={0.12} />
      </mesh>
      {/* Roof parapet crown */}
      <mesh position={[-1.5, 19.3, 0]} castShadow>
        <boxGeometry args={[11.8, 0.65, 10.4]} />
        <meshStandardMaterial color="#1e3a8a" roughness={0.6} />
      </mesh>
      {/* Schoolyard Flagpole */}
      <group position={[8.2, 0.1, -3.0]}>
        <mesh position={[0, 4.5, 0]}>
          <cylinderGeometry args={[0.06, 0.1, 9.0, 6]} />
          <meshStandardMaterial color="#e2e8f0" metalness={0.8} roughness={0.25} />
        </mesh>
        <mesh position={[0.75, 8.3, 0]}>
          <boxGeometry args={[1.4, 0.85, 0.05]} />
          <meshStandardMaterial color="#0284c7" />
        </mesh>
      </group>
      <Text position={[4.3, 18.2, 0]} rotation={[0, Math.PI / 2, 0]} fontSize={0.78} color="#0f172a" anchorX="center" anchorY="middle">
        Burlington School
      </Text>
    </group>
  );
}

export function CitySkyline({
  onSchoolClick,
  onBusStopClick,
}: {
  onSchoolClick?: ClickHandler;
  onBusStopClick?: ClickHandler;
}) {
  const glassTex = useMemo(() => createGlassFacadeTexture("#38bdf8", "rgba(15,23,42,0.75)"), []);
  useEffect(() => () => glassTex.dispose(), [glassTex]);

  return (
    <group>
      <CityStreets />
      <StreetLights />
      <FuturisticBlueTrees />
      <BoundaryWall />
      <CityBenches />
      <BusStop onClick={onBusStopClick} />
      <BurlingtonSchool onClick={onSchoolClick} />

      {NAMED_TOWERS.map((t) => (
        <GlassTower key={t.id} spec={t} tex={glassTex} />
      ))}
      <FillerSkyline tex={glassTex} />
    </group>
  );
}
