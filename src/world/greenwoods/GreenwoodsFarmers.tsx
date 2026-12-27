import { Suspense, useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { useTexture } from "@react-three/drei";
import { RigidBody } from "@react-three/rapier";
import * as SkeletonUtils from "three/examples/jsm/utils/SkeletonUtils.js";
import { AREA_CENTERS, getTerrainHeight } from "../../data/worldLayout";
import { useMeshoptGLTF } from "../gltfLoader";
import { GW_POS } from "./greenwoodsLayout";

type FarmerClip = "plant_plant" | "plant_tree" | "watering";

interface FarmerSpec {
  id: string;
  x: number;
  z: number;
  ry: number;
  clip: FarmerClip;
  tint: string;
  phase: number;
}

function localGroundY(lx: number, lz: number): number {
  return getTerrainHeight(AREA_CENTERS.greenwoods[0] + lx, AREA_CENTERS.greenwoods[1] + lz);
}

/** Real Mixamo Farmer loaded from farmer.glb (525 KB) with real clothes (farmer_diff.webp) & skin/face (farmer_hair.webp) */
function MixamoFarmer({ spec }: { spec: FarmerSpec }) {
  const gltf = useMeshoptGLTF("./models/characters/farmer.glb");
  const clothesTex = useTexture("./models/characters/tex/farmer_diff.webp");
  const bodyTex = useTexture("./models/characters/tex/farmer_hair.webp");

  useMemo(() => {
    clothesTex.flipY = false;
    clothesTex.colorSpace = THREE.SRGBColorSpace;
    clothesTex.needsUpdate = true;

    bodyTex.flipY = false;
    bodyTex.colorSpace = THREE.SRGBColorSpace;
    bodyTex.needsUpdate = true;
  }, [clothesTex, bodyTex]);

  const mixerRef = useRef<THREE.AnimationMixer | null>(null);
  const propTargetRef = useRef<THREE.Object3D | null>(null);

  const cloned = useMemo(() => {
    const clone = SkeletonUtils.clone(gltf.scene);
    clone.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const m = obj as THREE.Mesh;
        m.castShadow = true;
        m.receiveShadow = true;
        // Bind distinct real Mixamo materials by exported glTF material name!
        const mats = Array.isArray(m.material) ? m.material : [m.material];
        const nextMats = mats.map((raw) => {
          const mn = (raw?.name || "").toLowerCase();
          const isClothes = mn.includes("clothes");
          return new THREE.MeshStandardMaterial({
            map: isClothes ? clothesTex : bodyTex,
            color: new THREE.Color(isClothes ? spec.tint : "#ffffff"),
            roughness: isClothes ? 0.8 : 0.72,
            metalness: 0.03,
          });
        });
        m.material = Array.isArray(m.material) ? nextMats : nextMats[0];
      }
      if (!propTargetRef.current && obj.name.toLowerCase().includes("righthand")) {
        propTargetRef.current = obj;
      }
    });
    return clone;
  }, [gltf, clothesTex, bodyTex, spec.tint]);

  useEffect(() => {
    const mixer = new THREE.AnimationMixer(cloned);
    mixerRef.current = mixer;
    const clip = gltf.animations.find((a) => a.name === spec.clip) ?? gltf.animations[0];
    if (clip) {
      const act = mixer.clipAction(clip);
      act.reset().play();
      act.time = spec.phase % Math.max(0.1, clip.duration);
    }
    return () => {
      mixer.stopAllAction();
      mixer.uncacheRoot(cloned);
    };
  }, [cloned, gltf, spec.clip, spec.phase]);

  // Attach small watering can or sapling directly in the farmer's hand when appropriate
  useEffect(() => {
    const hand = propTargetRef.current;
    if (!hand || spec.clip === "plant_plant") return;
    const prop = new THREE.Group();
    if (spec.clip === "watering") {
      const body = new THREE.Mesh(
        new THREE.CylinderGeometry(10, 12, 22, 8),
        new THREE.MeshStandardMaterial({ color: "#0284c7", metalness: 0.55, roughness: 0.35 }),
      );
      const spout = new THREE.Mesh(
        new THREE.CylinderGeometry(2.5, 4, 24, 6),
        new THREE.MeshStandardMaterial({ color: "#0369a1", metalness: 0.55, roughness: 0.35 }),
      );
      spout.rotation.z = -0.8;
      spout.position.set(14, 4, 0);
      prop.add(body, spout);
      prop.position.set(0, 10, 10);
    } else if (spec.clip === "plant_tree") {
      const stem = new THREE.Mesh(
        new THREE.CylinderGeometry(1.8, 3, 28, 6),
        new THREE.MeshStandardMaterial({ color: "#5c4028", roughness: 0.9 }),
      );
      const leaves = new THREE.Mesh(
        new THREE.DodecahedronGeometry(11, 0),
        new THREE.MeshStandardMaterial({ color: "#2e7d32", roughness: 0.85 }),
      );
      leaves.position.set(0, 16, 0);
      prop.add(stem, leaves);
      prop.position.set(0, 10, 8);
    }
    hand.add(prop);
    return () => {
      hand.remove(prop);
    };
  }, [cloned, spec.clip]);

  useFrame((_, rawDt) => {
    mixerRef.current?.update(Math.min(rawDt, 0.05));
  });

  const y = localGroundY(spec.x, spec.z);

  return (
    <group position={[spec.x, y, spec.z]} rotation={[0, spec.ry, 0]}>
      <RigidBody type="fixed" colliders="hull">
        <mesh position={[0, 0.85, 0]} visible={false}>
          <cylinderGeometry args={[0.3, 0.3, 1.65, 6]} />
        </mesh>
      </RigidBody>
      <primitive object={cloned} scale={0.01} />
    </group>
  );
}

