// Single source of truth for Greenwoods Stage 1 heightmap, kacha mud roads, building pads, and compound wall.
// Local coordinates relative to AREA_CENTERS.greenwoods (0, -65).
// Entrance toll gate is at local (0, +20) => EXACTLY 45 m from Base Camp (0, 0).

export const GW_BOUNDS = {
  minX: -62,
  maxX: 62,
  minZ: -128,
  maxZ: 20,
} as const;

export const GATE_HALF_WIDTH = 5.0; // Toll gate spans x ∈ [-5.0, +5.0] at z = +20 (exact 10 m opening)

export const GW_POS = {
  checkpost: [0, 20] as [number, number],
  radioStation: [-14, 10] as [number, number],
  outpost: [14, 10] as [number, number],
  projLedger: [0, 11] as [number, number],
  projBank: [-8, -72] as [number, number],        // Top of Bank Hill (~18 m high, flat crown)
  projSecurity: [-22, -40] as [number, number],   // Lower hillside terrace, clear & facing road
  projPeepal: [-40, -28] as [number, number],     // Moved next to nearby ridge windmill (no big tree!)
  projFarmland: [-32, -14] as [number, number],   // 2x enlarged farm painted into ground
  splitHill: [34, -84] as [number, number],       // Huge ~25 m high, ~60 m wide knife-cut hill
  chemLab: [-42, -98] as [number, number],        // Chemical Lab
  radZone: [-25, -104] as [number, number],       // Carved Radiation Pond lake beside lab
  radRadius: 7.5,
} as const;

function smoothstep(e0: number, e1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0 || 1e-6)));
  return t * t * (3 - 2 * t);
}

function pointToSegDist(px: number, pz: number, ax: number, az: number, bx: number, bz: number): number {
  const vx = bx - ax;
  const vz = bz - az;
  const lenSq = vx * vx + vz * vz;
  const t = lenSq > 0 ? Math.max(0, Math.min(1, ((px - ax) * vx + (pz - az) * vz) / lenSq)) : 0;
  return Math.hypot(px - (ax + t * vx), pz - (az + t * vz));
}

function polyDist(px: number, pz: number, pts: [number, number][]): number {
  let best = Infinity;
  for (let i = 0; i < pts.length - 1; i++) {
    best = Math.min(best, pointToSegDist(px, pz, pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1]));
  }
  return best;
}

// Winding kacha mud roads in Greenwoods local coordinates (painted directly into ground texture!)
export const GW_MUD_ROADS: [number, number][][] = [
  // Main entrance road -> winds right up Bank Hill (~18 m high) to the flat crown
  [
    [0, 20],
    [0, 8],
    [4, -8],
    [12, -26],
    [14, -44],
    [10, -58],
    [-2, -60],
    [-16, -64],
    [-20, -76],
    [-12, -84],
    [-4, -76],
    [-8, -72],
  ],
  // Spur to Radio Station & Outpost at checkpost plaza
  [
    [0, 14],
    [-14, 10],
  ],
  [
    [0, 14],
    [14, 10],
  ],
  // Branch to Farmland & hillside Security Station
  [
    [2, -6],
    [-14, -10],
    [-30, -14],
  ],
  [
    [-16, -64],
    [-29, -56],
  ],
  // Branch to Peepal Tree
  [
    [10, -20],
    [24, -22],
  ],
  // Trail leading cleanly through the 8 m Split Hill passage (x = 34, z ∈ [-112, -56])
  [
    [14, -44],
    [28, -50],
    [34, -58],
    [34, -84],
    [34, -112],
  ],
  // Branch out to Chemical Lab site
  [
    [-20, -76],
    [-32, -88],
    [-38, -100],
  ],
];

// Radiation Pond (small dug lake beside Chemical Lab at (-25, -104), radius ~7.5 m)
export function getGreenwoodsRiverDist(lx: number, lz: number): number {
  return Math.hypot((lx - GW_POS.radZone[0]) * 0.92, (lz - GW_POS.radZone[1]) * 1.05);
}

/** Check if local (lx, lz) is inside the glowing Radiation Pond water */
export function isInGreenwoodsRiver(lx: number, lz: number): boolean {
  return getGreenwoodsRiverDist(lx, lz) <= GW_POS.radRadius - 0.6;
}

