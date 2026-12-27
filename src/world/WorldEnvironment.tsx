import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame, useThree } from "@react-three/fiber";
import { getSoftCloudTexture } from "./proceduralTextures";

// Shared slow day/night cycle state (0 = bright noon, 1 = night)
export const dayNightState = {
  phase: 0.25, // Start in bright clear daytime
  nightFactor: 0,
  override: null as number | null,
};

function MovingClouds() {
  const groupRef = useRef<THREE.Group>(null);
  const cloudTex = useMemo(() => getSoftCloudTexture(), []);

  const clouds = useMemo(
    () => [
      { x: -65, y: 46, z: -80, s: 1.8 },
      { x: 25, y: 52, z: -95, s: 2.2 },
      { x: 85, y: 44, z: -20, s: 1.6 },
      { x: -95, y: 50, z: 35, s: 1.9 },
      { x: 40, y: 48, z: 85, s: 1.7 },
      { x: -30, y: 54, z: 15, s: 2.0 },
      { x: 105, y: 52, z: 45, s: 1.5 },
      { x: -115, y: 46, z: -45, s: 1.8 },
    ],
    [],
  );

  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 0.05);
    if (!groupRef.current) return;
    for (const child of groupRef.current.children) {
      child.position.x += dt * 1.1;
      if (child.position.x > 145) child.position.x = -145;
    }
  });

  return (
    <group ref={groupRef}>
      {clouds.map((c, idx) => (
        <group key={idx} position={[c.x, c.y, c.z]} scale={c.s}>
          <sprite position={[0, 0, 0]} scale={[20, 10, 1]}>
            <spriteMaterial map={cloudTex} color="#ffffff" transparent opacity={0.86} depthWrite={false} fog />
          </sprite>
          <sprite position={[6.5, -0.8, 1.5]} scale={[15, 8.5, 1]}>
            <spriteMaterial map={cloudTex} color="#f1f7fd" transparent opacity={0.78} depthWrite={false} fog />
          </sprite>
          <sprite position={[-6.0, -0.9, -1.2]} scale={[14, 7.8, 1]}>
            <spriteMaterial map={cloudTex} color="#f4f9ff" transparent opacity={0.74} depthWrite={false} fog />
          </sprite>
        </group>
      ))}
    </group>
  );
}

export function WorldEnvironment() {
  const { gl, scene } = useThree();
  const sunRef = useRef<THREE.DirectionalLight>(null);
  const ambRef = useRef<THREE.AmbientLight>(null);
  const hemiRef = useRef<THREE.HemisphereLight>(null);
  const bgRef = useRef<THREE.Color>(null);
  const fogRef = useRef<THREE.FogExp2>(null);
  const cDayBg = useMemo(() => new THREE.Color("#93ccf8"), []);
  const cNightBg = useMemo(() => new THREE.Color("#0b1528"), []);
  const cDayFog = useMemo(() => new THREE.Color("#cce7fa"), []);
  const cNightFog = useMemo(() => new THREE.Color("#11203a"), []);

  // Expose helper for instant day/night inspection screenshots
  useEffect(() => {
    const w = window as unknown as Record<string, unknown>;
    w.__setNight = (n: number | null) => {
      dayNightState.override = n;
    };
    return () => {
      delete w.__setNight;
    };
  }, []);

  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 0.05);
    // Exact repeating cycle: 3 min (180s) day + 3 min (180s) night = 360s, with smooth 10s transitions!
    if (dayNightState.override !== null) {
      dayNightState.nightFactor = THREE.MathUtils.clamp(dayNightState.override, 0, 1);
    } else {
      dayNightState.phase = (dayNightState.phase + dt / 360) % 1;
      const tSec = dayNightState.phase * 360;
      let nf = 0;
      if (tSec < 170) nf = 0;
      else if (tSec < 180) nf = (tSec - 170) / 10;
      else if (tSec < 350) nf = 1;
      else nf = 1 - (tSec - 350) / 10;
      dayNightState.nightFactor = THREE.MathUtils.clamp(nf, 0, 1);
    }
    const nf = dayNightState.nightFactor;
    if (bgRef.current) bgRef.current.copy(cDayBg).lerp(cNightBg, nf);
    if (fogRef.current) fogRef.current.color.copy(cDayFog).lerp(cNightFog, nf);
    if (sunRef.current) sunRef.current.intensity = THREE.MathUtils.lerp(2.4, 0.35, nf);
    if (ambRef.current) ambRef.current.intensity = THREE.MathUtils.lerp(0.65, 0.24, nf);
    if (hemiRef.current) hemiRef.current.intensity = THREE.MathUtils.lerp(0.85, 0.28, nf);
  });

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
      <color ref={bgRef} attach="background" args={["#93ccf8"]} />
      <fogExp2 ref={fogRef} attach="fog" args={["#cce7fa", 0.0032]} />

      {/* Gradient Sky Dome */}
      <mesh geometry={skyGeo}>
        <meshBasicMaterial vertexColors side={THREE.BackSide} fog={false} />
      </mesh>

      <MovingClouds />

      <ambientLight ref={ambRef} intensity={0.65} color="#eef6ff" />
      <hemisphereLight ref={hemiRef} args={["#d8eeff", "#6b8550", 0.85]} />
      <directionalLight
        ref={sunRef}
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
