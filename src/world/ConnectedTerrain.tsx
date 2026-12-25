import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { RigidBody, CuboidCollider } from "@react-three/rapier";
import { computeBoundsTree, disposeBoundsTree, acceleratedRaycast } from "three-mesh-bvh";
import { getTerrainHeight } from "../data/worldLayout";

// Attach BVH raycast acceleration globally once
if (!(THREE.BufferGeometry.prototype as unknown as { computeBoundsTree?: unknown }).computeBoundsTree) {
  THREE.BufferGeometry.prototype.computeBoundsTree = computeBoundsTree;
  THREE.BufferGeometry.prototype.disposeBoundsTree = disposeBoundsTree;
  THREE.Mesh.prototype.raycast = acceleratedRaycast;
}

const WORLD_SIZE = 560;
const SEGMENTS = 180;

function colorAt(x: number, z: number, y: number, target: THREE.Color) {
  const distCamp = Math.hypot(x, z);
  const onNorthRoad = z < -12 && z > -225 && Math.abs(x + Math.sin(z * 0.03) * 3) < 4.5;
  const onWestRoad = x < -12 && x > -258 && Math.abs(z) < 5.2;
  const onEastRoad = x > 12 && x < 245 && Math.abs(z - Math.sin(x * 0.03) * 4) < 4.5;

  if (onNorthRoad) {
    target.setRGB(0.28, 0.21, 0.14); // Rutted dark-brown forest trail
    return;
  }
  if (onWestRoad) {
    target.setRGB(0.22, 0.24, 0.26); // Cracked grey asphalt
    return;
  }
  if (onEastRoad) {
    target.setRGB(0.45, 0.27, 0.16); // Red-brown quarry track
    return;
  }

  if (distCamp < 34) {
    target.setRGB(0.32, 0.3, 0.22); // Packed Base Camp earth & mossy edge
    return;
  }

  // Radiation Zone northern basin
  if (z < -215 && Math.abs(x) < 95) {
    if (y < -0.8) {
      target.setRGB(0.14, 0.2, 0.15);
    } else {
      target.setRGB(0.22, 0.25, 0.24);
    }
    return;
  }

  // Greenwoods north
  if (z < -60 && Math.abs(x) < 120) {
    if (y > 4.5) {
      target.setRGB(0.27, 0.29, 0.27); // Mossy dark-grey rock face
    } else {
      target.setRGB(0.23, 0.33, 0.16); // Forest turf
    }
    return;
  }

  // Burlington west
  if (x < -70 && Math.abs(z) < 120) {
    target.setRGB(0.26, 0.35, 0.18); // Town grass verges
    return;
  }

  // Quarry east
  if (x > 70 && Math.abs(z) < 130) {
    if (y < -1.5) {
      target.setRGB(0.25, 0.24, 0.21); // Deep pit rock
    } else {
      target.setRGB(0.67, 0.45, 0.22); // Sunlit ochre & orange scree
    }
    return;
  }

  // Outer wilds blend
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

      {/* Invisible world perimeter walls preventing falling off the 560x560 map */}
      <RigidBody type="fixed">
        <CuboidCollider args={[280, 20, 2]} position={[0, 10, -278]} />
        <CuboidCollider args={[280, 20, 2]} position={[0, 10, 278]} />
        <CuboidCollider args={[2, 20, 280]} position={[-278, 10, 0]} />
        <CuboidCollider args={[2, 20, 280]} position={[278, 10, 0]} />
      </RigidBody>
    </group>
  );
}