/** Check if local (lx, lz) is on the pond bank warning zone */
export function isNearGreenwoodsRiver(lx: number, lz: number): boolean {
  const d = getGreenwoodsRiverDist(lx, lz);
  return d > GW_POS.radRadius - 0.6 && d <= GW_POS.radRadius + 3.2;
}

/** Check if local (lx, lz) is inside the 2x enlarged ploughed farm area */
export function isInsideFarmPlot(lx: number, lz: number): boolean {
  return lx >= -46 && lx <= -18 && lz >= -26 && lz <= -2;
}

export function getGreenwoodsMudRoadDist(lx: number, lz: number): number {
  let d = Infinity;
  for (const r of GW_MUD_ROADS) {
    d = Math.min(d, polyDist(lx, lz, r));
  }
  return d;
}

/** Single authoritative heightmap for Greenwoods hills, valleys, Bank Hill, Split Hill & flattened building pads */
export function getGreenwoodsLocalElevation(lx: number, lz: number): number {
  // Edge mask smoothly blends Greenwoods hills back to world terrain outside compound wall
  const outX = Math.max(0, GW_BOUNDS.minX - lx, lx - GW_BOUNDS.maxX);
  const outZ = Math.max(0, GW_BOUNDS.minZ - lz, lz - GW_BOUNDS.maxZ);
  const edgeMask = 1 - smoothstep(0, 16, Math.hypot(outX, outZ));
  if (edgeMask <= 0) return 0;

  // 1. General dramatic rolling hills & valleys across Greenwoods (5-9m undulating terrain)
  const rolling =
    Math.sin(lx * 0.055 + 0.4) * Math.cos(lz * 0.045 - 0.2) * 3.8 +
    Math.cos(lx * 0.028 - lz * 0.036) * 2.9 +
    Math.sin(lx * 0.11 + lz * 0.095) * 0.65;

  // 2. BANK HILL: ~18 m tall rounded hill with flat crown pad for Greenwood Bank at (-8, -72)
  const dBank = Math.hypot(lx - GW_POS.projBank[0], lz - GW_POS.projBank[1]);
  const bankShape = 1 - smoothstep(10.5, 34.0, dBank); // Flat top radius 10.5 m!
  const bankHill = 18.2 * bankShape;

  // 3. SPLIT HILL: ONE huge rounded hill (~25 m high, ~60 m wide) sliced straight down the middle!
  const sx = lx - GW_POS.splitHill[0];
  const sz = lz - GW_POS.splitHill[1];
  const dSplit = Math.hypot(sx, sz);
  const domeBase = 1 - smoothstep(2.0, 31.0, dSplit);
  // Add subtle natural rocky silhouette roughness
  const ridgeNoise = (Math.sin(sx * 0.21) * Math.cos(sz * 0.17) + Math.sin(sz * 0.31) * 0.5) * 1.1;
  // Knife-cut passage along x = 34: 8 m wide flat walkable floor (|sx| <= 4.0), sheer cliff walls up by |sx| = 6.2!
  const cutMask = smoothstep(3.8, 6.2, Math.abs(sx));
  const splitHill = (25.5 * domeBase + Math.max(0, ridgeNoise) * domeBase) * cutMask;

  // Base elevation combining rolling hills + Bank Hill + Split Hill
  let h = rolling * (1 - smoothstep(8, 22, dSplit) * 0.05) + bankHill;
  // Keep Split Hill passage floor calm & walkable near valley height (0.4 m)
  const inSplitZone = 1 - smoothstep(20, 34, dSplit);
  const splitBase = h * (1 - inSplitZone * (1 - cutMask) * 0.92);
  h = Math.max(splitBase, splitHill + (inSplitZone > 0.2 ? 0.35 * cutMask : 0));

  // Blend in the 18 m Bank Hill flat crown cleanly
  if (dBank < 11.5) {
    const crownBlend = 1 - smoothstep(8.5, 11.5, dBank);
    h = h * (1 - crownBlend) + 18.2 * crownBlend;
  }

  // 4. Flattened building pads (so EVERY building sits 100% level with zero floating!)
  const flattenPad = (px: number, pz: number, rInner: number, rOuter: number, targetY: number) => {
    const d = Math.hypot(lx - px, lz - pz);
    if (d >= rOuter) return;
    const w = 1 - smoothstep(rInner, rOuter, d);
    h = h * (1 - w) + targetY * w;
  };

  // Toll gate & entrance plaza flat at y = 0.0
  flattenPad(0, 20, 7.5, 15.0, 0.0);
  // Radio Station & Outpost pads level near entrance
  flattenPad(GW_POS.radioStation[0], GW_POS.radioStation[1], 5.5, 10.5, 0.4);
  flattenPad(GW_POS.outpost[0], GW_POS.outpost[1], 5.5, 10.5, 0.4);
  // Farmland terrace
  flattenPad(GW_POS.projFarmland[0], GW_POS.projFarmland[1], 9.0, 16.5, 1.2);
  // Chemical Lab pad
  flattenPad(GW_POS.chemLab[0], GW_POS.chemLab[1], 7.0, 13.0, 1.0);
  // Security Station lower hillside pad facing the road (clear unobstructed signboard!)
  flattenPad(GW_POS.projSecurity[0], GW_POS.projSecurity[1], 5.6, 11.0, 4.6);

  // Carve the rounded Radiation Pond hollow (~1.35 m deep) beside Chemical Lab
  const pDist = getGreenwoodsRiverDist(lx, lz);
  if (pDist < GW_POS.radRadius + 2.2) {
    const carve = 1 - smoothstep(GW_POS.radRadius * 0.55, GW_POS.radRadius + 2.2, pDist);
    h = h * (1 - carve * 0.7) - 1.35 * carve;
  }

  return h * edgeMask;
}

