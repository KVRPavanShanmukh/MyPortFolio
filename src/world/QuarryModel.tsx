import { useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import {
  getConcreteTexture,
  getCorrugatedMetalTexture,
  getQuarryFlagTexture,
  getSandstoneTexture,
  getSiloMetalTexture,
  getWoodTexture,
  mulberry32,
} from "./proceduralTextures";

/** Create a weathered, organically beveled rock block (never a plain sharp cube) */
function makeRockBlockGeo(w: number, h: number, d: number, seed: number, wobble = 0.22): THREE.BufferGeometry {
  const geo = new THREE.BoxGeometry(w, h, d, 4, 3, 4);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const rng = mulberry32(seed);
  const phaseA = rng() * 10;
  const phaseB = rng() * 10;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);
    const nx = x / (w * 0.5 || 1);
    const ny = y / (h * 0.5 || 1);
    const nz = z / (d * 0.5 || 1);
    // Softly chamfer corners and edges
    const edge = Math.max(Math.abs(nx), Math.abs(ny), Math.abs(nz));
    const roundPull = 1 - Math.max(0, (nx * nx + ny * ny + nz * nz - 1.15)) * 0.14;
    // Stratified organic rock noise
    const n =
      Math.sin(x * 1.1 + phaseA) * Math.cos(z * 1.25 + phaseB) * 0.55 +
      Math.sin(y * 2.8 + x * 0.9) * 0.35 +
      (Math.sin(z * 2.1 - y * 1.9 + phaseA) * 0.25);
    const damp = edge > 0.92 ? 1 : 0.65;
    x *= roundPull + n * wobble * 0.35 * damp;
    z *= roundPull + n * wobble * 0.35 * damp;
    // Slight inward taper near top for natural cliff stepping
    if (ny > 0.65) {
      x *= 0.93;
      z *= 0.93;
    }
    y += Math.sin(x * 1.4 + z * 1.3 + phaseB) * Math.min(0.18, h * 0.08);
    pos.setXYZ(i, x, y, z);
  }
  geo.computeVertexNormals();
  return geo;
}

/** Build a curved rail tube along the mine-cart track curve */
function getMineTrackCurve(): THREE.CatmullRomCurve3 {
  return new THREE.CatmullRomCurve3([
    new THREE.Vector3(3.15, 0.24, 0.25), // deep inside tunnel mouth
    new THREE.Vector3(2.45, 0.24, 2.25), // portal threshold
    new THREE.Vector3(1.2, 0.24, 3.85), // mine cart position (unobstructed!)
    new THREE.Vector3(-0.75, 0.24, 5.1), // curving left across pit
    new THREE.Vector3(-3.0, 0.24, 6.0), // outer bumper end
  ]);
}

