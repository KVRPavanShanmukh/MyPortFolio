import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { Billboard, Text, useTexture } from "@react-three/drei";
import { RigidBody } from "@react-three/rapier";
import {
  AREA_DIRS,
  AREA_ENTRANCE_DIST,
  INTERACTABLES,
  getTerrainHeight,
} from "../data/worldLayout";
import { PORTFOLIO } from "../data/portfolio";
import { openInteractable } from "./PlayerRig";

function createCobbleTexture(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#94897b";
  ctx.fillRect(0, 0, 256, 256);

  const rows = 8;
  const cols = 4;
  const rh = 256 / rows;
  const cw = 256 / cols;
  const tones = ["#b8ab9a", "#c4b8a8", "#a89b8b", "#bfb2a2", "#cfc3b2"];

  for (let r = 0; r < rows; r++) {
    const off = (r % 2) * (cw / 2);
    for (let col = -1; col <= cols; col++) {
      ctx.fillStyle = tones[(r * 5 + col + 8) % tones.length];
      ctx.beginPath();
      ctx.roundRect(col * cw + off + 3, r * rh + 3, cw - 6, rh - 6, 6);
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(9, 9);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function FloatingLabel({
  position,
  text,
  onClick,
}: {
  position: [number, number, number];
  text: string;
  onClick?: () => void;
}) {
  const width = Math.max(3.4, text.length * 0.32 + 1.2);
  return (
    <Billboard position={position} follow lockX={false} lockY={false} lockZ={false}>
      <group
        onClick={(e) => {
          if (onClick && e.delta <= 6) {
            e.stopPropagation();
            onClick();
          }
        }}
      >
        <mesh>
          <boxGeometry args={[width, 1.1, 0.14]} />
          <meshBasicMaterial color="#0f172a" />
        </mesh>
        <mesh position={[0, -0.68, 0]} rotation={[0, 0, Math.PI]}>
          <coneGeometry args={[0.26, 0.36, 4]} />
          <meshBasicMaterial color="#0f172a" />
        </mesh>
        <Text position={[0, 0, 0.1]} fontSize={0.46} color="#ffffff" anchorX="center" anchorY="middle">
          {text}
        </Text>
      </group>
    </Billboard>
  );
}

function LampPost({ position }: { position: [number, number, number] }) {
  const y = getTerrainHeight(position[0], position[2]);
  return (
    <group position={[position[0], y, position[2]]}>
      <mesh position={[0, 1.85, 0]} castShadow>
        <cylinderGeometry args={[0.07, 0.12, 3.7, 8]} />
        <meshStandardMaterial color="#27272a" metalness={0.6} roughness={0.4} />
      </mesh>
      <mesh position={[0, 3.85, 0]}>
        <cylinderGeometry args={[0.24, 0.18, 0.42, 6]} />
        <meshStandardMaterial color="#fef08a" emissive="#fbbf24" emissiveIntensity={1.6} />
      </mesh>
      <mesh position={[0, 4.12, 0]} castShadow>
        <coneGeometry args={[0.32, 0.25, 6]} />
        <meshStandardMaterial color="#18181b" metalness={0.6} roughness={0.5} />
      </mesh>
    </group>
  );
}

function StringLightsSpan({
  a,
  b,
}: {
  a: [number, number, number];
  b: [number, number, number];
}) {
  const bulbs = useMemo(() => {
    const pts: [number, number, number][] = [];
    const count = 8;
    for (let i = 1; i < count; i++) {
      const t = i / count;
      const sag = Math.sin(t * Math.PI) * 0.65;
      pts.push([
        THREE.MathUtils.lerp(a[0], b[0], t),
        THREE.MathUtils.lerp(a[1], b[1], t) - sag,
        THREE.MathUtils.lerp(a[2], b[2], t),
      ]);
    }
    return pts;
  }, [a, b]);

  return (
    <group>
      {bulbs.map((p, idx) => (
        <mesh key={idx} position={p}>
          <sphereGeometry args={[0.09, 8, 8]} />
          <meshBasicMaterial color={idx % 2 === 0 ? "#fde047" : "#fed7aa"} />
        </mesh>
      ))}
    </group>
  );
}

function WoodenBench({ position, rotationY }: { position: [number, number, number]; rotationY: number }) {
  const y = getTerrainHeight(position[0], position[2]);
  return (
    <group position={[position[0], y, position[2]]} rotation={[0, rotationY, 0]}>
      <mesh position={[0, 0.48, 0]} castShadow receiveShadow>
        <boxGeometry args={[2.1, 0.1, 0.6]} />
        <meshStandardMaterial color="#9a5b2e" roughness={0.85} />
      </mesh>
      <mesh position={[0, 0.85, -0.25]} rotation={[-0.12, 0, 0]} castShadow>
        <boxGeometry args={[2.1, 0.45, 0.08]} />
        <meshStandardMaterial color="#854d27" roughness={0.85} />
      </mesh>
      <mesh position={[-0.85, 0.24, 0]} castShadow>
        <boxGeometry args={[0.14, 0.48, 0.52]} />
        <meshStandardMaterial color="#334155" metalness={0.5} roughness={0.6} />
      </mesh>
      <mesh position={[0.85, 0.24, 0]} castShadow>
        <boxGeometry args={[0.14, 0.48, 0.52]} />
        <meshStandardMaterial color="#334155" metalness={0.5} roughness={0.6} />
      </mesh>
    </group>
  );
}

function FlowerBed({ position, rotationY = 0 }: { position: [number, number, number]; rotationY?: number }) {
  const y = getTerrainHeight(position[0], position[2]);
  const colors = ["#fb7185", "#fbbf24", "#c084fc", "#f472b6", "#38bdf8"];
  return (
    <group position={[position[0], y, position[2]]} rotation={[0, rotationY, 0]}>
      <mesh position={[0, 0.15, 0]} castShadow receiveShadow>
        <boxGeometry args={[3.2, 0.3, 1.3]} />
        <meshStandardMaterial color="#78716c" roughness={0.9} />
      </mesh>
      <mesh position={[0, 0.31, 0]}>
        <boxGeometry args={[2.9, 0.08, 1.0]} />
        <meshStandardMaterial color="#422006" roughness={0.95} />
      </mesh>
      {[-1.1, -0.55, 0, 0.55, 1.1].map((fx, i) => (
        <group key={i} position={[fx, 0.45, (i % 2 === 0 ? 1 : -1) * 0.2]}>
          <mesh position={[0, -0.05, 0]}>
            <sphereGeometry args={[0.18, 6, 6]} />
            <meshStandardMaterial color="#22c55e" roughness={0.85} />
          </mesh>
          <mesh position={[0, 0.14, 0]}>
            <dodecahedronGeometry args={[0.12, 0]} />
            <meshStandardMaterial color={colors[i % colors.length]} roughness={0.6} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function DistanceSignpost({
  dirX,
  dirZ,
  yaw,
  title,
  distanceText,
  accent,
}: {
  dirX: number;
  dirZ: number;
  yaw: number;
  title: string;
  distanceText: string;
  accent: string;
}) {
  // Put signpost neatly beside the road start at r = 15.5m
  const px = dirX * 15.5 - dirZ * 3.6;
  const pz = dirZ * 15.5 + dirX * 3.6;
  const py = getTerrainHeight(px, pz);

  return (
    <group position={[px, py, pz]} rotation={[0, yaw, 0]}>
      <mesh position={[0, 1.2, 0]} castShadow>
        <cylinderGeometry args={[0.08, 0.1, 2.4, 8]} />
        <meshStandardMaterial color="#5c4028" roughness={0.9} />
      </mesh>
      <mesh position={[0, 2.25, 0]} castShadow>
        <boxGeometry args={[2.8, 1.0, 0.14]} />
        <meshStandardMaterial color="#ffffff" roughness={0.65} />
      </mesh>
      <mesh position={[0, 2.68, 0.01]}>
        <boxGeometry args={[2.8, 0.14, 0.15]} />
        <meshStandardMaterial color={accent} roughness={0.5} />
      </mesh>
      <Text position={[0, 2.34, 0.09]} fontSize={0.22} color="#0f172a" anchorX="center" anchorY="middle">
        {title}
      </Text>
      <Text position={[0, 1.98, 0.09]} fontSize={0.18} color={accent} anchorX="center" anchorY="middle">
        {distanceText}
      </Text>
    </group>
  );
}

export function BaseCampArea() {
  const cobbleTex = useMemo(() => createCobbleTexture(), []);
  const portraitTex = useTexture("./" + PORTFOLIO.portrait);

  useEffect(() => {
    return () => {
      cobbleTex.dispose();
    };
  }, [cobbleTex]);

  const openAbout = () => {
    const it = INTERACTABLES.find((x) => x.id === "int-about");
    if (it) openInteractable(it);
  };
  const openResume = () => {
    const it = INTERACTABLES.find((x) => x.id === "int-resume");
    if (it) openInteractable(it);
  };

  const posts: [number, number, number][] = [
    [-6.5, 3.8, 10.5],
    [6.5, 3.8, 10.5],
    [-11.5, 3.8, 1.5],
    [11.5, 3.8, 1.5],
    [-7.5, 3.8, -10.5],
    [7.5, 3.8, -10.5],
  ];

  return (
    <group name="basecamp-home">
      {/* Cobbled Yard Plaza */}
      <mesh position={[0, getTerrainHeight(0, 0) + 0.04, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <circleGeometry args={[16.5, 40]} />
        <meshStandardMaterial map={cobbleTex} roughness={0.88} />
      </mesh>
      <mesh position={[0, getTerrainHeight(0, 0) + 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <ringGeometry args={[16.2, 17.2, 40]} />
        <meshStandardMaterial color="#94a3b8" roughness={0.9} />
      </mesh>

      {/* Cozy Home House (West-North side of yard) */}
      <group
        position={[-9.5, getTerrainHeight(-9.5, -5.5), -5.5]}
        rotation={[0, 0.55, 0]}
        onClick={(e) => {
          if (e.delta <= 6) {
            e.stopPropagation();
            openAbout();
          }
        }}
      >
        {/* Stone foundation plinth */}
        <mesh position={[0, 0.16, 0]} receiveShadow>
          <boxGeometry args={[7.5, 0.32, 5.7]} />
          <meshStandardMaterial color="#78716c" roughness={0.9} />
        </mesh>
        {/* Main stone/cream house body */}
        <RigidBody type="fixed">
          <mesh position={[0, 2.3, 0]} castShadow receiveShadow userData={{ camCollider: true }}>
            <boxGeometry args={[7.2, 4.3, 5.4]} />
            <meshStandardMaterial color="#f5efe6" roughness={0.86} />
          </mesh>
        </RigidBody>
        {/* Timber framing beams */}
        {[-3.55, 3.55].map((tx, i) => (
          <mesh key={i} position={[tx, 2.3, 2.71]}>
            <boxGeometry args={[0.18, 4.3, 0.08]} />
            <meshStandardMaterial color="#6b4423" roughness={0.85} />
          </mesh>
        ))}
        <mesh position={[0, 4.35, 2.71]}>
          <boxGeometry args={[7.3, 0.22, 0.09]} />
          <meshStandardMaterial color="#6b4423" roughness={0.85} />
        </mesh>
        {/* Terracotta pitched roof */}
        <mesh position={[0, 5.4, 0]} rotation={[0, Math.PI / 4, 0]} castShadow userData={{ camCollider: true }}>
          <coneGeometry args={[5.5, 2.6, 4]} />
          <meshStandardMaterial color="#c2593f" roughness={0.82} />
        </mesh>
        {/* Chimney */}
        <mesh position={[2.0, 5.8, -1.2]} castShadow>
          <boxGeometry args={[0.75, 2.1, 0.75]} />
          <meshStandardMaterial color="#9f4d3b" roughness={0.9} />
        </mesh>
        {/* Wooden Porch Deck + Steps + Columns */}
        <mesh position={[0, 0.25, 3.6]} castShadow receiveShadow>
          <boxGeometry args={[6.6, 0.5, 2.4]} />
          <meshStandardMaterial color="#854d27" roughness={0.85} />
        </mesh>
        <mesh position={[0, 0.12, 4.95]} castShadow receiveShadow>
          <boxGeometry args={[2.6, 0.24, 0.6]} />
          <meshStandardMaterial color="#9a5b2e" roughness={0.85} />
        </mesh>
        {[-2.8, -1.2, 1.2, 2.8].map((cx, i) => (
          <mesh key={i} position={[cx, 1.85, 4.45]} castShadow>
            <cylinderGeometry args={[0.1, 0.12, 2.8, 8]} />
            <meshStandardMaterial color="#fef3c7" roughness={0.8} />
          </mesh>
        ))}
        {/* Porch Canopy */}
        <mesh position={[0, 3.3, 3.6]} rotation={[0.18, 0, 0]} castShadow>
          <boxGeometry args={[6.9, 0.2, 2.7]} />
          <meshStandardMaterial color="#b45309" roughness={0.84} />
        </mesh>
        {/* Front Door */}
        <mesh position={[0, 1.65, 2.74]}>
          <boxGeometry args={[1.25, 2.3, 0.1]} />
          <meshStandardMaterial color="#5c3a21" roughness={0.8} />
        </mesh>
        {/* Warm Glowing Windows with Wood Frames */}
        {[
          [-2.1, 2.1, 2.74],
          [2.1, 2.1, 2.74],
          [3.64, 2.1, 0],
        ].map(([wx, wy, wz], idx) => (
          <group key={idx} position={[wx, wy, wz]} rotation={[0, idx === 2 ? Math.PI / 2 : 0, 0]}>
            <mesh>
              <boxGeometry args={[1.4, 1.3, 0.07]} />
              <meshStandardMaterial color="#6b4423" roughness={0.85} />
            </mesh>
            <mesh position={[0, 0, 0.03]}>
              <boxGeometry args={[1.18, 1.08, 0.06]} />
              <meshStandardMaterial color="#fef08a" emissive="#f59e0b" emissiveIntensity={1.4} roughness={0.3} />
            </mesh>
          </group>
        ))}
        <pointLight position={[0, 2.8, 4.0]} intensity={3.2} distance={12} color="#ffcf75" />

        {/* Framed Portrait on Porch */}
        <mesh position={[1.9, 1.75, 4.42]} rotation={[0, 0, 0]} castShadow>
          <boxGeometry args={[1.25, 1.5, 0.12]} />
          <meshStandardMaterial color="#1e293b" roughness={0.6} />
        </mesh>
        <mesh position={[1.9, 1.75, 4.5]}>
          <planeGeometry args={[1.05, 1.3]} />
          <meshStandardMaterial map={portraitTex} roughness={0.55} />
        </mesh>

        <FloatingLabel position={[0, 6.2, 0]} text="ABOUT" onClick={openAbout} />
      </group>

      {/* Resume Display Gazebo / Crate on East-North side */}
      <group
        position={[7.5, getTerrainHeight(7.5, -3.5), -3.5]}
        rotation={[0, -0.5, 0]}
        onClick={(e) => {
          if (e.delta <= 6) {
            e.stopPropagation();
            openResume();
          }
        }}
      >
        <mesh position={[0, 0.7, 0]} castShadow receiveShadow userData={{ camCollider: true }}>
          <boxGeometry args={[2.0, 1.4, 1.4]} />
          <meshStandardMaterial color="#1e40af" roughness={0.65} />
        </mesh>
        <mesh position={[0, 1.65, 0]} castShadow>
          <boxGeometry args={[1.8, 0.9, 0.16]} />
          <meshStandardMaterial color="#ffffff" roughness={0.5} />
        </mesh>
        <Text position={[0, 1.68, 0.1]} fontSize={0.22} color="#0f172a" anchorX="center" anchorY="middle">
          RESUME (PDF)
        </Text>
      </group>

      {/* Benches & Flowerbeds around Yard */}
      <WoodenBench position={[-11, 0, 5]} rotationY={1.1} />
      <WoodenBench position={[11, 0, 5]} rotationY={-1.1} />
      <FlowerBed position={[-5.2, 0, 12.2]} rotationY={0.3} />
      <FlowerBed position={[5.2, 0, 12.2]} rotationY={-0.3} />
      <FlowerBed position={[12.5, 0, -2.5]} rotationY={-1.4} />

      {/* Warm Lamp Posts & Overhead String Lights */}
      {posts.map((p, i) => (
        <LampPost key={i} position={[p[0], 0, p[2]]} />
      ))}
      <StringLightsSpan a={posts[0]} b={posts[1]} />
      <StringLightsSpan a={posts[0]} b={posts[2]} />
      <StringLightsSpan a={posts[1]} b={posts[3]} />
      <StringLightsSpan a={posts[2]} b={posts[4]} />
      <StringLightsSpan a={posts[3]} b={posts[5]} />
      <StringLightsSpan a={posts[4]} b={posts[5]} />

      {/* Three 120-degree Distance Signposts */}
      <DistanceSignpost
        dirX={AREA_DIRS.greenwoods.dx}
        dirZ={AREA_DIRS.greenwoods.dz}
        yaw={AREA_DIRS.greenwoods.yaw}
        title="GREENWOODS (Projects)"
        distanceText={`${AREA_ENTRANCE_DIST}m ↑`}
        accent="#16a34a"
      />
      <DistanceSignpost
        dirX={AREA_DIRS.quarry.dx}
        dirZ={AREA_DIRS.quarry.dz}
        yaw={AREA_DIRS.quarry.yaw}
        title="QUARRY (Skills & Exp)"
        distanceText={`${AREA_ENTRANCE_DIST}m ↑`}
        accent="#ea580c"
      />
      <DistanceSignpost
        dirX={AREA_DIRS.burlington.dx}
        dirZ={AREA_DIRS.burlington.dz}
        yaw={AREA_DIRS.burlington.yaw}
        title="BURLINGTON (Town)"
        distanceText={`${AREA_ENTRANCE_DIST}m ↑`}
        accent="#0284c7"
      />
    </group>
  );
}
