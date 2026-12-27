import { GW_POS, getGreenwoodsLocalElevation, isInGreenwoodsRiver, isLocalInGreenwoods } from "../world/greenwoods/greenwoodsLayout";

export type RegionId = "basecamp" | "greenwoods" | "burlington" | "quarry";

export const AREA_ENTRANCE_DIST = 45;
export const AREA_CENTER_DIST = 65;

// 120 degrees apart from Base Camp (0, 0):
// Greenwoods: North (0 deg -> dir (0, -1))
// Quarry: South-East (+120 deg -> dir (+sqrt(3)/2, +0.5))
// Burlington: South-West (-120 deg -> dir (-sqrt(3)/2, +0.5))
const SQRT3_2 = Math.sqrt(3) / 2;

export const AREA_DIRS: Record<Exclude<RegionId, "basecamp">, { dx: number; dz: number; yaw: number }> = {
  greenwoods: { dx: 0, dz: -1, yaw: 0 },
  quarry: { dx: SQRT3_2, dz: 0.5, yaw: (-2 * Math.PI) / 3 },
  burlington: { dx: -SQRT3_2, dz: 0.5, yaw: (2 * Math.PI) / 3 },
};

export const AREA_CENTERS: Record<Exclude<RegionId, "basecamp">, [number, number]> = {
  greenwoods: [AREA_DIRS.greenwoods.dx * AREA_CENTER_DIST, AREA_DIRS.greenwoods.dz * AREA_CENTER_DIST],
  quarry: [AREA_DIRS.quarry.dx * AREA_CENTER_DIST, AREA_DIRS.quarry.dz * AREA_CENTER_DIST],
  burlington: [AREA_DIRS.burlington.dx * AREA_CENTER_DIST, AREA_DIRS.burlington.dz * AREA_CENTER_DIST],
};

export const AREA_ENTRANCES: Record<Exclude<RegionId, "basecamp">, [number, number]> = {
  greenwoods: [AREA_DIRS.greenwoods.dx * AREA_ENTRANCE_DIST, AREA_DIRS.greenwoods.dz * AREA_ENTRANCE_DIST],
  quarry: [AREA_DIRS.quarry.dx * AREA_ENTRANCE_DIST, AREA_DIRS.quarry.dz * AREA_ENTRANCE_DIST],
  burlington: [AREA_DIRS.burlington.dx * AREA_ENTRANCE_DIST, AREA_DIRS.burlington.dz * AREA_ENTRANCE_DIST],
};

/**
 * Convert local area coordinates (where -Z is deeper into the area, +Z is back toward Base Camp)
 * into world (x, z) coordinates centered at AREA_CENTERS[area].
 */
export function areaLocalToWorld(area: Exclude<RegionId, "basecamp">, lx: number, lz: number): [number, number] {
  const [cx, cz] = AREA_CENTERS[area];
  const yaw = AREA_DIRS[area].yaw;
  const c = Math.cos(yaw);
  const s = Math.sin(yaw);
  // Three.js Y-rotation by yaw: x' = x*c + z*s, z' = -x*s + z*c
  return [Number((cx + lx * c + lz * s).toFixed(3)), Number((cz - lx * s + lz * c).toFixed(3))];
}

/** Convert world (x, z) to local coordinates inside an area */
export function worldToAreaLocal(area: Exclude<RegionId, "basecamp">, wx: number, wz: number): [number, number] {
  const [cx, cz] = AREA_CENTERS[area];
  const dx = wx - cx;
  const dz = wz - cz;
  const yaw = -AREA_DIRS[area].yaw;
  const c = Math.cos(yaw);
  const s = Math.sin(yaw);
  return [dx * c + dz * s, -dx * s + dz * c];
}

// Radiation Zone beside Chemical Laboratory in expanded Greenwoods (no project inside!)
export const RADIATION_ZONE = {
  center: areaLocalToWorld("greenwoods", GW_POS.radZone[0], GW_POS.radZone[1]),
  radius: GW_POS.radRadius,
};

export function isInRadiationZone(x: number, z: number): boolean {
  // Damage applies ONLY when standing inside the flowing radioactive river water!
  const [lx, lz] = worldToAreaLocal("greenwoods", x, z);
  return isInGreenwoodsRiver(lx, lz);
}

export function isInsideGreenwoods(wx: number, wz: number, margin = 0): boolean {
  const [lx, lz] = worldToAreaLocal("greenwoods", wx, wz);
  return isLocalInGreenwoods(lx, lz, margin);
}

function pointToSegmentDist(px: number, pz: number, ax: number, az: number, bx: number, bz: number): number {
  const vx = bx - ax;
  const vz = bz - az;
  const wx = px - ax;
  const wz = pz - az;
  const lenSq = vx * vx + vz * vz;
  const t = lenSq > 0 ? Math.max(0, Math.min(1, (wx * vx + wz * vz) / lenSq)) : 0;
  return Math.hypot(px - (ax + t * vx), pz - (az + t * vz));
}