function SiloTower({
  position,
  bodyHeight,
  radius,
  legHeight,
  ladderSide,
  stencilRotY,
  siloMat,
  darkSteelMat,
  rustSteelMat,
  yellowMat,
  concreteMat,
  withLadder = true,
}: {
  position: [number, number, number];
  bodyHeight: number;
  radius: number;
  legHeight: number;
  ladderSide: -1 | 1;
  stencilRotY: number;
  siloMat: THREE.Material;
  darkSteelMat: THREE.Material;
  rustSteelMat: THREE.Material;
  yellowMat: THREE.Material;
  concreteMat: THREE.Material;
  withLadder?: boolean;
}) {
  const hopperH = 1.05;
  const bodyBottomY = legHeight;
  const bodyCenterY = bodyBottomY + bodyHeight / 2;
  const topY = bodyBottomY + bodyHeight;

  const legOffsets: [number, number][] = [
    [-radius * 0.72, -radius * 0.72],
    [radius * 0.72, -radius * 0.72],
    [-radius * 0.72, radius * 0.72],
    [radius * 0.72, radius * 0.72],
  ];

  const bandYs = [0.18, 0.44, 0.7, 0.94].map((t) => bodyBottomY + bodyHeight * t);
  const rungCount = Math.floor((topY - 0.15) / 0.34);

  return (
    <group position={position}>
      {/* Concrete base plinth */}
      <mesh position={[0, 0.16, 0]} material={concreteMat} castShadow receiveShadow>
        <boxGeometry args={[radius * 2.15, 0.32, radius * 2.15]} />
      </mesh>

      {/* 4 steel trestle columns + cross X-braces */}
      {legOffsets.map(([lx, lz], i) => (
        <mesh key={i} position={[lx, legHeight / 2 + 0.16, lz]} material={darkSteelMat} castShadow>
          <boxGeometry args={[0.18, legHeight, 0.18]} />
        </mesh>
      ))}
      {/* Horizontal tie beams around trestle */}
      {[0.45, legHeight - 0.05].map((ty, ti) => (
        <group key={ti}>
          <mesh position={[0, ty, radius * 0.72]} material={darkSteelMat} castShadow>
            <boxGeometry args={[radius * 1.5, 0.12, 0.12]} />
          </mesh>
          <mesh position={[0, ty, -radius * 0.72]} material={darkSteelMat} castShadow>
            <boxGeometry args={[radius * 1.5, 0.12, 0.12]} />
          </mesh>
          <mesh position={[radius * 0.72, ty, 0]} material={darkSteelMat} castShadow>
            <boxGeometry args={[0.12, 0.12, radius * 1.5]} />
          </mesh>
          <mesh position={[-radius * 0.72, ty, 0]} material={darkSteelMat} castShadow>
            <boxGeometry args={[0.12, 0.12, radius * 1.5]} />
          </mesh>
        </group>
      ))}
      {/* X-bracing diagonals on front & back */}
      {[-1, 1].map((side) => (
        <group key={side} position={[0, legHeight * 0.52 + 0.1, side * radius * 0.72]}>
          <mesh rotation={[0, 0, 0.68]} material={rustSteelMat} castShadow>
            <boxGeometry args={[0.08, legHeight * 1.25, 0.08]} />
          </mesh>
          <mesh rotation={[0, 0, -0.68]} material={rustSteelMat} castShadow>
            <boxGeometry args={[0.08, legHeight * 1.25, 0.08]} />
          </mesh>
        </group>
      ))}
      {/* Side X-bracing */}
      {[-1, 1].map((side) => (
        <group key={side} position={[side * radius * 0.72, legHeight * 0.52 + 0.1, 0]}>
          <mesh rotation={[0.68, 0, 0]} material={rustSteelMat} castShadow>
            <boxGeometry args={[0.08, legHeight * 1.25, 0.08]} />
          </mesh>
          <mesh rotation={[-0.68, 0, 0]} material={rustSteelMat} castShadow>
            <boxGeometry args={[0.08, legHeight * 1.25, 0.08]} />
          </mesh>
        </group>
      ))}

      {/* Conical discharge hopper + bottom chute */}
      <mesh position={[0, bodyBottomY - hopperH / 2 + 0.08, 0]} material={rustSteelMat} castShadow>
        <cylinderGeometry args={[radius * 0.96, 0.34, hopperH, 16]} />
      </mesh>
      <mesh position={[0, bodyBottomY - hopperH - 0.12, 0]} material={darkSteelMat}>
        <cylinderGeometry args={[0.26, 0.22, 0.38, 10]} />
      </mesh>

      {/* Main corrugated/rusted silo cylinder */}
      <mesh position={[0, bodyCenterY, 0]} rotation={[0, stencilRotY, 0]} material={siloMat} castShadow receiveShadow>
        <cylinderGeometry args={[radius, radius * 1.01, bodyHeight, 24]} />
      </mesh>

      {/* Raised steel hoop bands */}
      {bandYs.map((by, bi) => (
        <mesh key={bi} position={[0, by, 0]} rotation={[Math.PI / 2, 0, 0]} material={rustSteelMat} castShadow>
          <torusGeometry args={[radius + 0.025, 0.055, 8, 28]} />
        </mesh>
      ))}

      {/* Stepped top cap dome & machinery */}
      <mesh position={[0, topY + 0.1, 0]} material={darkSteelMat} castShadow>
        <cylinderGeometry args={[radius * 1.04, radius * 1.04, 0.2, 24]} />
      </mesh>
      <mesh position={[0, topY + 0.34, 0]} material={rustSteelMat} castShadow>
        <cylinderGeometry args={[radius * 0.86, radius * 0.98, 0.34, 20]} />
      </mesh>
      <mesh position={[0, topY + 0.65, 0]} material={darkSteelMat} castShadow>
        <cylinderGeometry args={[radius * 0.42, radius * 0.48, 0.46, 14]} />
      </mesh>
      {/* Exhaust stacks / vents */}
      <mesh position={[radius * 0.38, topY + 0.98, -0.2]} material={rustSteelMat} castShadow>
        <cylinderGeometry args={[0.11, 0.12, 0.78, 8]} />
      </mesh>
      <mesh position={[-radius * 0.35, topY + 0.78, 0.3]} material={darkSteelMat} castShadow>
        <cylinderGeometry args={[0.16, 0.16, 0.45, 10]} />
      </mesh>

      {/* Yellow top safety guardrail ring & stanchions */}
      <mesh position={[0, topY + 0.62, 0]} rotation={[Math.PI / 2, 0, 0]} material={yellowMat}>
        <torusGeometry args={[radius * 0.96, 0.04, 6, 24]} />
      </mesh>
      <mesh position={[0, topY + 0.36, 0]} rotation={[Math.PI / 2, 0, 0]} material={yellowMat}>
        <torusGeometry args={[radius * 0.96, 0.032, 6, 24]} />
      </mesh>
      {Array.from({ length: 10 }).map((_, i) => {
        const a = (i / 10) * Math.PI * 2;
        return (
          <mesh
            key={i}
            position={[Math.cos(a) * radius * 0.96, topY + 0.39, Math.sin(a) * radius * 0.96]}
            material={yellowMat}
          >
            <cylinderGeometry args={[0.028, 0.028, 0.56, 6]} />
          </mesh>
        );
      })}

      {/* External vertical steel ladder with side rails, rungs, and safety hoops */}
      {withLadder && (
        <group position={[ladderSide * (radius + 0.18), 0, 0.25]}>
          <mesh position={[0, topY / 2 + 0.1, -0.19]} material={darkSteelMat} castShadow>
            <cylinderGeometry args={[0.03, 0.03, topY + 0.3, 6]} />
          </mesh>
          <mesh position={[0, topY / 2 + 0.1, 0.19]} material={darkSteelMat} castShadow>
            <cylinderGeometry args={[0.03, 0.03, topY + 0.3, 6]} />
          </mesh>
          {Array.from({ length: rungCount }).map((_, ri) => (
            <mesh
              key={ri}
              position={[0, 0.35 + ri * 0.34, 0]}
              rotation={[Math.PI / 2, 0, 0]}
              material={rustSteelMat}
            >
              <cylinderGeometry args={[0.018, 0.018, 0.38, 6]} />
            </mesh>
          ))}
          {/* Protective ladder cage hoops on upper half */}
          {[0.58, 0.72, 0.86].map((f, hi) => (
            <mesh
              key={hi}
              position={[ladderSide * 0.14, topY * f, 0]}
              rotation={[Math.PI / 2, 0, 0]}
              material={darkSteelMat}
            >
              <torusGeometry args={[0.28, 0.02, 5, 12, Math.PI]} />
            </mesh>
          ))}
        </group>
      )}

      {/* External vertical transfer pipe down the side */}
      <mesh position={[-ladderSide * (radius + 0.16), bodyCenterY - 0.15, -0.35]} material={rustSteelMat} castShadow>
        <cylinderGeometry args={[0.09, 0.09, bodyHeight + 1.2, 8]} />
      </mesh>
      <mesh
        position={[-ladderSide * (radius + 0.05), topY - 0.25, -0.35]}
        rotation={[0, 0, Math.PI / 2]}
        material={rustSteelMat}
      >
        <cylinderGeometry args={[0.09, 0.09, 0.28, 8]} />
      </mesh>
    </group>
  );
}

