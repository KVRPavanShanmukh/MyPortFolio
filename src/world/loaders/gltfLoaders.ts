import { useEffect, useState } from "react";
import * as THREE from "three";
import { useThree } from "@react-three/fiber";
import { GLTFLoader, type GLTF } from "three/examples/jsm/loaders/GLTFLoader.js";
import { DRACOLoader } from "three/examples/jsm/loaders/DRACOLoader.js";
import { KTX2Loader } from "three/examples/jsm/loaders/KTX2Loader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { assetUrl } from "../../utils/assetUrl";

let sharedDraco: DRACOLoader | null = null;
let sharedKtx2: KTX2Loader | null = null;
const gltfCache = new Map<string, Promise<GLTF>>();

function getLoader(gl: THREE.WebGLRenderer): GLTFLoader {
  if (!sharedDraco) {
    sharedDraco = new DRACOLoader();
    sharedDraco.setDecoderPath(assetUrl("draco/gltf/"));
  }
  if (!sharedKtx2) {
    sharedKtx2 = new KTX2Loader();
    sharedKtx2.setTranscoderPath(assetUrl("basis/"));
    sharedKtx2.detectSupport(gl);
  }
  const loader = new GLTFLoader();
  loader.setDRACOLoader(sharedDraco);
  loader.setKTX2Loader(sharedKtx2);
  loader.setMeshoptDecoder(MeshoptDecoder);
  return loader;
}

export function loadOptimizedGLTF(url: string, gl: THREE.WebGLRenderer): Promise<GLTF> {
  const existing = gltfCache.get(url);
  if (existing) return existing;
  const loader = getLoader(gl);
  const promise = loader.loadAsync(url);
  gltfCache.set(url, promise);
  return promise;
}

export function useOptimizedGLTF(url: string): GLTF | null {
  const gl = useThree((s) => s.gl);
  const [gltf, setGltf] = useState<GLTF | null>(null);

  useEffect(() => {
    let alive = true;
    loadOptimizedGLTF(url, gl)
      .then((res) => {
        if (alive) setGltf(res);
      })
      .catch((err) => {
        console.error(`Failed to load GLTF ${url}:`, err);
      });
    return () => {
      alive = false;
    };
  }, [url, gl]);

  return gltf;
}
