import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";
import { createRequire } from "node:module";
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import {
  dedup,
  flatten,
  getBounds,
  meshopt,
  prune,
  resample,
  simplify,
  textureCompress,
  weld,
} from "@gltf-transform/functions";
import { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } from "meshoptimizer";
import { ktx2 } from "ktx2-encoder/gltf-transform";

const require = createRequire(import.meta.url);
const fbx2gltf = require("fbx2gltf");

const RAW = "E:/portfolio/assets-raw";
const OUT_GW = "E:/portfolio/public/models/greenwoods";
const OUT_CHAR = "E:/portfolio/public/models/characters";
const OUT_TEX = "E:/portfolio/public/textures/greenwoods";
const OUT_HDRI = "E:/portfolio/public/hdris";
const SCRATCH = "C:/Users/HP/.gemini/antigravity/brain/f2dcf5d7-adab-451e-b502-23037ffefd44/scratch/opt_tmp";

for (const d of [OUT_GW, OUT_CHAR, OUT_TEX, OUT_HDRI, SCRATCH]) {
  fs.mkdirSync(d, { recursive: true });
}

await MeshoptDecoder.ready;
await MeshoptEncoder.ready;
await MeshoptSimplifier.ready;

const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({
  "meshopt.decoder": MeshoptDecoder,
  "meshopt.encoder": MeshoptEncoder,
});

async function decodeImageToRgba(buffer) {
  const { data, info } = await sharp(Buffer.from(buffer))
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  return {
    width: info.width,
    height: info.height,
    data: new Uint8Array(data.buffer, data.byteOffset, data.byteLength),
  };
}

function countTriangles(doc) {
  let tris = 0;
  for (const mesh of doc.getRoot().listMeshes()) {
    for (const prim of mesh.listPrimitives()) {
      const idx = prim.getIndices();
      if (idx) tris += idx.getCount() / 3;
      else {
        const pos = prim.getAttribute("POSITION");
        if (pos) tris += pos.getCount() / 3;
      }
    }
  }
  return Math.round(tris);
}

function keepOnlyNode(doc, keepMeshName) {
  const scene = doc.getRoot().getDefaultScene() || doc.getRoot().listScenes()[0];
  const allMeshNodes = doc.getRoot().listNodes().filter((n) => n.getMesh());
  let kept = false;
  for (const n of allMeshNodes) {
    const mName = n.getMesh()?.getName() || n.getName();
    if (!kept && (mName === keepMeshName || n.getName() === keepMeshName)) {
      n.setTranslation([0, 0, 0]);
      kept = true;
    } else {
      n.setMesh(null);
      scene.removeChild(n);
    }
  }
}

function enforceFoliageAlphaMask(doc) {
  for (const mat of doc.getRoot().listMaterials()) {
    const name = mat.getName().toLowerCase();
    if (mat.getAlphaMode() === "BLEND" || /twig|leaf|fern|grass|shrub|foliage/.test(name)) {
      if (mat.getBaseColorTexture()) {
        mat.setAlphaMode("MASK");
        mat.setAlphaCutoff(0.42);
        mat.setDoubleSided(true);
      }
    }
  }
}

function normalizeScaleAndGround(doc, targetHeightMeters, centerXZ = true) {
  const scene = doc.getRoot().getDefaultScene() || doc.getRoot().listScenes()[0];
  const bounds = getBounds(scene);
  const sizeY = Math.max(0.0001, bounds.max[1] - bounds.min[1]);
  const scale = targetHeightMeters ? targetHeightMeters / sizeY : 1;

  const cx = centerXZ ? (bounds.min[0] + bounds.max[0]) / 2 : 0;
  const cz = centerXZ ? (bounds.min[2] + bounds.max[2]) / 2 : 0;
  const minY = bounds.min[1];

  const wrapper = doc.createNode("NormalizedRoot");
  const children = [...scene.listChildren()];
  for (const ch of children) {
    scene.removeChild(ch);
    wrapper.addChild(ch);
  }
  wrapper.setScale([scale, scale, scale]);
  wrapper.setTranslation([-cx * scale, -minY * scale, -cz * scale]);
  scene.addChild(wrapper);
}