/** Small weathered yellow-ochre excavator prop matching quarry.glb lower pit */
function MiniExcavator({ position, rotationY = 0 }: { position: [number, number, number]; rotationY?: number }) {
  const yellowMat = useMemo(() => new THREE.MeshStandardMaterial({ color: "#9c7936", roughness: 0.78, metalness: 0.25 }), []);
  const darkMat = useMemo(() => new THREE.MeshStandardMaterial({ color: "#2d2a27", roughness: 0.85, metalness: 0.4 }), []);
  const rustMat = useMemo(() => new THREE.MeshStandardMaterial({ color: "#5c4028", roughness: 0.88, metalness: 0.35 }), []);

  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* Twin crawler tracks */}
      {[-0.52, 0.52].map((tz, i) => (
        <mesh key={i} position={[0, 0.24, tz]} material={darkMat} castShadow receiveShadow>
          <boxGeometry args={[2.1, 0.42, 0.36]} />
        </mesh>
      ))}
      {/* Undercarriage & rotating turret */}
      <mesh position={[0, 0.52, 0]} material={rustMat} castShadow>
        <boxGeometry args={[1.3, 0.28, 1.05]} />
      </mesh>
      <mesh position={[-0.18, 0.92, 0]} material={yellowMat} castShadow>
        <boxGeometry args={[1.55, 0.58, 1.15]} />
      </mesh>
      {/* Cab */}
      <mesh position={[0.15, 1.48, -0.18]} material={yellowMat} castShadow>
        <boxGeometry args={[0.92, 0.82, 0.72]} />
      </mesh>
      <mesh position={[0.62, 1.5, -0.18]} material={darkMat}>
        <boxGeometry args={[0.06, 0.56, 0.54]} />
      </mesh>
      {/* Articulated Boom + Stick + Bucket */}
      <group position={[0.62, 0.98, 0.16]} rotation={[0, 0, -0.58]}>
        <mesh position={[0.85, 0, 0]} material={yellowMat} castShadow>
          <boxGeometry args={[1.9, 0.22, 0.2]} />
        </mesh>
        <group position={[1.72, 0, 0]} rotation={[0, 0, 1.25]}>
          <mesh position={[0.65, 0, 0]} material={yellowMat} castShadow>
            <boxGeometry args={[1.38, 0.17, 0.16]} />
          </mesh>
          <mesh position={[1.38, -0.12, 0]} rotation={[0, 0, -0.6]} material={rustMat} castShadow>
            <boxGeometry args={[0.52, 0.42, 0.58]} />
          </mesh>
        </group>
      </group>
    </group>
  );
}

/**
 * Hand-crafted Quarry landmark built faithfully from `assets-raw/generated/quarry.glb`.
 * Hero face faces +Z (toward Base Camp). Completely grounded at y=0 with no floating underside.
 */
