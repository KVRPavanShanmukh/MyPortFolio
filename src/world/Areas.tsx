import { Suspense, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { Text, useTexture } from "@react-three/drei";
import { RigidBody } from "@react-three/rapier";
import {
  AREA_CENTERS,
  AREA_DIRS,
  INTERACTABLES,
  RADIATION_ZONE,
  areaLocalToWorld,
  getTerrainHeight,
} from "../data/worldLayout";
import { PORTFOLIO } from "../data/portfolio";
import { useGameStore } from "../state/useGameStore";
import { useMeshoptGLTF } from "./gltfLoader";
import { FloatingLabel } from "./BaseCampArea";
import { openInteractable } from "./PlayerRig";
import { PatrollingWalker } from "./RiggedCharacter";

function clickItem(id: string) {
  return (e: { delta: number; stopPropagation: () => void }) => {
    if (e.delta > 6) return;
    e.stopPropagation();
    const it = INTERACTABLES.find((x) => x.id === id);
    if (it) openInteractable(it);
  };
}

function Signboard({
  position,
  rotationY = 0,
  title,
  lines,
  accent = "#0284c7",
  width = 3.4,
  height = 1.6,
  onClick,
}: {
  position: [number, number, number];
  rotationY?: number;
  title: string;
  lines: string[];
  accent?: string;
  width?: number;
  height?: number;
  onClick?: (e: { delta: number; stopPropagation: () => void }) => void;
}) {
  return (
    <group position={position} rotation={[0, rotationY, 0]} onClick={onClick}>
      <mesh position={[-width * 0.36, 1.0, 0]} castShadow>
        <cylinderGeometry args={[0.07, 0.08, 2.0, 6]} />
        <meshStandardMaterial color="#5c4028" roughness={0.9} />
      </mesh>
      <mesh position={[width * 0.36, 1.0, 0]} castShadow>
        <cylinderGeometry args={[0.07, 0.08, 2.0, 6]} />
        <meshStandardMaterial color="#5c4028" roughness={0.9} />
      </mesh>
      <mesh position={[0, 1.6 + height / 2, 0]} castShadow userData={{ camCollider: true }}>
        <boxGeometry args={[width, height, 0.16]} />
        <meshStandardMaterial color="#ffffff" roughness={0.65} />
      </mesh>
      <mesh position={[0, 1.6 + height - 0.1, 0.01]}>
        <boxGeometry args={[width, 0.18, 0.17]} />
        <meshStandardMaterial color={accent} roughness={0.45} />
      </mesh>
      <Text
        position={[0, 1.6 + height * 0.68, 0.1]}
        fontSize={0.25}
        maxWidth={width - 0.3}
        color="#0f172a"
        anchorX="center"
        anchorY="middle"
        textAlign="center"
      >
        {title}
      </Text>
      <Text
        position={[0, 1.6 + height * 0.28, 0.1]}
        fontSize={0.17}
        maxWidth={width - 0.3}
        color="#475569"
        anchorX="center"
        anchorY="middle"
        textAlign="center"
        lineHeight={1.35}
      >
        {lines.join("\n")}
      </Text>
    </group>
  );
}

/* ================= GREENWOODS (North: center (0, -65), 40x40m) ================= */
function GreenwoodsModels() {
  const outpost = useMeshoptGLTF("./models/world/greenwoods.glb");
  const radio = useMeshoptGLTF("./models/world/radio-station.glb");
  return (
    <group>
      {/* Forest Outpost centerpiece sunk slightly into ground */}
      <primitive object={outpost.scene} position={[0, -0.18, -2]} rotation={[0, 0.2, 0]} scale={1.1} />
      {/* Project 01 Radio Station sunk slightly into ground */}
      <primitive object={radio.scene} position={[10, -0.18, 8]} rotation={[0, -0.6, 0]} scale={0.92} />
    </group>
  );
}

function GreenwoodsArea({ active }: { active: boolean }) {
  const dirtTex = useTexture("./textures/world/dirt_floor_diff.webp");
  useMemo(() => {
    dirtTex.wrapS = dirtTex.wrapT = THREE.RepeatWrapping;
    dirtTex.repeat.set(6, 6);
    dirtTex.colorSpace = THREE.SRGBColorSpace;
  }, [dirtTex]);

  const [cx, cz] = AREA_CENTERS.greenwoods;
  const cy = getTerrainHeight(cx, cz);

  // Subtle haze particles inside Radiation Zone corner (local -14, -13)
  const radHazeGeo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    const pts = new Float32Array(70 * 3);
    for (let i = 0; i < 70; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = Math.random() * 5.2;
      pts[i * 3] = Math.cos(a) * r;
      pts[i * 3 + 1] = 0.25 + Math.random() * 2.4;
      pts[i * 3 + 2] = Math.sin(a) * r;
    }
    g.setAttribute("position", new THREE.BufferAttribute(pts, 3));
    return g;
  }, []);

  const openProj = (id: string) => {
    const it = INTERACTABLES.find((x) => x.id === id);
    if (it) openInteractable(it);
  };

  return (
    <group position={[cx, cy, cz]} rotation={[0, AREA_DIRS.greenwoods.yaw, 0]} name="area-greenwoods">
      {/* Ground patch */}
      <mesh position={[0, 0.04, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[40, 40]} />
        <meshStandardMaterial map={dirtTex} color="#a7c492" roughness={0.92} />
      </mesh>
      {/* Woodland path */}
      <mesh position={[0, 0.06, 2]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[4.2, 34]} />
        <meshStandardMaterial map={dirtTex} color="#c4a782" roughness={0.9} />
      </mesh>

      {/* Skyline landmark visible from Base Camp when far away */}
      {!active && (
        <mesh position={[10, 6.2, 8]} castShadow>
          <cylinderGeometry args={[0.14, 0.48, 12.4, 6]} />
          <meshStandardMaterial color="#475569" wireframe />
        </mesh>
      )}
      <FloatingLabel position={[0, 11.2, 0]} text="PROJECTS" />

      {active && (
        <Suspense fallback={null}>
          <GreenwoodsModels />
        </Suspense>
      )}

      {/* 5 Project Signboards (None inside Radiation Zone (-14, -13)) */}
      <Signboard
        position={[7.2, 0, 8]}
        rotationY={-0.75}
        title="01 Distributed Ledger ABM"
        lines={["Capstone 1 • 13 Phases", "Java, Spring Boot, React, Docker"]}
        accent="#0284c7"
        onClick={clickItem("int-proj-ledger")}
      />
      <FloatingLabel position={[10, 10.5, 8]} text="01 WORK" onClick={() => openProj("int-proj-ledger")} />

      <group position={[11, 0, -9]} onClick={clickItem("int-proj-selectshans")}>
        <RigidBody type="fixed">
          <mesh position={[2.2, 1.3, 0]} castShadow userData={{ camCollider: true }}>
            <boxGeometry args={[3.4, 2.6, 2.2]} />
            <meshStandardMaterial color="#2c4a63" roughness={0.78} metalness={0.3} />
          </mesh>
        </RigidBody>
        <Signboard
          position={[-0.6, 0, 0.8]}
          rotationY={-0.7}
          title="02 SelectShans - RDT"
          lines={["Ransomware Detection", "Python, Flask, React.js, MySQL"]}
          accent="#65a30d"
        />
      </group>

      <group position={[0, 0, -14]} onClick={clickItem("int-proj-khata")}>
        <RigidBody type="fixed">
          <mesh position={[0, 1.4, -2.2]} castShadow userData={{ camCollider: true }}>
            <boxGeometry args={[3.6, 2.8, 2.4]} />
            <meshStandardMaterial color="#855836" roughness={0.85} />
          </mesh>
        </RigidBody>
        <Signboard
          position={[0, 0, 0]}
          rotationY={0}
          title="03 My Khata - Ledger System"
          lines={["Secure Banking & MFA", "React, Spring Boot, AWS, CI/CD"]}
          accent="#e11d48"
        />
      </group>

      <group position={[-11, 0, 2]} onClick={clickItem("int-proj-lexitree")}>
        <mesh position={[-2.2, 2.2, 0]} castShadow>
          <cylinderGeometry args={[0.45, 0.75, 4.4, 8]} />
          <meshStandardMaterial color="#6b4423" roughness={0.9} />
        </mesh>
        <mesh position={[-2.2, 5.0, 0]} castShadow>
          <dodecahedronGeometry args={[2.3, 1]} />
          <meshStandardMaterial color="#2e7d32" roughness={0.85} />
        </mesh>
        <Signboard
          position={[0.6, 0, 0.6]}
          rotationY={0.8}
          title="04 LexiTree - AVL Word Counter"
          lines={["O(log n) AVL Tree Analysis", "React.js, Azure, Data Structures"]}
          accent="#2563eb"
        />
      </group>

      <group position={[-10, 0, 12]} onClick={clickItem("int-proj-rythu")}>
        <mesh position={[-2.2, 0.08, 0]}>
          <boxGeometry args={[3.2, 0.16, 2.8]} />
          <meshStandardMaterial color="#3f6212" roughness={0.92} />
        </mesh>
        <Signboard
          position={[0.6, 0, 0.4]}
          rotationY={0.7}
          title="05 Rythu Mitra"
          lines={["Multilingual Voice Assistant", "Node.js, PostgreSQL, Supabase"]}
          accent="#059669"
        />
      </group>

      {/* Marked 12m Radiation Zone Corner (local (-14, -13), radius 6m) */}
      <group position={[-14, 0, -13]}>
        <mesh position={[0, 0.06, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[RADIATION_ZONE.radius, 32]} />
          <meshStandardMaterial color="#4d7c0f" emissive="#84cc16" emissiveIntensity={0.45} roughness={0.4} transparent opacity={0.82} />
        </mesh>
        <mesh position={[0, 0.08, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[RADIATION_ZONE.radius - 0.35, RADIATION_ZONE.radius, 32]} />
          <meshBasicMaterial color="#eab308" side={THREE.DoubleSide} />
        </mesh>
        {/* Warning signposts around edge */}
        {[0, 1.5, 3.1, 4.7].map((ang, i) => (
          <group key={i} position={[Math.cos(ang) * RADIATION_ZONE.radius, 0, Math.sin(ang) * RADIATION_ZONE.radius]}>
            <mesh position={[0, 0.8, 0]} castShadow>
              <cylinderGeometry args={[0.07, 0.07, 1.6, 6]} />
              <meshStandardMaterial color="#eab308" roughness={0.6} />
            </mesh>
            <mesh position={[0, 1.55, 0]}>
              <boxGeometry args={[0.9, 0.45, 0.08]} />
              <meshBasicMaterial color="#18181b" />
            </mesh>
            <Text position={[0, 1.55, 0.05]} fontSize={0.14} color="#facc15" anchorX="center" anchorY="middle">
              ☢ DANGER
            </Text>
          </group>
        ))}
        {/* Hazard barrels & green haze */}
        <mesh position={[0, 0.55, 0]} castShadow>
          <cylinderGeometry args={[0.36, 0.36, 1.1, 10]} />
          <meshStandardMaterial color="#eab308" roughness={0.5} />
        </mesh>
        <mesh position={[1.0, 0.55, 0.7]} castShadow>
          <cylinderGeometry args={[0.36, 0.36, 1.1, 10]} />
          <meshStandardMaterial color="#84cc16" emissive="#65a30d" emissiveIntensity={0.6} />
        </mesh>
        <points geometry={radHazeGeo}>
          <pointsMaterial size={0.18} color="#bef264" transparent opacity={0.65} depthWrite={false} />
        </points>
        <pointLight position={[0, 1.8, 0]} color="#84cc16" intensity={3.5} distance={12} />
      </group>
    </group>
  );
}

/* ================= QUARRY (South-East 120 deg: center (56.29, 32.5), 40x40m) ================= */
function QuarryModel() {
  const quarry = useMeshoptGLTF("./models/world/quarry.glb");
  return <primitive object={quarry.scene} position={[0, -0.25, -2]} rotation={[0, 0.35, 0]} scale={1.15} />;
}

function QuarryArea({ active }: { active: boolean }) {
  const quarryTex = useTexture("./textures/world/quarry_earth_diff.webp");
  useMemo(() => {
    quarryTex.wrapS = quarryTex.wrapT = THREE.RepeatWrapping;
    quarryTex.repeat.set(6, 6);
    quarryTex.colorSpace = THREE.SRGBColorSpace;
  }, [quarryTex]);

  const [cx, cz] = AREA_CENTERS.quarry;
  const cy = getTerrainHeight(cx, cz);

  const skillStations: { id: string; lx: number; lz: number; rotY: number; clusterIdx: number }[] = [
    { id: "int-skill-languages", lx: -11, lz: 8, rotY: 0.7, clusterIdx: 0 },
    { id: "int-skill-frameworks", lx: -11, lz: -6, rotY: 0.85, clusterIdx: 1 },
    { id: "int-skill-devops", lx: 11, lz: 8, rotY: -0.7, clusterIdx: 2 },
    { id: "int-skill-core", lx: 11, lz: -6, rotY: -0.85, clusterIdx: 3 },
  ];

  return (
    <group position={[cx, cy, cz]} rotation={[0, AREA_DIRS.quarry.yaw, 0]} name="area-quarry">
      {/* Ground */}
      <mesh position={[0, 0.04, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[40, 40]} />
        <meshStandardMaterial map={quarryTex} color="#e7c39a" roughness={0.92} />
      </mesh>

      {/* Skyline landmark visible from Base Camp when far away */}
      {!active && (
        <mesh position={[0, 6.2, -2]} castShadow>
          <cylinderGeometry args={[1.6, 2.0, 12.4, 12]} />
          <meshStandardMaterial color="#64748b" metalness={0.4} roughness={0.7} />
        </mesh>
      )}
      <FloatingLabel position={[0, 13.5, -2]} text="SKILLS & EXP" />

      {active && (
        <Suspense fallback={null}>
          <QuarryModel />
        </Suspense>
      )}

      {/* 4 Large Clearly Labelled Skill Stations (no ore lumps, no collect/mine) */}
      {skillStations.map((st) => {
        const cluster = PORTFOLIO.skillClusters[st.clusterIdx];
        return (
          <group key={st.id} position={[st.lx, 0, st.lz]} rotation={[0, st.rotY, 0]} onClick={clickItem(st.id)}>
            {/* Stone pedestal plinth */}
            <RigidBody type="fixed">
              <mesh position={[0, 0.4, 0]} castShadow receiveShadow userData={{ camCollider: true }}>
                <boxGeometry args={[4.6, 0.8, 1.4]} />
                <meshStandardMaterial color="#475569" roughness={0.85} />
              </mesh>
            </RigidBody>
            <Signboard
              position={[0, 0.4, 0]}
              title={`${cluster.oreName} — ${cluster.title}`}
              lines={cluster.skills}
              accent={cluster.color}
              width={4.4}
              height={2.0}
            />
          </group>
        );
      })}

      {/* 2 Large Internship Signboards */}
      <Signboard
        position={[-4.5, 0, -13]}
        rotationY={0.15}
        title="MeshaSec Technologies Pvt Ltd."
        lines={["Cybersecurity Research & AI Intern", "May 2026 - July 2026"]}
        accent="#2563eb"
        width={5.0}
        height={2.0}
        onClick={clickItem("int-exp-meshasec")}
      />
      <Signboard
        position={[4.5, 0, -13]}
        rotationY={-0.15}
        title="Cisco Networking Academy"
        lines={["Virtual Internship", "May 2024 - Jul 2024"]}
        accent="#0284c7"
        width={5.0}
        height={2.0}
        onClick={clickItem("int-exp-cisco")}
      />
    </group>
  );
}

/* ================= BURLINGTON (South-West -120 deg: center (-56.29, 32.5), 40x40m) ================= */
function Windmill({ position, rotationY = 0 }: { position: [number, number, number]; rotationY?: number }) {
  const bladesRef = useRef<THREE.Group>(null);
  useFrame((_, rawDt) => {
    if (bladesRef.current) bladesRef.current.rotation.z += Math.min(rawDt, 0.05) * 1.6;
  });

  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <mesh position={[0, 4.0, 0]} castShadow userData={{ camCollider: true }}>
        <cylinderGeometry args={[0.38, 0.72, 8.0, 10]} />
        <meshStandardMaterial color="#f1f5f9" roughness={0.7} />
      </mesh>
      <mesh position={[0, 8.1, 0.15]} castShadow>
        <boxGeometry args={[0.7, 0.7, 1.1]} />
        <meshStandardMaterial color="#334155" roughness={0.6} />
      </mesh>
      <group ref={bladesRef} position={[0, 8.1, 0.78]}>
        {[0, (Math.PI * 2) / 3, (Math.PI * 4) / 3].map((ang, i) => (
          <group key={i} rotation={[0, 0, ang]}>
            <mesh position={[0, 1.75, 0]} castShadow>
              <boxGeometry args={[0.24, 3.5, 0.06]} />
              <meshStandardMaterial color="#ffffff" roughness={0.5} />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  );
}

function BurlingtonHeroModel() {
  const burlington = useMeshoptGLTF("./models/world/burlington.glb");
  return <primitive object={burlington.scene} position={[12.5, -0.18, 12.5]} rotation={[0, -0.8, 0]} scale={0.95} />;
}

function BurlingtonWalker() {
  const walkerWaypoints = useMemo<[number, number, number][]>(() => {
    const pts: [number, number][] = [
      [0, 13],
      [0, -10],
      [-5, -10],
      [-5, 10],
    ];
    return pts.map(([lx, lz]) => {
      const [wx, wz] = areaLocalToWorld("burlington", lx, lz);
      return [wx, getTerrainHeight(wx, wz), wz];
    });
  }, []);

  return <PatrollingWalker waypoints={walkerWaypoints} speed={1.45} />;
}

function BurlingtonArea({ active }: { active: boolean }) {
  const gravelTex = useTexture("./textures/world/gravel_diff.webp");
  useMemo(() => {
    gravelTex.wrapS = gravelTex.wrapT = THREE.RepeatWrapping;
    gravelTex.repeat.set(4, 10);
    gravelTex.colorSpace = THREE.SRGBColorSpace;
  }, [gravelTex]);

  const [cx, cz] = AREA_CENTERS.burlington;
  const cy = getTerrainHeight(cx, cz);

  return (
    <>
      <group position={[cx, cy, cz]} rotation={[0, AREA_DIRS.burlington.yaw, 0]} name="area-burlington">
        {/* Town Meadow */}
        <mesh position={[0, 0.04, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[40, 40]} />
          <meshStandardMaterial color="#87ab69" roughness={0.9} />
        </mesh>
        {/* Main Asphalt / Paved Town Street */}
        <mesh position={[0, 0.06, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[6.4, 38]} />
          <meshStandardMaterial map={gravelTex} color="#64748b" roughness={0.86} />
        </mesh>

        {/* Lakeside Water Corner */}
        <mesh position={[13.5, 0.03, 13.5]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[8.5, 28]} />
          <meshStandardMaterial color="#0284c7" roughness={0.18} metalness={0.25} transparent opacity={0.86} />
        </mesh>

        {/* Water Tower (Skyline landmark visible from Base Camp) */}
        <group position={[-14, 0, -15]}>
          <mesh position={[0, 6.0, 0]} castShadow>
            <cylinderGeometry args={[0.35, 1.5, 12.0, 6]} />
            <meshStandardMaterial color="#475569" roughness={0.7} metalness={0.45} />
          </mesh>
          <mesh position={[0, 12.8, 0]} castShadow>
            <cylinderGeometry args={[2.5, 2.5, 3.2, 12]} />
            <meshStandardMaterial color="#64748b" roughness={0.55} metalness={0.4} />
          </mesh>
        </group>
        <FloatingLabel position={[0, 14.5, -4]} text="TOWN (BURLINGTON)" />

        {/* Bus Shelter (Profiles) */}
        <group position={[-4, 0, 11]} rotation={[0, Math.PI / 2, 0]} onClick={clickItem("int-billboards")}>
          <mesh position={[0, 1.4, -1.1]} castShadow userData={{ camCollider: true }}>
            <boxGeometry args={[4.4, 2.8, 0.25]} />
            <meshStandardMaterial color="#73787d" roughness={0.88} />
          </mesh>
          <mesh position={[0, 2.85, 0]} castShadow>
            <boxGeometry args={[4.6, 0.24, 2.4]} />
            <meshStandardMaterial color="#475569" roughness={0.8} />
          </mesh>
          <Text position={[0, 2.1, -0.92]} fontSize={0.28} color="#fef08a" anchorX="center">
            CODING PROFILES
          </Text>
        </group>

        {/* Silver Hatchback Car Prop */}
        <group position={[2.2, 0, 7]} rotation={[0, -0.25, 0]}>
          <mesh position={[0, 0.55, 0]} castShadow>
            <boxGeometry args={[1.75, 0.75, 3.6]} />
            <meshStandardMaterial color="#cbd5e1" roughness={0.35} metalness={0.6} />
          </mesh>
          <mesh position={[0, 1.1, -0.15]} castShadow>
            <boxGeometry args={[1.5, 0.6, 1.9]} />
            <meshStandardMaterial color="#94a3b8" roughness={0.3} metalness={0.5} />
          </mesh>
        </group>

        {/* School (Education) */}
        <group position={[-11, 0, 4]} onClick={clickItem("int-school")}>
          <RigidBody type="fixed">
            <mesh position={[0, 2.2, 0]} castShadow receiveShadow userData={{ camCollider: true }}>
              <boxGeometry args={[10.5, 4.4, 7.6]} />
              <meshStandardMaterial color="#9a6b52" roughness={0.86} />
            </mesh>
          </RigidBody>
          <mesh position={[0, 4.6, 0]} castShadow>
            <boxGeometry args={[11.0, 0.4, 8.0]} />
            <meshStandardMaterial color="#64748b" roughness={0.8} />
          </mesh>
          <Text position={[5.35, 2.8, 0]} rotation={[0, Math.PI / 2, 0]} fontSize={0.42} color="#ffffff" anchorX="center">
            BURLINGTON SCHOOL (EDUCATION)
          </Text>
        </group>

        {/* Post Office (Contact) */}
        <group position={[-10, 0, -11]} onClick={clickItem("int-postoffice")}>
          <RigidBody type="fixed">
            <mesh position={[0, 2.1, 0]} castShadow receiveShadow userData={{ camCollider: true }}>
              <boxGeometry args={[9.0, 4.2, 7.5]} />
              <meshStandardMaterial color="#475569" roughness={0.85} />
            </mesh>
          </RigidBody>
          <Text position={[4.6, 2.6, 0]} rotation={[0, Math.PI / 2, 0]} fontSize={0.42} color="#fde047" anchorX="center">
            POST OFFICE (CONTACT)
          </Text>
        </group>

        {/* Supermarket (local (10, -5)): Walls + PERMANENT Roof + Groceries + Standout Certifications */}
        <group position={[10, 0, -5]} onClick={clickItem("int-supermarket")}>
          <RigidBody type="fixed">
            {/* Back wall (+X), North wall (-Z), South wall (+Z), West front with wide 6m doorway */}
            <mesh position={[6.5, 2.5, 0]} castShadow receiveShadow userData={{ camCollider: true }}>
              <boxGeometry args={[0.5, 5.0, 13.0]} />
              <meshStandardMaterial color="#64748b" roughness={0.88} />
            </mesh>
            <mesh position={[0, 2.5, -6.3]} castShadow receiveShadow userData={{ camCollider: true }}>
              <boxGeometry args={[13.5, 5.0, 0.5]} />
              <meshStandardMaterial color="#64748b" roughness={0.88} />
            </mesh>
            <mesh position={[0, 2.5, 6.3]} castShadow receiveShadow userData={{ camCollider: true }}>
              <boxGeometry args={[13.5, 5.0, 0.5]} />
              <meshStandardMaterial color="#64748b" roughness={0.88} />
            </mesh>
            <mesh position={[-6.5, 2.5, -4.4]} castShadow receiveShadow userData={{ camCollider: true }}>
              <boxGeometry args={[0.5, 5.0, 4.2]} />
              <meshStandardMaterial color="#64748b" roughness={0.88} />
            </mesh>
            <mesh position={[-6.5, 2.5, 4.4]} castShadow receiveShadow userData={{ camCollider: true }}>
              <boxGeometry args={[0.5, 5.0, 4.2]} />
              <meshStandardMaterial color="#64748b" roughness={0.88} />
            </mesh>
          </RigidBody>
          {/* Terracotta Floor */}
          <mesh position={[0, 0.06, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
            <planeGeometry args={[13, 12.4]} />
            <meshStandardMaterial color="#9a5136" roughness={0.88} />
          </mesh>
          {/* PERMANENT ROOF (never disappears) */}
          <mesh position={[0, 5.15, 0]} castShadow receiveShadow>
            <boxGeometry args={[13.8, 0.4, 13.4]} />
            <meshStandardMaterial color="#334155" roughness={0.8} />
          </mesh>
          <Text position={[-6.85, 3.8, 0]} rotation={[0, -Math.PI / 2, 0]} fontSize={0.44} color="#fef08a" anchorX="center">
            SUPERMARKET • CERTIFICATIONS
          </Text>
          {/* Interior soft ceiling light */}
          <pointLight position={[0, 4.4, 0]} intensity={4.0} distance={14} color="#fff7ed" />

          {/* Grocery Shelves (3 aisles with colorful grocery items) */}
          {[-3.2, 3.2].map((az, idx) => (
            <group key={idx} position={[0.5, 0, az]}>
              <mesh position={[0, 1.15, 0]} castShadow>
                <boxGeometry args={[6.8, 2.3, 0.7]} />
                <meshStandardMaterial color="#92623a" roughness={0.85} />
              </mesh>
              {[-2.4, -1.2, 0, 1.2, 2.4].map((gx, gi) => (
                <group key={gi} position={[gx, 0, 0]}>
                  <mesh position={[0, 1.45, 0.25]}>
                    <boxGeometry args={[0.38, 0.42, 0.25]} />
                    <meshStandardMaterial color={["#ef4444", "#22c55e", "#f59e0b", "#38bdf8", "#a855f7"][(gi + idx) % 5]} roughness={0.5} />
                  </mesh>
                  <mesh position={[0.25, 2.05, -0.22]}>
                    <cylinderGeometry args={[0.14, 0.14, 0.4, 8]} />
                    <meshStandardMaterial color={["#fb923c", "#10b981", "#eab308", "#ec4899", "#60a5fa"][(gi + idx) % 5]} roughness={0.45} />
                  </mesh>
                </group>
              ))}
            </group>
          ))}

          {/* Standout Certifications Pedestals in center aisle */}
          {[
            { z: -1.4, label: "AWS DVA-C02", color: "#f59e0b" },
            { z: 0, label: "GH-900 & AZ-900", color: "#38bdf8" },
            { z: 1.4, label: "WBAN & LeetCode", color: "#a855f7" },
          ].map((cert, ci) => (
            <group key={ci} position={[3.6, 0, cert.z]}>
              <mesh position={[0, 0.65, 0]} castShadow>
                <cylinderGeometry args={[0.45, 0.55, 1.3, 12]} />
                <meshStandardMaterial color="#1e293b" metalness={0.5} roughness={0.4} />
              </mesh>
              <mesh position={[0, 1.6, 0]}>
                <octahedronGeometry args={[0.32, 0]} />
                <meshStandardMaterial color={cert.color} emissive={cert.color} emissiveIntensity={0.95} roughness={0.2} />
              </mesh>
              <Text position={[-0.6, 1.6, 0]} rotation={[0, -Math.PI / 2, 0]} fontSize={0.2} color="#fef08a" anchorX="center">
                {cert.label}
              </Text>
            </group>
          ))}
        </group>

        {/* Several Windmills with Turning Blades */}
        <Windmill position={[-16, 0, 14]} rotationY={0.8} />
        <Windmill position={[-17, 0, -4]} rotationY={1.2} />
        <Windmill position={[16, 0, -15]} rotationY={-0.6} />

        {active && (
          <Suspense fallback={null}>
            <BurlingtonHeroModel />
          </Suspense>
        )}
      </group>

      {active && (
        <Suspense fallback={null}>
          <BurlingtonWalker />
        </Suspense>
      )}
    </>
  );
}

/* ================= ROOT AREAS WRAPPER WITH LAZY LOADING & CLEAN PROMPTS ================= */
export function Areas() {
  const playerPos = useGameStore((s) => s.playerPos);
  const nearestInteractableId = useGameStore((s) => s.nearestInteractableId);

  const [loadedGw, setLoadedGw] = useState(false);
  const [loadedQ, setLoadedQ] = useState(false);
  const [loadedB, setLoadedB] = useState(false);

  // Lazy-load & active-cull each area's heavy GLBs as the player heads down its road (< 54m from center; hysteresis > 64m)
  useFrame(() => {
    const dGw = Math.hypot(playerPos[0] - AREA_CENTERS.greenwoods[0], playerPos[2] - AREA_CENTERS.greenwoods[1]);
    const dQ = Math.hypot(playerPos[0] - AREA_CENTERS.quarry[0], playerPos[2] - AREA_CENTERS.quarry[1]);
    const dB = Math.hypot(playerPos[0] - AREA_CENTERS.burlington[0], playerPos[2] - AREA_CENTERS.burlington[1]);
    if (dGw < 54 && !loadedGw) setLoadedGw(true);
    else if (dGw > 64 && loadedGw) setLoadedGw(false);
    if (dQ < 54 && !loadedQ) setLoadedQ(true);
    else if (dQ > 64 && loadedQ) setLoadedQ(false);
    if (dB < 54 && !loadedB) setLoadedB(true);
    else if (dB > 64 && loadedB) setLoadedB(false);
  });

  const nearest = INTERACTABLES.find((x) => x.id === nearestInteractableId);

  return (
    <>
      <GreenwoodsArea active={loadedGw} />
      <QuarryArea active={loadedQ} />
      <BurlingtonArea active={loadedB} />

      {/* Clean small floating marker ONLY on the nearest interactable (no huge green rings!) */}
      {nearest && (
        <Text
          position={[nearest.position[0], getTerrainHeight(nearest.position[0], nearest.position[2]) + 3.4, nearest.position[2]]}
          fontSize={0.34}
          color="#ffffff"
          outlineWidth={0.04}
          outlineColor="#0f172a"
          anchorX="center"
          anchorY="middle"
        >
          {`[E] ${nearest.label}`}
        </Text>
      )}
    </>
  );
}