async function compressToKtx2AndMeshopt(doc, maxTexSize, { useRdo = false } = {}) {
  await doc.transform(
    textureCompress({
      encoder: sharp,
      resize: [maxTexSize, maxTexSize],
      targetFormat: "png",
    }),
  );

  await doc.transform(
    ktx2({
      slots: /^(baseColorTexture|emissiveTexture)$/,
      isUASTC: false,
      qualityLevel: 215,
      compressionLevel: 2,
      needSupercompression: true,
      generateMipmap: true,
      isKTX2File: true,
      isPerceptual: true,
      isSetKTX2SRGBTransferFunc: true,
      imageDecoder: decodeImageToRgba,
    }),
    ktx2({
      slots: /^(normalTexture|metallicRoughnessTexture|occlusionTexture)$/,
      isUASTC: true,
      uastcLDRQualityLevel: 0,
      needSupercompression: true,
      enableRDO: true,
      rdoQualityLevel: 2.0,
      generateMipmap: true,
      isKTX2File: true,
      isNormalMap: true,
      isPerceptual: false,
      isSetKTX2SRGBTransferFunc: false,
      imageDecoder: decodeImageToRgba,
    }),
    ktx2({
      isUASTC: false,
      qualityLevel: 215,
      compressionLevel: 2,
      needSupercompression: true,
      generateMipmap: true,
      isKTX2File: true,
      isPerceptual: true,
      isSetKTX2SRGBTransferFunc: true,
      imageDecoder: decodeImageToRgba,
    }),
    meshopt({ encoder: MeshoptEncoder, level: "medium" }),
  );
}

async function processStaticModel({
  inputPath,
  outputPath,
  targetTris,
  maxTexSize,
  targetHeight,
  label,
  keepMeshName = null,
  isFoliage = false,
  useRdo = false,
}) {
  const doc = await io.read(inputPath);
  if (keepMeshName) keepOnlyNode(doc, keepMeshName);
  if (isFoliage) enforceFoliageAlphaMask(doc);

  await doc.transform(dedup(), prune(), weld({ tolerance: 0.002 }));

  const beforeTris = countTriangles(doc);
  const beforeBytes = fs.statSync(inputPath).size;

  if (beforeTris > targetTris) {
    const ratio = Math.max(0.001, Math.min(0.95, targetTris / beforeTris));
    await doc.transform(
      simplify({
        simplifier: MeshoptSimplifier,
        ratio,
        error: 1.0,
        lockBorder: false,
      }),
    );
  }

  normalizeScaleAndGround(doc, targetHeight, true);
  await doc.transform(flatten(), prune());
  await compressToKtx2AndMeshopt(doc, maxTexSize, { useRdo });
  await io.write(outputPath, doc);

  const afterTris = countTriangles(doc);
  const afterBytes = fs.statSync(outputPath).size;
  console.log(
    `[MODEL] ${label}: tris ${beforeTris.toLocaleString()} -> ${afterTris.toLocaleString()} | ${(beforeBytes / 1048576).toFixed(2)} MB -> ${(afterBytes / 1024).toFixed(1)} KB`,
  );
}

function stripRootMotionXZ(animation) {
  for (const ch of animation.listChannels()) {
    const targetNode = ch.getTargetNode();
    if (!targetNode) continue;
    const nName = targetNode.getName();
    if (ch.getTargetPath() === "translation" && /hips/i.test(nName)) {
      const sampler = ch.getSampler();
      const output = sampler?.getOutput();
      if (!output) continue;
      const arr = output.getArray();
      if (!arr || arr.length < 3) continue;
      const x0 = arr[0];
      const z0 = arr[2];
      const next = new Float32Array(arr.length);
      for (let i = 0; i < arr.length; i += 3) {
        next[i] = x0;
        next[i + 1] = arr[i + 1];
        next[i + 2] = z0;
      }
      output.setArray(next);
    }
  }
}