/** 9 real Mixamo Farmers spread across the 2x enlarged ploughed farm */
export function GreenwoodsFarmers() {
  const [fx, fz] = GW_POS.projFarmland;
  const specs = useMemo<FarmerSpec[]>(
    () => [
      { id: "f-pp-1", x: fx - 9.5, z: fz - 8.2, ry: 0.3, clip: "plant_plant", tint: "#ffffff", phase: 0.2 },
      { id: "f-pp-2", x: fx - 2.0, z: fz - 8.0, ry: -0.2, clip: "plant_plant", tint: "#d9ead3", phase: 3.1 },
      { id: "f-pp-3", x: fx + 5.8, z: fz - 7.6, ry: 0.9, clip: "plant_plant", tint: "#cfe2f3", phase: 4.8 },
      { id: "f-pt-1", x: fx + 8.4, z: fz - 1.5, ry: 1.1, clip: "plant_tree", tint: "#fff2cc", phase: 1.4 },
      { id: "f-pt-2", x: fx + 9.2, z: fz + 5.8, ry: -1.4, clip: "plant_tree", tint: "#fce5cd", phase: 5.2 },
      { id: "f-pt-3", x: fx - 10.2, z: fz + 6.2, ry: 0.5, clip: "plant_tree", tint: "#e8f5e9", phase: 2.3 },
      { id: "f-wa-1", x: fx - 6.8, z: fz + 1.2, ry: 0.6, clip: "watering", tint: "#ffffff", phase: 0.9 },
      { id: "f-wa-2", x: fx + 0.5, z: fz + 2.5, ry: -0.5, clip: "watering", tint: "#e1f5fe", phase: 2.7 },
      { id: "f-wa-3", x: fx + 2.8, z: fz + 8.0, ry: 2.1, clip: "watering", tint: "#f3e5f5", phase: 4.0 },
    ],
    [fx, fz],
  );

  return (
    <group>
      {specs.map((spec) => (
        <Suspense key={spec.id} fallback={null}>
          <MixamoFarmer spec={spec} />
        </Suspense>
      ))}
    </group>
  );
}