export function getRoadDistance(x: number, z: number): number {
  const dGw = pointToSegmentDist(x, z, 0, 0, AREA_ENTRANCES.greenwoods[0], AREA_ENTRANCES.greenwoods[1]);
  const dQ = pointToSegmentDist(x, z, 0, 0, AREA_ENTRANCES.quarry[0], AREA_ENTRANCES.quarry[1]);
  const dB = pointToSegmentDist(x, z, 0, 0, AREA_ENTRANCES.burlington[0], AREA_ENTRANCES.burlington[1]);
  return Math.min(dGw, dQ, dB);
}

// Expanded Burlington futuristic city bounds (local coordinates relative to AREA_CENTERS.burlington).
// Entrance gate stays at local (0, +20) => EXACTLY 45m from Base Camp (0, 0).
export const BURLINGTON_BOUNDS = {
  minX: -52,
  maxX: 52,
  minZ: -88,
  maxZ: 20,
} as const;

export function isInsideBurlington(wx: number, wz: number, margin = 0): boolean {
  const [lx, lz] = worldToAreaLocal("burlington", wx, wz);
  return (
    lx >= BURLINGTON_BOUNDS.minX - margin &&
    lx <= BURLINGTON_BOUNDS.maxX + margin &&
    lz >= BURLINGTON_BOUNDS.minZ - margin &&
    lz <= BURLINGTON_BOUNDS.maxZ + margin
  );
}

export function getTerrainHeight(x: number, z: number): number {
  const distCamp = Math.hypot(x, z);
  const campFlat = Math.max(0, 1 - Math.max(0, distCamp - 17) / 8);

  const gwDist = Math.hypot(x - AREA_CENTERS.greenwoods[0], z - AREA_CENTERS.greenwoods[1]);
  const gwFlat = Math.max(0, 1 - Math.max(0, gwDist - 21) / 8);

  const qDist = Math.hypot(x - AREA_CENTERS.quarry[0], z - AREA_CENTERS.quarry[1]);
  const qFlat = Math.max(0, 1 - Math.max(0, qDist - 36) / 10);

  // Smoothly flatten expanded Burlington city footprint
  const [blx, blz] = worldToAreaLocal("burlington", x, z);
  const bOutX = Math.max(0, BURLINGTON_BOUNDS.minX - blx, blx - BURLINGTON_BOUNDS.maxX);
  const bOutZ = Math.max(0, BURLINGTON_BOUNDS.minZ - blz, blz - BURLINGTON_BOUNDS.maxZ);
  const bEdgeDist = Math.hypot(bOutX, bOutZ);
  const bFlat = Math.max(0, 1 - bEdgeDist / 12);

  const roadDist = getRoadDistance(x, z);
  const roadFlat = Math.max(0, 1 - Math.max(0, roadDist - 3.6) / 5.0);

  // Subtle natural terrain undulations outside paved plazas & roads
  const hillNoise =
    Math.sin(x * 0.045) * Math.cos(z * 0.04) * 2.2 +
    Math.sin(x * 0.11 + z * 0.08) * 0.65 +
    Math.cos(x * 0.022 - z * 0.026) * 1.4;

  // Perimeter rim gentle rise outside 205m
  const rim = Math.max(0, (distCamp - 205) * 0.18);

  const flatFactor = Math.max(campFlat, gwFlat * 0.35, qFlat, bFlat, roadFlat);
  const microBump = Math.sin(x * 0.25) * Math.cos(z * 0.25) * 0.08 * (1 - Math.max(roadFlat, bFlat));

  // Smooth real hills & valleys in expanded Greenwoods
  const [gwlx, gwlz] = worldToAreaLocal("greenwoods", x, z);
  const gwHills = getGreenwoodsLocalElevation(gwlx, gwlz);

  return Number((hillNoise * (1 - flatFactor * 0.96) + gwHills + rim + microBump).toFixed(3));
}

export function detectRegion(x: number, z: number): RegionId {
  if (isInsideGreenwoods(x, z, 4)) return "greenwoods";
  if (Math.hypot(x - AREA_CENTERS.quarry[0], z - AREA_CENTERS.quarry[1]) <= 38) return "quarry";
  if (isInsideBurlington(x, z, 4)) return "burlington";
  return "basecamp";
}

export const REGION_META: Record<RegionId, { name: string; subtitle: string }> = {
  basecamp: { name: "Base Camp", subtitle: "Home Yard" },
  greenwoods: { name: "Greenwoods", subtitle: "Projects" },
  quarry: { name: "Quarry", subtitle: "Skills & Experience" },
  burlington: { name: "Burlington", subtitle: "Futuristic City" },
};

export interface FastTravelPoint {
  id: string;
  label: string;
  region: RegionId;
  position: [number, number, number];
  yaw: number;
}