export function HandcraftedQuarry({ position = [0, 0, -2], rotationY = 0, scale = 1 }: {
  position?: [number, number, number];
  rotationY?: number;
  scale?: number;
}) {
  const flagRef = useRef<THREE.Mesh>(null);

  const mats = useMemo(() => {
    const sandstoneTex = getSandstoneTexture(2, 1.2);
    const concreteTex = getConcreteTexture(2.5, 1.2);
    const siloStencilTex = getSiloMetalTexture(true);
    const corrugatedTex = getCorrugatedMetalTexture("#625e57", 0.6);
    const woodTex = getWoodTexture("#563e2a", "#322216");
    const flagTex = getQuarryFlagTexture();

    return {
      rockWarm: new THREE.MeshStandardMaterial({ map: sandstoneTex, color: "#ecc99c", roughness: 0.94 }),
      rockMid: new THREE.MeshStandardMaterial({ map: sandstoneTex, color: "#d4ab78", roughness: 0.95 }),
      rockDark: new THREE.MeshStandardMaterial({ map: sandstoneTex, color: "#b28a5e", roughness: 0.96 }),
      concrete: new THREE.MeshStandardMaterial({ map: concreteTex, color: "#c2beb4", roughness: 0.88 }),
      concreteDark: new THREE.MeshStandardMaterial({ map: concreteTex, color: "#9ba09f", roughness: 0.86 }),
      silo: new THREE.MeshStandardMaterial({ map: siloStencilTex, roughness: 0.6, metalness: 0.42 }),
      darkSteel: new THREE.MeshStandardMaterial({ color: "#4d4640", roughness: 0.72, metalness: 0.5 }),
      rustSteel: new THREE.MeshStandardMaterial({ color: "#855535", roughness: 0.82, metalness: 0.35 }),
      corrugated: new THREE.MeshStandardMaterial({ map: corrugatedTex, color: "#989289", roughness: 0.78, metalness: 0.28 }),
      wood: new THREE.MeshStandardMaterial({ map: woodTex, color: "#9a7652", roughness: 0.88 }),
      yellow: new THREE.MeshStandardMaterial({ color: "#cfa82f", roughness: 0.58, metalness: 0.22 }),
      crateGreen: new THREE.MeshStandardMaterial({ color: "#465c40", roughness: 0.85 }),
      crateDark: new THREE.MeshStandardMaterial({ color: "#364433", roughness: 0.88 }),
      drumRust: new THREE.MeshStandardMaterial({ color: "#7d4928", roughness: 0.82, metalness: 0.28 }),
      drumYellow: new THREE.MeshStandardMaterial({ color: "#c4a02c", roughness: 0.65, metalness: 0.22 }),
      tarp: new THREE.MeshStandardMaterial({ color: "#7e8273", roughness: 0.92, side: THREE.DoubleSide }),
      glassDark: new THREE.MeshStandardMaterial({ color: "#232d35", roughness: 0.35, metalness: 0.3 }),
      ore: new THREE.MeshStandardMaterial({ color: "#5e4835", roughness: 0.95 }),
      tunnelVoid: new THREE.MeshStandardMaterial({ color: "#15100c", roughness: 1.0 }),
      weed: new THREE.MeshStandardMaterial({ color: "#788547", roughness: 0.92 }),
      flag: new THREE.MeshStandardMaterial({ map: flagTex, roughness: 0.88, side: THREE.DoubleSide }),
    };
  }, []);

  // Layered cliff mass blocks — all solidly seated into y = -0.35
  const cliffBlocks = useMemo(() => {
    const specs: { x: number; y: number; z: number; w: number; h: number; d: number; tone: number; seed: number }[] = [
      // Core solid lower foundation mass (ensures ZERO floating/hollow underside from any angle)
      { x: 0, y: 1.5, z: -3.2, w: 15.2, h: 3.7, d: 8.6, tone: 1, seed: 101 },
      { x: -1.4, y: 3.4, z: -3.6, w: 13.6, h: 3.8, d: 7.4, tone: 0, seed: 102 },
      // Upper cliff block supporting silos & control house (deck top y = 6.6)
      { x: -1.2, y: 5.05, z: -3.5, w: 12.6, h: 3.1, d: 6.8, tone: 0, seed: 103 },
      { x: 3.6, y: 4.85, z: -2.4, w: 5.2, h: 3.5, d: 5.6, tone: 1, seed: 104 },
      // Back wall layered buttresses (-Z face matching quarry_ref_front.png)
      { x: -5.6, y: 2.2, z: -6.9, w: 3.6, h: 5.1, d: 2.6, tone: 0, seed: 110 },
      { x: -2.4, y: 2.6, z: -7.1, w: 3.4, h: 5.8, d: 2.5, tone: 1, seed: 111 },
      { x: 1.2, y: 2.5, z: -7.0, w: 3.6, h: 5.6, d: 2.6, tone: 0, seed: 112 },
      { x: 4.8, y: 2.3, z: -6.6, w: 3.8, h: 5.2, d: 2.8, tone: 2, seed: 113 },
      { x: -4.2, y: 5.2, z: -6.6, w: 3.8, h: 2.8, d: 2.0, tone: 1, seed: 114 },
      { x: 0.4, y: 5.3, z: -6.5, w: 4.4, h: 2.6, d: 2.1, tone: 0, seed: 115 },
      { x: 4.3, y: 5.1, z: -6.1, w: 3.6, h: 2.5, d: 2.2, tone: 1, seed: 116 },
      // Left cliff stepped terraces (-X face)
      { x: -7.3, y: 1.6, z: -3.0, w: 3.0, h: 3.9, d: 5.8, tone: 0, seed: 120 },
      { x: -6.6, y: 4.0, z: -3.2, w: 2.8, h: 2.8, d: 4.8, tone: 1, seed: 121 },
      { x: -6.2, y: 1.2, z: 1.1, w: 3.0, h: 3.1, d: 3.6, tone: 0, seed: 122 },
      { x: -4.9, y: 1.35, z: 1.9, w: 2.8, h: 2.4, d: 2.4, tone: 2, seed: 123 },
      // Right cliff flanking the mine tunnel (+X face — kept clear of tunnel portal!)
      { x: 6.5, y: 2.2, z: -2.2, w: 3.4, h: 5.1, d: 5.4, tone: 1, seed: 130 },
      { x: 6.7, y: 1.85, z: 1.9, w: 2.9, h: 4.4, d: 3.8, tone: 0, seed: 131 },
      { x: 5.9, y: 4.25, z: 0.7, w: 3.0, h: 2.1, d: 3.2, tone: 2, seed: 132 },
      { x: 6.2, y: 0.8, z: 4.4, w: 2.4, h: 2.1, d: 2.4, tone: 0, seed: 133 },
      // Mid terrace ledge (y=3.3)
      { x: -2.4, y: 1.5, z: -0.2, w: 6.2, h: 3.7, d: 3.0, tone: 0, seed: 140 },
      // Low front rim boulders (kept low so track, cart, tunnel & excavator are fully visible!)
      { x: -5.8, y: 0.35, z: 4.6, w: 2.8, h: 1.0, d: 2.2, tone: 1, seed: 150 },
      { x: -4.0, y: 0.18, z: 6.7, w: 2.4, h: 0.65, d: 1.6, tone: 2, seed: 151 },
      { x: 1.4, y: 0.14, z: 7.2, w: 2.6, h: 0.52, d: 1.5, tone: 1, seed: 152 },
      { x: 4.8, y: 0.3, z: 6.1, w: 2.6, h: 0.9, d: 1.8, tone: 0, seed: 153 },
    ];
    return specs.map((s) => ({
      ...s,
      geo: makeRockBlockGeo(s.w, s.h, s.d, s.seed, 0.24),
    }));
  }, []);

  // Scree boulders & dry weed tufts around the rock base so it merges into the terrain
  const baseScatter = useMemo(() => {
    const rng = mulberry32(7741);
    const stones: { x: number; z: number; sx: number; sy: number; sz: number; ry: number; tone: number }[] = [];
    for (let i = 0; i < 42; i++) {
      const a = (i / 42) * Math.PI * 2 + (rng() - 0.5) * 0.14;
      const rx = 7.8 + rng() * 1.6;
      const rz = 7.2 + rng() * 1.6;
      stones.push({
        x: Math.cos(a) * rx,
        z: Math.sin(a) * rz - 0.4,
        sx: 0.45 + rng() * 0.9,
        sy: 0.28 + rng() * 0.45,
        sz: 0.4 + rng() * 0.85,
        ry: rng() * Math.PI * 2,
        tone: i % 3,
      });
    }
    const weeds: { x: number; z: number; s: number; ry: number }[] = [];
    for (let i = 0; i < 28; i++) {
      const a = rng() * Math.PI * 2;
      const rx = 8.1 + rng() * 1.8;
      const rz = 7.4 + rng() * 1.8;
      weeds.push({
        x: Math.cos(a) * rx,
        z: Math.sin(a) * rz - 0.3,
        s: 0.7 + rng() * 0.7,
        ry: rng() * Math.PI * 2,
      });
    }
    return { stones, weeds };
  }, []);

  // Curved mine-cart track geometry
  const trackData = useMemo(() => {
    const curve = getMineTrackCurve();
    const leftPts: THREE.Vector3[] = [];
    const rightPts: THREE.Vector3[] = [];
    const sleepers: { pos: THREE.Vector3; yaw: number }[] = [];
    const railOffset = 0.44;
    const steps = 28;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const p = curve.getPoint(t);
      const tan = curve.getTangent(t);
      const side = new THREE.Vector3(-tan.z, 0, tan.x).normalize();
      leftPts.push(p.clone().addScaledVector(side, -railOffset).add(new THREE.Vector3(0, 0.08, 0)));
      rightPts.push(p.clone().addScaledVector(side, railOffset).add(new THREE.Vector3(0, 0.08, 0)));
      if (i % 2 === 0) {
        sleepers.push({ pos: p.clone(), yaw: Math.atan2(tan.x, tan.z) });
      }
    }
    const leftGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(leftPts), 28, 0.045, 6, false);
    const rightGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rightPts), 28, 0.045, 6, false);
    const cartT = 0.48;
    const cartPos = curve.getPoint(cartT);
    const cartTan = curve.getTangent(cartT);
    return { leftGeo, rightGeo, sleepers, cartPos, cartYaw: Math.atan2(cartTan.x, cartTan.z) };
  }, []);

  // Gentle flag waving animation
  useFrame(({ clock }) => {
    if (!flagRef.current) return;
    const t = clock.getElapsedTime();
    const geo = flagRef.current.geometry as THREE.PlaneGeometry;
    const pos = geo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i); // 0 .. 1.9
      const dist = Math.max(0, x + 0.95);
      pos.setZ(i, Math.sin(t * 3.8 - dist * 2.6) * 0.14 * (dist / 1.9));
    }
    pos.needsUpdate = true;
    geo.computeVertexNormals();
  });

  const deckY = 6.6;

  return (
    <group position={position} rotation={[0, rotationY, 0]} scale={scale} name="handcrafted-quarry">
      {/* Grounded solid earthen apron so the quarry sits deeply in terrain */}
      <mesh position={[0, -0.02, -0.5]} receiveShadow>
        <cylinderGeometry args={[8.5, 9.6, 0.4, 24]} />
        <meshStandardMaterial color="#8c643b" roughness={0.96} />
      </mesh>

      {/* Stepped layered sandstone cliff blocks */}
      {cliffBlocks.map((b, i) => (
        <mesh
          key={i}
          geometry={b.geo}
          position={[b.x, b.y, b.z]}
          material={b.tone === 0 ? mats.rockWarm : b.tone === 1 ? mats.rockMid : mats.rockDark}
          castShadow
          receiveShadow
          userData={{ camCollider: true }}
        />
      ))}

      {/* Scree stones & dry weeds hugging the rock foot */}
      {baseScatter.stones.map((s, i) => (
        <mesh
          key={`st-${i}`}
          position={[s.x, s.sy * 0.35, s.z]}
          rotation={[0.2, s.ry, 0.1]}
          scale={[s.sx, s.sy, s.sz]}
          material={s.tone === 0 ? mats.rockWarm : s.tone === 1 ? mats.rockMid : mats.rockDark}
          castShadow
          receiveShadow
        >
          <dodecahedronGeometry args={[0.7, 0]} />
        </mesh>
      ))}
      {baseScatter.weeds.map((w, i) => (
        <group key={`wd-${i}`} position={[w.x, 0.15, w.z]} rotation={[0, w.ry, 0]} scale={w.s}>
          <mesh rotation={[0.25, 0, 0.2]} material={mats.weed}>
            <coneGeometry args={[0.16, 0.48, 4]} />
          </mesh>
          <mesh position={[0.12, -0.04, 0.08]} rotation={[-0.2, 0.8, -0.3]} material={mats.weed}>
            <coneGeometry args={[0.12, 0.38, 4]} />
          </mesh>
        </group>
      ))}

      {/* Exposed rusted drainage pipes on rear & side cliff faces (matches quarry_ref_front & right) */}
      <group position={[-1.4, 3.6, -8.1]}>
        <mesh position={[0, 0.9, 0]} material={mats.rustSteel} castShadow>
          <cylinderGeometry args={[0.16, 0.16, 2.2, 8]} />
        </mesh>
        <mesh position={[0, -0.1, 0]} rotation={[0, 0, Math.PI / 2]} material={mats.rustSteel} castShadow>
          <cylinderGeometry args={[0.16, 0.16, 2.3, 8]} />
        </mesh>
      </group>
      <group position={[-7.8, 3.1, -3.4]}>
        <mesh position={[0, 0, 0]} rotation={[Math.PI / 2, 0, 0]} material={mats.rustSteel} castShadow>
          <cylinderGeometry args={[0.15, 0.15, 4.4, 8]} />
        </mesh>
        <mesh position={[0.35, -1.1, 1.5]} material={mats.rustSteel} castShadow>
          <cylinderGeometry args={[0.14, 0.14, 2.2, 8]} />
        </mesh>
      </group>

      {/* Upper Concrete Deck & Retaining Parapet Wall */}
      <mesh position={[-0.8, deckY - 0.12, -3.2]} material={mats.concrete} receiveShadow castShadow>
        <boxGeometry args={[12.8, 0.32, 6.9]} />
      </mesh>
      {/* Rear retaining parapet wall behind silos */}
      <mesh position={[-1.4, deckY + 0.55, -6.5]} material={mats.concrete} castShadow receiveShadow>
        <boxGeometry args={[11.4, 1.15, 0.42]} />
      </mesh>
      {/* Left side low parapet */}
      <mesh position={[-7.0, deckY + 0.45, -3.5]} material={mats.concrete} castShadow receiveShadow>
        <boxGeometry args={[0.38, 0.92, 6.2]} />
      </mesh>

      {/* === TWIN RUSTED SILOS (Upper rear-left / center — stencils face +Z Hero Front!) === */}
      <SiloTower
        position={[-4.2, deckY + 0.04, -4.1]}
        bodyHeight={4.6}
        radius={1.48}
        legHeight={1.65}
        ladderSide={-1}
        stencilRotY={Math.PI}
        siloMat={mats.silo}
        darkSteelMat={mats.darkSteel}
        rustSteelMat={mats.rustSteel}
        yellowMat={mats.yellow}
        concreteMat={mats.concrete}
      />
      <SiloTower
        position={[0.15, deckY + 0.04, -3.9]}
        bodyHeight={4.15}
        radius={1.42}
        legHeight={1.55}
        ladderSide={1}
        stencilRotY={Math.PI + 0.12}
        siloMat={mats.silo}
        darkSteelMat={mats.darkSteel}
        rustSteelMat={mats.rustSteel}
        yellowMat={mats.yellow}
        concreteMat={mats.concrete}
      />

      {/* Overhead Steel Catwalk Bridge linking Left & Right Silo tops */}
      <group position={[-2.02, deckY + 5.95, -4.0]} rotation={[0, 0, -0.1]}>
        <mesh material={mats.darkSteel} castShadow>
          <boxGeometry args={[3.4, 0.14, 1.05]} />
        </mesh>
        {/* Twin side I-beams */}
        <mesh position={[0, -0.12, 0.5]} material={mats.rustSteel}>
          <boxGeometry args={[3.5, 0.2, 0.1]} />
        </mesh>
        <mesh position={[0, -0.12, -0.5]} material={mats.rustSteel}>
          <boxGeometry args={[3.5, 0.2, 0.1]} />
        </mesh>
        {/* Yellow handrails & posts */}
        {[-0.48, 0.48].map((zOff, i) => (
          <group key={i}>
            <mesh position={[0, 0.88, zOff]} material={mats.yellow}>
              <boxGeometry args={[3.4, 0.06, 0.06]} />
            </mesh>
            <mesh position={[0, 0.46, zOff]} material={mats.yellow}>
              <boxGeometry args={[3.4, 0.05, 0.05]} />
            </mesh>
            {[-1.5, -0.75, 0, 0.75, 1.5].map((px, pi) => (
              <mesh key={pi} position={[px, 0.46, zOff]} material={mats.yellow}>
                <boxGeometry args={[0.05, 0.88, 0.05]} />
              </mesh>
            ))}
          </group>
        ))}
      </group>

      {/* === CONTROL HOUSE / BUNKER (Upper right deck) === */}
      <group position={[3.35, deckY + 0.04, -2.55]}>
        {/* Main concrete bunker body */}
        <mesh position={[0, 1.35, 0]} material={mats.concreteDark} castShadow receiveShadow userData={{ camCollider: true }}>
          <boxGeometry args={[4.4, 2.7, 3.6]} />
        </mesh>
        {/* Corrugated side accent wall */}
        <mesh position={[2.23, 1.35, 0]} material={mats.corrugated} castShadow>
          <boxGeometry args={[0.08, 2.65, 3.5]} />
        </mesh>
        {/* Roof slab + raised parapet lip */}
        <mesh position={[0, 2.78, 0]} material={mats.concrete} castShadow receiveShadow>
          <boxGeometry args={[4.68, 0.22, 3.88]} />
        </mesh>
        <mesh position={[0, 2.98, 1.84]} material={mats.concreteDark}>
          <boxGeometry args={[4.68, 0.24, 0.18]} />
        </mesh>
        <mesh position={[0, 2.98, -1.84]} material={mats.concreteDark}>
          <boxGeometry args={[4.68, 0.24, 0.18]} />
        </mesh>
        <mesh position={[2.25, 2.98, 0]} material={mats.concreteDark}>
          <boxGeometry args={[0.18, 0.24, 3.88]} />
        </mesh>
        <mesh position={[-2.25, 2.98, 0]} material={mats.concreteDark}>
          <boxGeometry args={[0.18, 0.24, 3.88]} />
        </mesh>

        {/* Front recessed steel blast door with yellow trim */}
        <mesh position={[-0.25, 0.92, 1.82]} material={mats.yellow}>
          <boxGeometry args={[1.18, 1.88, 0.08]} />
        </mesh>
        <mesh position={[-0.25, 0.88, 1.86]} material={mats.darkSteel}>
          <boxGeometry args={[0.98, 1.76, 0.08]} />
        </mesh>

        {/* Control-room observation windows on front & side */}
        <mesh position={[1.05, 1.85, 1.82]} material={mats.darkSteel}>
          <boxGeometry args={[1.3, 0.72, 0.08]} />
        </mesh>
        <mesh position={[1.05, 1.85, 1.86]} material={mats.glassDark}>
          <boxGeometry args={[1.14, 0.56, 0.04]} />
        </mesh>
        <mesh position={[-1.4, 1.85, 1.82]} material={mats.darkSteel}>
          <boxGeometry args={[0.92, 0.72, 0.08]} />
        </mesh>
        <mesh position={[-1.4, 1.85, 1.86]} material={mats.glassDark}>
          <boxGeometry args={[0.76, 0.56, 0.04]} />
        </mesh>
        <mesh position={[2.27, 1.85, 0.45]} material={mats.glassDark}>
          <boxGeometry args={[0.06, 0.58, 1.2]} />
        </mesh>

        {/* Cantilevered front balcony deck + timber stilts + yellow railings */}
        <mesh position={[0.15, -0.02, 2.35]} material={mats.wood} castShadow receiveShadow>
          <boxGeometry args={[4.7, 0.16, 1.35]} />
        </mesh>
        {[-1.9, -0.4, 1.1, 2.2].map((sx, i) => (
          <mesh key={i} position={[sx, -1.05, 2.85]} material={mats.wood} castShadow>
            <boxGeometry args={[0.16, 2.1, 0.16]} />
          </mesh>
        ))}
        <mesh position={[0.15, 0.92, 2.98]} material={mats.yellow}>
          <boxGeometry args={[4.6, 0.07, 0.07]} />
        </mesh>
        <mesh position={[0.15, 0.48, 2.98]} material={mats.yellow}>
          <boxGeometry args={[4.6, 0.05, 0.05]} />
        </mesh>
        {[-2.0, -1.0, 0, 1.0, 2.0].map((px, i) => (
          <mesh key={i} position={[px, 0.48, 2.98]} material={mats.yellow}>
            <boxGeometry args={[0.06, 0.92, 0.06]} />
          </mesh>
        ))}

        {/* Horizontal rusted fuel tank drum on right side balcony */}
        <mesh position={[1.95, 0.62, 2.35]} rotation={[0, 0, Math.PI / 2]} material={mats.drumRust} castShadow>
          <cylinderGeometry args={[0.42, 0.42, 1.35, 12]} />
        </mesh>

        {/* Stretched canvas tarp awning between bunker & right silo */}
        <mesh position={[-2.95, 1.72, 0.9]} rotation={[0.14, 0, 0.18]} material={mats.tarp} castShadow>
          <boxGeometry args={[1.9, 0.05, 2.4]} />
        </mesh>
        <mesh position={[-3.75, 0.82, 2.0]} material={mats.darkSteel}>
          <cylinderGeometry args={[0.04, 0.04, 1.65, 6]} />
        </mesh>
        <mesh position={[-3.75, 0.82, -0.2]} material={mats.darkSteel}>
          <cylinderGeometry args={[0.04, 0.04, 1.65, 6]} />
        </mesh>

        {/* Roof equipment: AC box, chimney stack, small dish, antenna */}
        <mesh position={[-1.1, 3.2, -0.6]} material={mats.concrete} castShadow>
          <boxGeometry args={[1.1, 0.62, 0.85]} />
        </mesh>
        <mesh position={[-1.8, 3.65, -0.9]} material={mats.rustSteel} castShadow>
          <cylinderGeometry args={[0.16, 0.18, 1.5, 8]} />
        </mesh>
        <group position={[0.45, 3.1, 0.25]}>
          <mesh position={[0, 0.72, 0]} material={mats.darkSteel} castShadow>
            <cylinderGeometry args={[0.04, 0.07, 1.65, 6]} />
          </mesh>
          <mesh position={[0, 1.25, 0.16]} rotation={[0.6, 0, 0]} material={mats.concrete}>
            <cylinderGeometry args={[0.38, 0.12, 0.22, 10]} />
          </mesh>
        </group>

        {/* Tall Flagpole & Animated Flag on far right roof corner */}
        <group position={[1.75, 2.88, 1.25]}>
          <mesh position={[0, 2.0, 0]} material={mats.darkSteel} castShadow>
            <cylinderGeometry args={[0.045, 0.06, 4.0, 8]} />
          </mesh>
          <mesh position={[0, 4.04, 0]} material={mats.yellow}>
            <sphereGeometry args={[0.08, 8, 8]} />
          </mesh>
          <mesh ref={flagRef} position={[0.98, 3.35, 0]} material={mats.flag} castShadow>
            <planeGeometry args={[1.9, 1.05, 10, 4]} />
          </mesh>
        </group>
      </group>

      {/* === TWO FLIGHTS OF CARVED STONE STAIRCASES WITH MID LANDING === */}
      {/* Mid terrace concrete landing pad linking upper & lower stairs */}
      <mesh position={[-1.95, 3.34, 1.15]} material={mats.concrete} castShadow receiveShadow>
        <boxGeometry args={[2.9, 0.28, 1.85]} />
      </mesh>
      {/* Upper flight: mid terrace (y=3.35) -> upper deck (y=6.6) */}
      <group position={[-1.2, 3.35, -0.2]}>
        {Array.from({ length: 10 }).map((_, i) => (
          <mesh
            key={i}
            position={[0, i * 0.32 + 0.16, 1.2 - i * 0.28]}
            material={mats.concrete}
            castShadow
            receiveShadow
          >
            <boxGeometry args={[1.75, 0.3, 0.36]} />
          </mesh>
        ))}
        {/* Side wooden railing + stanchions */}
        <mesh position={[-0.92, 2.15, -0.05]} rotation={[0.82, 0, 0]} material={mats.wood}>
          <boxGeometry args={[0.07, 0.07, 3.9]} />
        </mesh>
        {[0, 3, 6, 9].map((si) => (
          <mesh key={si} position={[-0.92, si * 0.32 + 0.72, 1.2 - si * 0.28]} material={mats.wood}>
            <boxGeometry args={[0.07, 0.95, 0.07]} />
          </mesh>
        ))}
      </group>
      {/* Lower flight: pit (y=0.2) -> mid terrace (y=3.35) */}
      <group position={[-3.35, 0.2, 2.45]} rotation={[0, -0.58, 0]}>
        {Array.from({ length: 10 }).map((_, i) => (
          <mesh
            key={i}
            position={[0, i * 0.31 + 0.15, 1.35 - i * 0.29]}
            material={mats.concrete}
            castShadow
            receiveShadow
          >
            <boxGeometry args={[1.55, 0.28, 0.35]} />
          </mesh>
        ))}
        <mesh position={[-0.82, 2.1, -0.05]} rotation={[0.82, 0, 0]} material={mats.wood}>
          <boxGeometry args={[0.07, 0.07, 4.0]} />
        </mesh>
        {[0, 3, 6, 9].map((si) => (
          <mesh key={si} position={[-0.82, si * 0.31 + 0.7, 1.35 - si * 0.29]} material={mats.wood}>
            <boxGeometry args={[0.07, 0.95, 0.07]} />
          </mesh>
        ))}
      </group>

      {/* === MINE-CART TUNNEL PORTAL & CURVED TRACK (Pulled forward so portal is 100% open & visible!) === */}
      <group position={[2.85, 0.2, 1.95]} rotation={[0, -0.32, 0]}>
        {/* Dark tunnel mouth interior */}
        <mesh position={[0, 1.55, -0.75]} material={mats.tunnelVoid}>
          <boxGeometry args={[3.15, 3.1, 1.75]} />
        </mesh>
        {/* Heavy timber portal posts */}
        {[-1.62, 1.62].map((px, i) => (
          <mesh key={i} position={[px, 1.68, 0.18]} material={mats.wood} castShadow receiveShadow>
            <boxGeometry args={[0.42, 3.36, 0.42]} />
          </mesh>
        ))}
        {/* Header beam + knee braces */}
        <mesh position={[0, 3.28, 0.18]} material={mats.wood} castShadow>
          <boxGeometry args={[4.0, 0.44, 0.5]} />
        </mesh>
        <mesh position={[-1.12, 2.66, 0.18]} rotation={[0, 0, -0.78]} material={mats.wood}>
          <boxGeometry args={[0.26, 1.2, 0.28]} />
        </mesh>
        <mesh position={[1.12, 2.66, 0.18]} rotation={[0, 0, 0.78]} material={mats.wood}>
          <boxGeometry args={[0.26, 1.2, 0.28]} />
        </mesh>
        {/* Corrugated metal lintel canopy */}
        <mesh position={[0, 3.6, 0.36]} rotation={[0.18, 0, 0]} material={mats.corrugated} castShadow>
          <boxGeometry args={[4.3, 0.13, 1.45]} />
        </mesh>
        {/* Warm tunnel portal work lamp */}
        <mesh position={[0, 2.95, 0.34]}>
          <sphereGeometry args={[0.15, 8, 8]} />
          <meshStandardMaterial color="#fde68a" emissive="#f59e0b" emissiveIntensity={1.6} />
        </mesh>
      </group>

      {/* Curved Steel Rails */}
      <mesh geometry={trackData.leftGeo} material={mats.darkSteel} castShadow receiveShadow />
      <mesh geometry={trackData.rightGeo} material={mats.darkSteel} castShadow receiveShadow />
      {/* Wooden railway sleepers */}
      {trackData.sleepers.map((sl, i) => (
        <mesh key={i} position={[sl.pos.x, sl.pos.y - 0.02, sl.pos.z]} rotation={[0, sl.yaw, 0]} material={mats.wood} receiveShadow>
          <boxGeometry args={[1.38, 0.09, 0.2]} />
        </mesh>
      ))}
      {/* Timber bumper stop at outer end of track */}
      <group position={[-2.95, 0.2, 6.1]} rotation={[0, 1.05, 0]}>
        <mesh position={[0, 0.55, 0]} material={mats.wood} castShadow>
          <boxGeometry args={[2.1, 0.18, 0.14]} />
        </mesh>
        <mesh position={[-0.78, 0.35, 0]} material={mats.wood} castShadow>
          <boxGeometry args={[0.14, 0.72, 0.14]} />
        </mesh>
        <mesh position={[0.78, 0.35, 0]} material={mats.wood} castShadow>
          <boxGeometry args={[0.14, 0.72, 0.14]} />
        </mesh>
      </group>

      {/* Filled Rusted Mine Cart on tracks (tapered hopper + external iron ribs) */}
      <group position={[trackData.cartPos.x, trackData.cartPos.y + 0.1, trackData.cartPos.z]} rotation={[0, trackData.cartYaw, 0]}>
        {/* 4 flanged iron wheels */}
        {[-0.44, 0.44].map((wx, xi) =>
          [-0.58, 0.58].map((wz, zi) => (
            <mesh key={`${xi}-${zi}`} position={[wx, 0.2, wz]} rotation={[0, 0, Math.PI / 2]} material={mats.darkSteel} castShadow>
              <cylinderGeometry args={[0.21, 0.21, 0.1, 10]} />
            </mesh>
          ))
        )}
        {/* Chassis & axles */}
        <mesh position={[0, 0.3, 0]} material={mats.rustSteel} castShadow>
          <boxGeometry args={[1.02, 0.14, 1.68]} />
        </mesh>
        {/* Tapered trapezoidal hopper body */}
        <mesh position={[0, 0.82, 0]} rotation={[0, Math.PI / 4, 0]} material={mats.corrugated} castShadow>
          <cylinderGeometry args={[1.04, 0.78, 0.92, 4]} />
        </mesh>
        {/* Vertical angle-iron ribs on sides */}
        {[-0.45, 0, 0.45].map((rz, i) => (
          <mesh key={i} position={[0, 0.8, rz]} material={mats.darkSteel}>
            <boxGeometry args={[1.28, 0.82, 0.06]} />
          </mesh>
        ))}
        {/* Flared top rim lip */}
        <mesh position={[0, 1.29, 0]} material={mats.rustSteel}>
          <boxGeometry args={[1.46, 0.09, 1.46]} />
        </mesh>
        {/* Mound of dark ore inside cart */}
        <mesh position={[0, 1.32, 0]} scale={[1.05, 0.62, 1.05]} material={mats.ore} castShadow>
          <dodecahedronGeometry args={[0.56, 0]} />
        </mesh>
      </group>

      {/* Small Yellow Excavator in lower pit left of track */}
      <MiniExcavator position={[-2.05, 0.15, 4.15]} rotationY={-0.35} />

      {/* Stacked olive-green industrial crates & rusted barrels */}
      {[
        [-5.4, deckY + 0.34, -2.1],
        [-4.5, deckY + 0.34, -2.1],
        [-5.0, deckY + 0.96, -2.1],
        [-1.9, deckY + 0.34, -2.5],
        [0.4, deckY + 0.34, -1.6],
        [1.15, 0.54, 1.95],
      ].map(([cx, cy, cz], i) => (
        <mesh
          key={`cr-${i}`}
          position={[cx, cy, cz]}
          rotation={[0, (i * 0.4) % 1.2, 0]}
          material={i % 2 === 0 ? mats.crateGreen : mats.crateDark}
          castShadow
          receiveShadow
        >
          <boxGeometry args={[0.88, 0.62, 0.68]} />
        </mesh>
      ))}
      {[
        [-4.0, deckY + 0.46, -1.5, mats.drumRust],
        [-3.35, deckY + 0.46, -1.75, mats.drumYellow],
        [0.45, 0.48, 2.75, mats.drumRust],
        [-0.15, 0.48, 2.95, mats.crateGreen],
        [1.6, 0.48, 2.45, mats.drumYellow],
      ].map(([dx, dy, dz, m], i) => (
        <mesh key={`dr-${i}`} position={[dx as number, dy as number, dz as number]} material={m as THREE.Material} castShadow>
          <cylinderGeometry args={[0.28, 0.28, 0.9, 10]} />
        </mesh>
      ))}
    </group>
  );
}