async function processCharacter(name, clipEntries, outPath) {
  const glbPaths = {};
  for (const [clipName, fbxName] of clipEntries) {
    const dest = path.join(SCRATCH, `${name}-${clipName}.glb`);
    await fbx2gltf(path.join(RAW, "characters", fbxName), dest, ["--binary"]);
    glbPaths[clipName] = dest;
  }

  const baseDoc = await io.read(glbPaths[clipEntries[0][0]]);
  const beforeTris = countTriangles(baseDoc);

  const baseAnims = baseDoc.getRoot().listAnimations();
  if (baseAnims[0]) {
    baseAnims[0].setName(clipEntries[0][0]);
    stripRootMotionXZ(baseAnims[0]);
  }

  const baseNodes = new Map();
  for (const n of baseDoc.getRoot().listNodes()) {
    if (n.getName()) baseNodes.set(n.getName(), n);
  }

  for (const [clipName] of clipEntries.slice(1)) {
    const animDoc = await io.read(glbPaths[clipName]);
    for (const srcAnim of animDoc.getRoot().listAnimations()) {
      const dstAnim = baseDoc.createAnimation(clipName);
      for (const srcCh of srcAnim.listChannels()) {
        const srcNode = srcCh.getTargetNode();
        const dstNode = srcNode ? baseNodes.get(srcNode.getName()) : null;
        if (!dstNode) continue;
        const srcSampler = srcCh.getSampler();
        if (!srcSampler) continue;
        const inAcc = srcSampler.getInput();
        const outAcc = srcSampler.getOutput();
        if (!inAcc || !outAcc) continue;

        const dstIn = baseDoc.createAccessor().setType(inAcc.getType()).setArray(inAcc.getArray().slice());
        const dstOut = baseDoc.createAccessor().setType(outAcc.getType()).setArray(outAcc.getArray().slice());
        const dstSampler = baseDoc
          .createAnimationSampler()
          .setInterpolation(srcSampler.getInterpolation())
          .setInput(dstIn)
          .setOutput(dstOut);
        const dstCh = baseDoc
          .createAnimationChannel()
          .setTargetNode(dstNode)
          .setTargetPath(srcCh.getTargetPath())
          .setSampler(dstSampler);
        dstAnim.addChannel(dstCh);
        dstAnim.addSampler(dstSampler);
      }
      stripRootMotionXZ(dstAnim);
    }
  }

  const scene = baseDoc.getRoot().getDefaultScene() || baseDoc.getRoot().listScenes()[0];
  const bounds = getBounds(scene);
  const h = Math.max(0.01, bounds.max[1] - bounds.min[1]);
  const scale = 1.75 / h;
  const cx = (bounds.min[0] + bounds.max[0]) / 2;
  const cz = (bounds.min[2] + bounds.max[2]) / 2;
  const rootWrapper = baseDoc.createNode("CharacterRoot");
  for (const ch of [...scene.listChildren()]) {
    scene.removeChild(ch);
    rootWrapper.addChild(ch);
  }
  rootWrapper.setScale([scale, scale, scale]);
  rootWrapper.setTranslation([-cx * scale, -bounds.min[1] * scale, -cz * scale]);
  scene.addChild(rootWrapper);

  await baseDoc.transform(dedup(), prune(), resample());
  await compressToKtx2AndMeshopt(baseDoc, 2048, { useRdo: true });
  await io.write(outPath, baseDoc);

  const afterTris = countTriangles(baseDoc);
  const outBytes = fs.statSync(outPath).size;
  console.log(
    `[CHAR] ${name}: tris ${beforeTris} -> ${afterTris} | anims: ${baseDoc.getRoot().listAnimations().map((a) => a.getName()).join(",")} | ${(outBytes / 1048576).toFixed(2)} MB`,
  );
}

async function processTerrainTextures() {
  const sets = ["dirt_floor", "brown_mud_02", "bicolour_gravel", "forest_floor", "mossy_rock"];
  for (const id of sets) {
    const srcDir = path.join(RAW, "polyhaven", "textures", id);
    for (const f of fs.readdirSync(srcDir)) {
      const src = path.join(srcDir, f);
      const outName = f.replace(/\.(jpg|jpeg|png)$/i, ".webp");
      const dest = path.join(OUT_TEX, outName);
      await sharp(src).resize(2048, 2048, { fit: "inside", withoutEnlargement: true }).webp({ quality: 86 }).toFile(dest);
      console.log(`[TEX] ${outName}: ${(fs.statSync(dest).size / 1024).toFixed(1)} KB`);
    }
  }
  const hdriSrc = path.join(RAW, "polyhaven", "hdris", "alps_field_1k.hdr");
  const hdriDest = path.join(OUT_HDRI, "greenwoods-day.hdr");
  fs.copyFileSync(hdriSrc, hdriDest);
  console.log(`[HDRI] greenwoods-day.hdr: ${(fs.statSync(hdriDest).size / 1048576).toFixed(2)} MB`);
}