export const FAST_TRAVEL_POINTS: FastTravelPoint[] = [
  { id: "ft-basecamp", label: "Base Camp", region: "basecamp", position: [0, 1.2, 8], yaw: 0 },
  {
    id: "ft-greenwoods",
    label: "Greenwoods",
    region: "greenwoods",
    position: [AREA_ENTRANCES.greenwoods[0], 1.2, AREA_ENTRANCES.greenwoods[1] + 2],
    yaw: AREA_DIRS.greenwoods.yaw,
  },
  {
    id: "ft-quarry",
    label: "Quarry",
    region: "quarry",
    position: [AREA_ENTRANCES.quarry[0] - AREA_DIRS.quarry.dx * 2, 1.2, AREA_ENTRANCES.quarry[1] - AREA_DIRS.quarry.dz * 2],
    yaw: AREA_DIRS.quarry.yaw,
  },
  {
    id: "ft-burlington",
    label: "Burlington",
    region: "burlington",
    position: [AREA_ENTRANCES.burlington[0] - AREA_DIRS.burlington.dx * 2, 1.2, AREA_ENTRANCES.burlington[1] - AREA_DIRS.burlington.dz * 2],
    yaw: AREA_DIRS.burlington.yaw,
  },
];

export interface WorldInteractableDef {
  id: string;
  label: string;
  region: RegionId;
  position: [number, number, number];
  kind:
    | "about"
    | "resume"
    | "project"
    | "skill-cluster"
    | "experience"
    | "school"
    | "supermarket-shelf"
    | "billboard"
    | "postoffice";
  refId?: string;
}

const gwPos = (lx: number, lz: number): [number, number, number] => {
  const [wx, wz] = areaLocalToWorld("greenwoods", lx, lz);
  return [wx, 0, wz];
};
const qPos = (lx: number, lz: number): [number, number, number] => {
  const [wx, wz] = areaLocalToWorld("quarry", lx, lz);
  return [wx, 0, wz];
};
const bPos = (lx: number, lz: number): [number, number, number] => {
  const [wx, wz] = areaLocalToWorld("burlington", lx, lz);
  return [wx, 0, wz];
};

export const INTERACTABLES: WorldInteractableDef[] = [
  // Base Camp
  { id: "int-about", label: "About Pavan", region: "basecamp", position: [-7.5, 0, -3.5], kind: "about" },
  { id: "int-resume", label: "Resume", region: "basecamp", position: [7.5, 0, -3.5], kind: "resume" },

  // Greenwoods (5 Projects — each right in front of its signboard, clear and reachable from road!)
  { id: "int-proj-ledger", label: "01 Distributed Ledger ABM", region: "greenwoods", position: gwPos(GW_POS.projLedger[0] + 4.0, GW_POS.projLedger[1]), kind: "project", refId: "ledger-abm" },
  { id: "int-proj-selectshans", label: "02 SelectShans - RDT", region: "greenwoods", position: gwPos(GW_POS.projSecurity[0] + 6.5, GW_POS.projSecurity[1] + 2.0), kind: "project", refId: "selectshans" },
  { id: "int-proj-khata", label: "03 My Khata - Greenwood Bank", region: "greenwoods", position: gwPos(GW_POS.projBank[0], GW_POS.projBank[1] + 7.2), kind: "project", refId: "my-khata" },
  { id: "int-proj-lexitree", label: "04 LexiTree - AVL Word Counter", region: "greenwoods", position: gwPos(GW_POS.projPeepal[0] + 3.8, GW_POS.projPeepal[1] + 2.8), kind: "project", refId: "lexitree" },
  { id: "int-proj-rythu", label: "05 Rythu Mitra", region: "greenwoods", position: gwPos(GW_POS.projFarmland[0] + 13.5, GW_POS.projFarmland[1] + 5.5), kind: "project", refId: "rythu-mitra" },

  // Quarry (enlarged yard ~62x56m, 5 distinct buildings renamed to ore names)
  { id: "int-skill-languages", label: "Cobalt", region: "quarry", position: qPos(-19.0, 7.0), kind: "skill-cluster", refId: "languages" },
  { id: "int-skill-frameworks", label: "Copper", region: "quarry", position: qPos(-18.5, -10.0), kind: "skill-cluster", refId: "frameworks" },
  { id: "int-skill-devops", label: "Uranium", region: "quarry", position: qPos(18.5, -10.0), kind: "skill-cluster", refId: "devops" },
  { id: "int-skill-core", label: "Iron", region: "quarry", position: qPos(19.0, 7.0), kind: "skill-cluster", refId: "core" },
  { id: "int-exp-office", label: "Plutonium", region: "quarry", position: qPos(-11.5, 14.8), kind: "experience", refId: "all" },

  // Burlington (Expanded futuristic city)
  { id: "int-school", label: "Burlington School", region: "burlington", position: bPos(-18, -6), kind: "school" },
  { id: "int-supermarket", label: "Burlington Supermarket", region: "burlington", position: bPos(18, -32), kind: "supermarket-shelf" },
  { id: "int-billboards", label: "Bus Stop", region: "burlington", position: bPos(-7.5, 11.5), kind: "billboard" },
  { id: "int-postoffice", label: "Burlington Post Office", region: "burlington", position: bPos(-18, -32), kind: "postoffice" },
];
