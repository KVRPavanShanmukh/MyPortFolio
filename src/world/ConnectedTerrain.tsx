import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { RigidBody, CuboidCollider } from "@react-three/rapier";
import { computeBoundsTree, disposeBoundsTree, acceleratedRaycast } from "three-mesh-bvh";
import { getTerrainHeight } from "../data/worldLayout";

if (!(THREE.BufferGeometry.prototype as unknown as { computeBoundsTree?: unknown }).computeBoundsTree) {
  THREE.BufferGeometry.prototype.computeBoundsTree = computeBoundsTree;
  THREE.BufferGeometry.prototype.disposeBoundsTree = disposeBoundsTree;
  THREE.Mesh.prototype.raycast = acceleratedRaycast;
}

const WORLD_SIZE = 560;
const SEGMENTS = 180;

function colorAt(x: number, z: number, y: number, target: THREE.Color) {
  const distCamp = Math.hypot(x, z);
  const onWestRoad = x < -12 && x > -258 && Math.abs(z) < 5.2;
  const onEastRoad = x > 12 && x < 245 && Math.abs(z - Math.sin(x * 0.03) * 4) < 4.5;

  if (onWestRoad) {
    target.setRGB(0.22, 0.24, 0.26);
    return;
  }
  if (onEastRoad) {
    target.setRGB(0.45, 0.27, 0.16);
    return;
  }
  if (distCamp < 34) {
    target.setRGB(0.32, 0.3, 0.22);
    return;
  }
  if (z < -215 && Math.abs(x) < 95) {
    target.setRGB(y < -0.8 ? 0.14 : 0.22, y < -0.8 ? 0.2 : 0.25, y < -0.8 ? 0.15 : 0.24);
    return;
  }
  if (z < -60 && Math.abs(x) < 120) {
    target.setRGB(y > 4.5 ? 0.27 : 0.23, y > 4.5 ? 0.29 : 0.33, y > 4.5 ? 0.27 : 0.16);
    return;
  }
  if (x < -70 && Math.abs(z) < 120) {
    target.setRGB(0.26, 0.35, 0.18);
    return;
  }
  if (x > 70 && Math.abs(z) < 130) {
    target.setRGB(y < -1.5 ? 0.25 : 0.67, y < -1.5 ? 0.24 : 0.45, y < -1.5 ? 0.21 : 0.22);
    return;
  }
  target.setRGB(0.28, 0.34, 0.2);
}

export function ConnectedTerrain() {
  const geometry = useMemo(() => {
    const geo = new THREE.PlaneGeometry(WORLD_SIZE, WORLD_SIZE, SEGMENTS, SEGMENTS);
    geo.rotateX(-Math.PI / 2);

    const pos = geo.attributes.position as THREE.BufferAttribute;
    const colors = new Float32Array(pos.count * 3);
    const c = new THREE.Color();

    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i);
      const vz = pos.getZ(i);
      const vy = getTerrainHeight(vx, vz);
      pos.setY(i, vy);
      colorAt(vx, vz, vy, c);
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
    }

    // Cut out the 110x110m Greenwoods high-detail PBR terrain patch (x in [-55, 55], z in [-193, -83])
    const oldIdx = geo.getIndex();
    if (oldIdx) {
      const kept: number[] = [];
      const arr = oldIdx.array;
      for (let i = 0; i < arr.length; i += 3) {
        const a = arr[i];
        const b = arr[i + 1];
        const d = arr[i + 2];
        const cx = (pos.getX(a) + pos.getX(b) + pos.getX(d)) / 3;
        const cz = (pos.getZ(a) + pos.getZ(b) + pos.getZ(d)) / 3;
        const insideGreenwoods = cx > -55 && cx < 55 && cz > -193 && cz < -83;
        if (!insideGreenwoods) {
          kept.push(a, b, d);
        }
      }
      geo.setIndex(kept);
    }

    geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    geo.computeVertexNormals();
    geo.computeBoundsTree();
    return geo;
  }, []);

  useEffect(() => {
    return () => {
      geometry.disposeBoundsTree?.();
      geometry.dispose();
    };
  }, [geometry]);

  return (
    <group>
      <RigidBody type="fixed" colliders="trimesh" friction={1.1}>
        <mesh geometry={geometry} receiveShadow userData={{ camCollider: true }}>
          <meshStandardMaterial vertexColors roughness={0.94} metalness={0.04} />
        </mesh>
      </RigidBody>

      <RigidBody type="fixed">
        <CuboidCollider args={[280, 20, 2]} position={[0, 10, -278]} />
        <CuboidCollider args={[280, 20, 2]} position={[0, 10, 278]} />
        <CuboidCollider args={[2, 20, 280]} position={[-278, 10, 0]} />
        <CuboidCollider args={[2, 20, 280]} position={[278, 10, 0]} />
      </RigidBody>
    </group>
  );
}