async function main() {
  await processStaticModel({
    inputPath: path.join(RAW, "generated", "radio-station.glb"),
    outputPath: path.join(OUT_GW, "radio-station.glb"),
    targetTris: 115000,
    maxTexSize: 2048,
    targetHeight: 9.4,
    label: "radio-station",
    useRdo: true,
  });

  const phModels = [
    // 4 distinct conifer variants (alpha-masked fir & pine variants)
    { id: "fir_tree_01", outName: "fir_tree_01", keepMeshName: "NurbsPath.006", targetTris: 14000, maxTexSize: 1024, isFoliage: true },
    { id: "pine_sapling_small", outName: "pine_sapling_small", keepMeshName: "pine_sapling_small_a", targetTris: 12000, maxTexSize: 1024, isFoliage: true },
    { id: "pine_sapling_small", outName: "pine_var_b", keepMeshName: "pine_sapling_small_b", targetTris: 12000, maxTexSize: 1024, isFoliage: true },
    { id: "pine_sapling_small", outName: "pine_var_c", keepMeshName: "pine_sapling_small_c", targetTris: 12000, maxTexSize: 1024, isFoliage: true },
    // Logs & stumps
    { id: "dead_tree_trunk", outName: "dead_tree_trunk", targetTris: 8000, maxTexSize: 1024 },
    { id: "tree_stump_01", outName: "tree_stump_01", targetTris: 6000, maxTexSize: 1024 },
    // Mossy cliffs & boulders
    { id: "rock_moss_set_01", outName: "rock_moss_set_01", targetTris: 12000, maxTexSize: 1024 },
    { id: "rock_moss_set_02", outName: "rock_moss_set_02", targetTris: 12000, maxTexSize: 1024 },
    { id: "rock_face_01", outName: "rock_face_01", targetTris: 14000, maxTexSize: 1024 },
    { id: "boulder_01", outName: "boulder_01", targetTris: 8000, maxTexSize: 1024 },
    // Grass, ferns, shrubs
    { id: "grass_medium_01", outName: "grass_medium_01", keepMeshName: "grass_medium_01_tall_a_LOD0", targetTris: 4000, maxTexSize: 1024, isFoliage: true },
    { id: "grass_medium_02", outName: "grass_medium_02", keepMeshName: "grass_medium_02_a", targetTris: 4000, maxTexSize: 1024, isFoliage: true },
    { id: "fern_02", outName: "fern_02", keepMeshName: "fern_02_a", targetTris: 4000, maxTexSize: 1024, isFoliage: true },
    { id: "shrub_01", outName: "shrub_01", targetTris: 10000, maxTexSize: 1024, isFoliage: true },
    { id: "shrub_02", outName: "shrub_02", keepMeshName: "shrub_02_a", targetTris: 8000, maxTexSize: 1024, isFoliage: true },
    // Distant mountain
    { id: "mountainside", outName: "mountainside", targetTris: 18000, maxTexSize: 2048, useRdo: true },
  ];

  for (const m of phModels) {
    await processStaticModel({
      inputPath: path.join(RAW, "polyhaven", "models", m.id, `${m.id}.gltf`),
      outputPath: path.join(OUT_GW, `${m.outName}.glb`),
      targetTris: m.targetTris,
      maxTexSize: m.maxTexSize,
      targetHeight: null,
      label: m.outName,
      keepMeshName: m.keepMeshName || null,
      isFoliage: Boolean(m.isFoliage),
      useRdo: Boolean(m.useRdo),
    });
  }

  await processCharacter(
    "scavenger",
    [
      ["idle", "scavenger-idle.fbx"],
      ["walk", "scavenger-walking.fbx"],
      ["run", "scavenger-running.fbx"],
    ],
    path.join(OUT_CHAR, "scavenger.glb"),
  );
  await processCharacter(
    "walker",
    [
      ["idle", "walker-idle.fbx"],
      ["walk", "walker-walking.fbx"],
    ],
    path.join(OUT_CHAR, "walker.glb"),
  );

  await processTerrainTextures();
  console.log("ALL STEP 2 ASSETS BUILT SUCCESSFULLY.");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