export function isLocalInGreenwoods(lx: number, lz: number, margin = 0): boolean {
  return (
    lx >= GW_BOUNDS.minX - margin &&
    lx <= GW_BOUNDS.maxX + margin &&
    lz >= GW_BOUNDS.minZ - margin &&
    lz <= GW_BOUNDS.maxZ + margin
  );
}

export interface WallSegmentSpec {
  id: string;
  ax: number;
  az: number;
  bx: number;
  bz: number;
}

/** Generate short ~4 m slope-following wall segments around the ENTIRE closed loop (single opening: toll gate x∈[-5, +5], z=20) */
export function buildCompoundWallSegments(segLen = 4.0): WallSegmentSpec[] {
  const segs: WallSegmentSpec[] = [];
  let idx = 0;

  const pushSpan = (ax: number, az: number, bx: number, bz: number) => {
    const total = Math.hypot(bx - ax, bz - az);
    const n = Math.max(1, Math.ceil(total / segLen));
    for (let i = 0; i < n; i++) {
      const t0 = i / n;
      const t1 = (i + 1) / n;
      segs.push({
        id: `w-${idx++}`,
        ax: ax + (bx - ax) * t0,
        az: az + (bz - az) * t0,
        bx: ax + (bx - ax) * t1,
        bz: az + (bz - az) * t1,
      });
    }
  };

  // Front wall (z = +20): West wing [-62 .. -5] and East wing [+5 .. +62] — exact join to toll gate!
  pushSpan(GW_BOUNDS.minX, GW_BOUNDS.maxZ, -GATE_HALF_WIDTH, GW_BOUNDS.maxZ);
  pushSpan(GATE_HALF_WIDTH, GW_BOUNDS.maxZ, GW_BOUNDS.maxX, GW_BOUNDS.maxZ);
  // East wall (x = +62): z from +20 to -128
  pushSpan(GW_BOUNDS.maxX, GW_BOUNDS.maxZ, GW_BOUNDS.maxX, GW_BOUNDS.minZ);
  // North back wall (z = -128): x from +62 to -62
  pushSpan(GW_BOUNDS.maxX, GW_BOUNDS.minZ, GW_BOUNDS.minX, GW_BOUNDS.minZ);
  // West wall (x = -62): z from -128 to +20
  pushSpan(GW_BOUNDS.minX, GW_BOUNDS.minZ, GW_BOUNDS.minX, GW_BOUNDS.maxZ);

  return segs;
}

export const GREENWOODS_WALL_SEGMENTS = buildCompoundWallSegments(4.0);
