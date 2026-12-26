import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame, useThree } from "@react-three/fiber";

function MovingClouds() {
  const groupRef = useRef<THREE.Group>(null);

  const clouds = useMemo(
    () => [
      { x: -65, y: 46, z: -80, s: 1.5 },
      { x: 25, y: 52, z: -95, s: 1.8 },
      { x: 85, y: 44, z: -20, s: 1.4 },
      { x: -95, y: 50, z: 35, s: 1.6 },
      { x: 40, y: 48, z: 85, s: 1.5 },
      { x: -30, y: 54, z: 15, s: 1.7 },
      { x: 105, y: 52, z: 45, s: 1.3 },
      { x: -115, y: 46, z: -45, s: 1.5 },
    ],
    [],
  );

  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 0.05);
    if (!groupRef.current) return;
    for (const child of groupRef.current.children) {
      child.position.x += dt * 1.4;
      if (child.position.x > 140) child.position.x = -140;
    }
  });

  return (
    <group ref={groupRef}>
      {clouds.map((c, idx) => (
        <group key={idx} position={[c.x, c.y, c.z]} scale={c.s}>
          <mesh position={[0, 0, 0]}>
            <sphereGeometry args={[5.5, 10, 8]} />
            <meshBasicMaterial color="#ffffff" transparent opacity={0.92} />
          </mesh>
          <mesh position={[4.5, -0.6, 0.8]}>
            <sphereGeometry args={[4.2, 10, 8]} />
            <meshBasicMaterial color="#f8fafc" transparent opacity={0.9} />
          </mesh>
          <mesh position={[-4.2, -0.8, -0.6]}>
            <sphereGeometry args={[4.0, 10, 8]} />
            <meshBasicMaterial color="#f8fafc" transparent opacity={0.9} />
          </mesh>
          <mesh position={[1.5, 1.8, -1.2]}>
            <sphereGeometry args={[3.8, 10, 8]} />
            <meshBasicMaterial color="#ffffff" transparent opacity={0.94} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

export function WorldEnvironment() {
  const { gl, scene } = useThree();

  // Build pure PMREM procedural studio/sky environment map (never renders objects into main scene!)
  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    pmrem.compileEquirectangularShader();

    const envScene = new THREE.Scene();
    envScene.background = new THREE.Color("#b8e1ff");

    const topLight = new THREE.Mesh(
      new THREE.PlaneGeometry(40, 40),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 2.5, 2.8), side: THREE.DoubleSide }),
    );
    topLight.position.set(0, 14, 0);
    topLight.rotation.x = Math.PI / 2;
    envScene.add(topLight);

    const sunDisc = new THREE.Mesh(
      new THREE.CircleGeometry(6, 16),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(4.0, 3.6, 2.8), side: THREE.DoubleSide }),
    );
    sunDisc.position.set(14, 12, 10);
    sunDisc.lookAt(0, 0, 0);
    envScene.add(sunDisc);

    const rimLight = new THREE.Mesh(
      new THREE.PlaneGeometry(30, 14),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(1.5, 1.8, 2.2), side: THREE.DoubleSide }),
    );
    rimLight.position.set(-14, 5, -14);
    rimLight.lookAt(0, 0, 0);
    envScene.add(rimLight);

    const groundBounce = new THREE.Mesh(
      new THREE.PlaneGeometry(40, 40),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(0.6, 0.75, 0.5), side: THREE.DoubleSide }),
    );
    groundBounce.position.set(0, -10, 0);
    groundBounce.rotation.x = -Math.PI / 2;
    envScene.add(groundBounce);

    const rt = pmrem.fromScene(envScene, 0.04);
    scene.environment = rt.texture;

    return () => {
      scene.environment = null;
      rt.dispose();
      pmrem.dispose();
    };
  }, [gl, scene]);

  const skyGeo = useMemo(() => {
    const geo = new THREE.SphereGeometry(240, 24, 16);
    const pos = geo.attributes.position as THREE.BufferAttribute;
    const cols = new Float32Array(pos.count * 3);
    const top = new THREE.Color("#4594e6");
    const mid = new THREE.Color("#8cc8f8");
    const bot = new THREE.Color("#d8efff");
    const c = new THREE.Color();
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i);
      const t = THREE.MathUtils.clamp((y + 20) / 180, 0, 1);
      if (t < 0.35) c.copy(bot).lerp(mid, t / 0.35);
      else c.copy(mid).lerp(top, (t - 0.35) / 0.65);
      cols[i * 3] = c.r;
      cols[i * 3 + 1] = c.g;
      cols[i * 3 + 2] = c.b;
    }
    geo.setAttribute("color", new THREE.BufferAttribute(cols, 3));
    return geo;
  }, []);

  return (
    <>
      <color attach="background" args={["#93ccf8"]} />
      <fogExp2 attach="fog" args={["#cce7fa", 0.0032]} />

      {/* Gradient Sky Dome */}
      <mesh geometry={skyGeo}>
        <meshBasicMaterial vertexColors side={THREE.BackSide} fog={false} />
      </mesh>

      <MovingClouds />

      <ambientLight intensity={0.65} color="#eef6ff" />
      <hemisphereLight args={["#d8eeff", "#6b8550", 0.85]} />
      <directionalLight
        position={[65, 95, 55]}
        intensity={2.4}
        color="#fff6e0"
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-near={5}
        shadow-camera-far={260}
        shadow-camera-left={-95}
        shadow-camera-right={95}
        shadow-camera-top={95}
        shadow-camera-bottom={-95}
        shadow-bias={-0.0004}
      />
    </>
  );
}
