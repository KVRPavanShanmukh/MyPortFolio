import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { RigidBody } from "@react-three/rapier";
import { getTerrainHeight, getTrailCenterX } from "../../data/worldLayout";
import { useGameStore } from "../../state/useGameStore";
import { assetUrl } from "../../utils/assetUrl";

const PATCH_SIZE = 116;
const PATCH_CENTER_Z = -138;
const SEGMENTS = 220;

const LAYER_IDS = ["dirt_floor", "brown_mud_02", "bicolour_gravel", "forest_floor", "mossy_rock"] as const;

async function loadImageBitmapFromUrl(url: string): Promise<ImageBitmap> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status} loading ${url}`);
  const blob = await res.blob();
  return createImageBitmap(blob);
}

interface TerrainTextureArrays {
  diffArray: THREE.DataArrayTexture;
  norArray: THREE.DataArrayTexture;
  raoArray: THREE.DataArrayTexture;
  dummyNormal: THREE.DataTexture;
}

async function buildTerrainTextureArrays(texRes: number): Promise<TerrainTextureArrays> {
  const depth = LAYER_IDS.length;
  const layerBytes = texRes * texRes * 4;
  const diffBuf = new Uint8Array(layerBytes * depth);
  const norBuf = new Uint8Array(layerBytes * depth);
  const raoBuf = new Uint8Array(layerBytes * depth);

  const canvas = document.createElement("canvas");
  canvas.width = texRes;
  canvas.height = texRes;
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!;

  for (let i = 0; i < depth; i++) {
    const id = LAYER_IDS[i];
    const [diffImg, norImg, roughImg, aoImg] = await Promise.all([
      loadImageBitmapFromUrl(assetUrl(`textures/greenwoods/${id}_diff_2k.webp`)),
      loadImageBitmapFromUrl(assetUrl(`textures/greenwoods/${id}_nor_gl_2k.webp`)),
      loadImageBitmapFromUrl(assetUrl(`textures/greenwoods/${id}_rough_2k.webp`)),
      loadImageBitmapFromUrl(assetUrl(`textures/greenwoods/${id}_ao_2k.webp`)),
    ]);

    ctx.clearRect(0, 0, texRes, texRes);
    ctx.drawImage(diffImg, 0, 0, texRes, texRes);
    const diffData = ctx.getImageData(0, 0, texRes, texRes).data;
    diffBuf.set(diffData, i * layerBytes);

    ctx.clearRect(0, 0, texRes, texRes);
    ctx.drawImage(norImg, 0, 0, texRes, texRes);
    const norData = ctx.getImageData(0, 0, texRes, texRes).data;
    norBuf.set(norData, i * layerBytes);

    ctx.clearRect(0, 0, texRes, texRes);
    ctx.drawImage(roughImg, 0, 0, texRes, texRes);
    const roughData = ctx.getImageData(0, 0, texRes, texRes).data;

    ctx.clearRect(0, 0, texRes, texRes);
    ctx.drawImage(aoImg, 0, 0, texRes, texRes);
    const aoData = ctx.getImageData(0, 0, texRes, texRes).data;

    const offset = i * layerBytes;
    for (let p = 0; p < texRes * texRes; p++) {
      const k = p * 4;
      const lum = (diffData[k] * 0.3 + diffData[k + 1] * 0.59 + diffData[k + 2] * 0.11) | 0;
      raoBuf[offset + k] = roughData[k];
      raoBuf[offset + k + 1] = aoData[k];
      raoBuf[offset + k + 2] = lum;
      raoBuf[offset + k + 3] = 255;
    }

    diffImg.close();
    norImg.close();
    roughImg.close();
    aoImg.close();
  }

  const makeArrayTex = (buf: Uint8Array, srgb: boolean) => {
    const t = new THREE.DataArrayTexture(buf, texRes, texRes, depth);
    t.format = THREE.RGBAFormat;
    t.type = THREE.UnsignedByteType;
    t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.magFilter = THREE.LinearFilter;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    t.generateMipmaps = true;
    t.anisotropy = 8;
    t.needsUpdate = true;
    return t;
  };

  const dummyNormal = new THREE.DataTexture(new Uint8Array([128, 128, 255, 255]), 1, 1);
  dummyNormal.colorSpace = THREE.NoColorSpace;
  dummyNormal.needsUpdate = true;

  return {
    diffArray: makeArrayTex(diffBuf, true),
    norArray: makeArrayTex(norBuf, false),
    raoArray: makeArrayTex(raoBuf, false),
    dummyNormal,
  };
}

function buildWaterNormalTexture(): THREE.DataTexture {
  const s = 128;
  const data = new Uint8Array(s * s * 4);
  for (let y = 0; y < s; y++) {
    for (let x = 0; x < s; x++) {
      const u = (x / s) * Math.PI * 2;
      const v = (y / s) * Math.PI * 2;
      const nx = Math.cos(u * 3 + Math.sin(v * 2)) * 0.25 + Math.cos(u * 7 - v * 5) * 0.12;
      const ny = Math.sin(v * 4 + Math.cos(u * 3)) * 0.25 + Math.sin(v * 6 + u * 4) * 0.12;
      const idx = (y * s + x) * 4;
      data[idx] = Math.round((nx * 0.5 + 0.5) * 255);
      data[idx + 1] = Math.round((ny * 0.5 + 0.5) * 255);
      data[idx + 2] = 245;
      data[idx + 3] = 255;
    }
  }
  const tex = new THREE.DataTexture(data, s, s);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.NoColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function GreenwoodsTerrain() {
  const quality = useGameStore((s) => s.quality);
  const targetRes = quality === "high" ? 2048 : 1024;
  const [arrays, setArrays] = useState<TerrainTextureArrays | null>(null);

  useEffect(() => {
    let alive = true;
    let built: TerrainTextureArrays | null = null;
    buildTerrainTextureArrays(targetRes)
      .then((res) => {
        if (!alive) {
          res.diffArray.dispose();
          res.norArray.dispose();
          res.raoArray.dispose();
          res.dummyNormal.dispose();
          return;
        }
        built = res;
        setArrays(res);
      })
      .catch((err) => console.error("Greenwoods PBR array build error:", err));

    return () => {
      alive = false;
      if (built) {
        built.diffArray.dispose();
        built.norArray.dispose();
        built.raoArray.dispose();
        built.dummyNormal.dispose();
      }
    };
  }, [targetRes]);

  const geometry = useMemo(() => {
    const geo = new THREE.PlaneGeometry(PATCH_SIZE, PATCH_SIZE, SEGMENTS, SEGMENTS);
    geo.rotateX(-Math.PI / 2);

    const pos = geo.attributes.position as THREE.BufferAttribute;
    const splatAttr = new Float32Array(pos.count * 4);
    const extraRock = new Float32Array(pos.count);

    for (let i = 0; i < pos.count; i++) {
      const lx = pos.getX(i);
      const lz = pos.getZ(i) + PATCH_CENTER_Z;
      pos.setZ(i, lz);
      const ly = getTerrainHeight(lx, lz);
      pos.setY(i, ly);

      const trailX = getTrailCenterX(lz);
      const dx = lx - trailX;
      const absDx = Math.abs(dx);
      const streamX = -15.5 + Math.sin(lz * 0.065) * 2.4;
      const dStream = Math.abs(lx - streamX);
      const padDist = Math.hypot(lx - 6.5, lz + 142);

      // Layer weights: [0=dirt, 1=mud, 2=gravel, 3=forest_floor, 4=mossy_rock]
      const wDirt = Math.max(0, 1 - absDx / 2.2) + Math.max(0, 1 - padDist / 6.2) * 0.7;
      const rutBoost =
        Math.exp(-Math.pow((dx + 0.72) / 0.38, 2)) + Math.exp(-Math.pow((dx - 0.72) / 0.38, 2));
      const wMud = rutBoost * 0.9 + Math.max(0, 1 - dStream / 4.2) * 1.1;
      const wGravel =
        Math.exp(-Math.pow((absDx - 2.2) / 1.1, 2)) * 0.85 +
        Math.max(0, 1 - Math.abs(dStream - 4.2) / 2.5) * 0.55;
      const wForest = absDx > 2.4 ? Math.min(1.2, (absDx - 2.4) / 3.2) : 0.08;
      const wRock = dx > 4.8 ? Math.min(1.6, (dx - 4.8) / 3.2) : dStream < 2.2 ? 0.45 : 0;

      splatAttr[i * 4] = wDirt;
      splatAttr[i * 4 + 1] = wMud;
      splatAttr[i * 4 + 2] = wGravel;
      splatAttr[i * 4 + 3] = wForest;
      extraRock[i] = wRock;
    }

    geo.setAttribute("aSplatA", new THREE.BufferAttribute(splatAttr, 4));
    geo.setAttribute("aSplatRock", new THREE.BufferAttribute(extraRock, 1));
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

  const material = useMemo(() => {
    if (!arrays) return null;
    const mat = new THREE.MeshStandardMaterial({
      roughness: 0.92,
      metalness: 0.04,
      normalMap: arrays.dummyNormal,
    });
    mat.customProgramCacheKey = () => `gw-5splat-${targetRes}`;
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uDiffArr = { value: arrays.diffArray };
      shader.uniforms.uNorArr = { value: arrays.norArray };
      shader.uniforms.uRaoArr = { value: arrays.raoArray };

      shader.vertexShader = shader.vertexShader
        .replace(
          "#include <common>",
          `#include <common>
           attribute vec4 aSplatA;
           attribute float aSplatRock;
           varying vec4 vSplatA;
           varying float vSplatRock;
           varying vec3 vWorldPos;
           varying float vSlopeUp;`,
        )
        .replace(
          "#include <begin_vertex>",
          `#include <begin_vertex>
           vSplatA = aSplatA;
           vSplatRock = aSplatRock;
           vec4 wp = modelMatrix * vec4(transformed, 1.0);
           vWorldPos = wp.xyz;
           vSlopeUp = normalize(mat3(modelMatrix) * objectNormal).y;`,
        );

      shader.fragmentShader = shader.fragmentShader
        .replace(
          "#include <common>",
          `#include <common>
           uniform sampler2DArray uDiffArr;
           uniform sampler2DArray uNorArr;
           uniform sampler2DArray uRaoArr;
           varying vec4 vSplatA;
           varying float vSplatRock;
           varying vec3 vWorldPos;
           varying float vSlopeUp;

           float gwHash(vec2 p) {
             return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
           }
           float gwNoise(vec2 p) {
             vec2 i = floor(p);
             vec2 f = fract(p);
             vec2 u = f * f * (3.0 - 2.0 * f);
             return mix(
               mix(gwHash(i), gwHash(i + vec2(1.0, 0.0)), u.x),
               mix(gwHash(i + vec2(0.0, 1.0)), gwHash(i + vec2(1.0, 1.0)), u.x),
               u.y
             );
           }
           void sampleAntiTile(int idx, vec2 wp, out vec3 col, out vec3 nor, out vec3 rao) {
             vec2 uv1 = wp * 0.36;
             mat2 rot = mat2(0.798, -0.602, 0.602, 0.798);
             vec2 uv2 = (rot * wp) * 0.115;
             float n = smoothstep(0.25, 0.75, gwNoise(wp * 0.18));
             col = mix(texture(uDiffArr, vec3(uv1, float(idx))).rgb, texture(uDiffArr, vec3(uv2, float(idx))).rgb, n);
             nor = mix(texture(uNorArr, vec3(uv1, float(idx))).xyz, texture(uNorArr, vec3(uv2, float(idx))).xyz, n);
             rao = mix(texture(uRaoArr, vec3(uv1, float(idx))).rgb, texture(uRaoArr, vec3(uv2, float(idx))).rgb, n);
           }`,
        )
        .replace(
          "#include <map_fragment>",
          `#include <map_fragment>
           vec3 c0, n0, r0;
           vec3 c1, n1, r1;
           vec3 c2, n2, r2;
           vec3 c3, n3, r3;
           vec3 c4, n4, r4;
           sampleAntiTile(0, vWorldPos.xz, c0, n0, r0);
           sampleAntiTile(1, vWorldPos.xz, c1, n1, r1);
           sampleAntiTile(2, vWorldPos.xz, c2, n2, r2);
           sampleAntiTile(3, vWorldPos.xz, c3, n3, r3);
           sampleAntiTile(4, vWorldPos.xz, c4, n4, r4);

           float slopeRock = smoothstep(0.84, 0.54, vSlopeUp) * 1.75;
           float macroNoise = gwNoise(vWorldPos.xz * 0.24) * 0.28;
           float w0 = max(0.001, vSplatA.x + macroNoise * 0.4);
           float w1 = max(0.001, vSplatA.y + macroNoise * 0.35);
           float w2 = max(0.001, vSplatA.z * 0.55 + macroNoise * 0.35);
           float w3 = max(0.001, vSplatA.w + macroNoise * 0.45);
           float w4 = max(0.001, vSplatRock + slopeRock);

           // Tone-match Poly Haven sets to greenwoods-1.png: dark brown earth trail + lush mossy green forest floor
           c0 *= vec3(0.42, 0.36, 0.28);
           c1 *= vec3(0.38, 0.33, 0.26);
           c2 *= vec3(0.46, 0.42, 0.36);
           c3 = mix(c3 * vec3(0.44, 0.72, 0.30), c4 * vec3(0.74, 0.90, 0.58), 0.32);
           c4 *= vec3(0.66, 0.74, 0.64);

           // Height-based contrast blend so pebbles/rocks poke sharply through mud & turf
           float h0 = w0 * (0.35 + r0.b);
           float h1 = w1 * (0.35 + r1.b);
           float h2 = w2 * (0.42 + r2.b);
           float h3 = w3 * (0.35 + r3.b);
           float h4 = w4 * (0.45 + r4.b);
           float m = max(max(max(h0, h1), max(h2, h3)), h4);
           float sharpness = 0.16;
           float b0 = max(0.0, h0 - (m - sharpness));
           float b1 = max(0.0, h1 - (m - sharpness));
           float b2 = max(0.0, h2 - (m - sharpness));
           float b3 = max(0.0, h3 - (m - sharpness));
           float b4 = max(0.0, h4 - (m - sharpness));
           float bSum = max(0.0001, b0 + b1 + b2 + b3 + b4);
           b0 /= bSum; b1 /= bSum; b2 /= bSum; b3 /= bSum; b4 /= bSum;

           vec3 blendedCol = c0 * b0 + c1 * b1 + c2 * b2 + c3 * b3 + c4 * b4;
           vec3 gwNormal = normalize(n0 * b0 + n1 * b1 + n2 * b2 + n3 * b3 + n4 * b4);
           float gwRough = r0.r * b0 + r1.r * b1 + r2.r * b2 + r3.r * b3 + r4.r * b4;
           float gwAo = r0.g * b0 + r1.g * b1 + r2.g * b2 + r3.g * b3 + r4.g * b4;

           // Natural damp puddle sheen inside sunken wheel ruts
           float puddleMask = smoothstep(0.58, 0.85, vSplatA.y) * smoothstep(0.45, 0.72, gwNoise(vWorldPos.xz * 0.48));
           blendedCol *= mix(1.0, 0.62, puddleMask);
           gwRough = mix(gwRough, 0.09, puddleMask);
           gwNormal = normalize(mix(gwNormal, vec3(0.5, 0.5, 1.0), puddleMask * 0.85));

           diffuseColor.rgb *= blendedCol;`,
        )
        .replace(
          "#include <roughnessmap_fragment>",
          `float roughnessFactor = roughness * gwRough;`,
        )
        .replace(
          "#include <normal_fragment_maps>",
          `vec3 mapN = gwNormal * 2.0 - 1.0;
           mapN.xy *= 1.15;
           normal = normalize(tbn * mapN);`,
        )
        .replace(
          "#include <aomap_fragment>",
          `reflectedLight.indirectDiffuse *= gwAo;
           #if defined( USE_ENVMAP ) && defined( STANDARD )
             float gwDotNV = saturate( dot( geometryNormal, geometryViewDir ) );
             reflectedLight.indirectSpecular *= computeSpecularOcclusion( gwDotNV, gwAo, material.roughness );
           #endif`,
        );
    };
    return mat;
  }, [arrays, targetRes]);

  const fallbackMat = useMemo(
    () => new THREE.MeshStandardMaterial({ color: "#3b4229", roughness: 0.94, metalness: 0.04 }),
    [],
  );

  useEffect(() => {
    return () => {
      material?.dispose();
      fallbackMat.dispose();
    };
  }, [material, fallbackMat]);

  // Shallow stream water along left side
  const waterNormal = useMemo(() => buildWaterNormalTexture(), []);
  const waterGeo = useMemo(() => {
    const g = new THREE.PlaneGeometry(14, 96, 16, 48);
    g.rotateX(-Math.PI / 2);
    const p = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      const lz = p.getZ(i) - 148;
      const sx = -15.5 + Math.sin(lz * 0.065) * 2.4;
      p.setX(i, p.getX(i) + sx);
      p.setZ(i, lz);
    }
    g.computeVertexNormals();
    return g;
  }, []);

  const waterMatRef = useRef<THREE.MeshStandardMaterial>(null);
  useFrame((_, dt) => {
    if (waterMatRef.current?.normalMap) {
      waterMatRef.current.normalMap.offset.y -= dt * 0.08;
      waterMatRef.current.normalMap.offset.x += dt * 0.02;
    }
  });

  return (
    <group name="greenwoods-terrain-group">
      <RigidBody type="fixed" colliders="trimesh" friction={1.15}>
        <mesh geometry={geometry} material={material || fallbackMat} receiveShadow userData={{ camCollider: true }} />
      </RigidBody>

      {/* Shallow forest stream */}
      <mesh geometry={waterGeo} position={[0, -0.58, 0]} receiveShadow>
        <meshStandardMaterial
          ref={waterMatRef}
          color="#213830"
          roughness={0.08}
          metalness={0.22}
          normalMap={waterNormal}
          normalScale={new THREE.Vector2(0.55, 0.55)}
          transparent
          opacity={0.86}
        />
      </mesh>
    </group>
  );
}
