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

// Radiation Zone corner in Greenwoods (local (-14, -13) -> world (-14, -78), radius 6m => 12m across)
export const RADIATION_ZONE = {
  center: areaLocalToWorld("greenwoods", -14, -13),
  radius: 6.0,
};

export function isInRadiationZone(x: number, z: number): boolean {
  return Math.hypot(x - RADIATION_ZONE.center[0], z - RADIATION_ZONE.center[1]) <= RADIATION_ZONE.radius;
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

export function getTerrainHeight(x: number, z: number): number {
  const distCamp = Math.hypot(x, z);
  const campFlat = Math.max(0, 1 - Math.max(0, distCamp - 17) / 8);

  const gwDist = Math.hypot(x - AREA_CENTERS.greenwoods[0], z - AREA_CENTERS.greenwoods[1]);
  const gwFlat = Math.max(0, 1 - Math.max(0, gwDist - 21) / 8);

  const qDist = Math.hypot(x - AREA_CENTERS.quarry[0], z - AREA_CENTERS.quarry[1]);
  const qFlat = Math.max(0, 1 - Math.max(0, qDist - 21) / 8);

  const bDist = Math.hypot(x - AREA_CENTERS.burlington[0], z - AREA_CENTERS.burlington[1]);
  const bFlat = Math.max(0, 1 - Math.max(0, bDist - 21) / 8);

  const roadDist = getRoadDistance(x, z);
  const roadFlat = Math.max(0, 1 - Math.max(0, roadDist - 3.6) / 5.0);

  // Subtle natural terrain undulations outside paved plazas & roads
  const hillNoise =
    Math.sin(x * 0.045) * Math.cos(z * 0.04) * 2.2 +
    Math.sin(x * 0.11 + z * 0.08) * 0.65 +
    Math.cos(x * 0.022 - z * 0.026) * 1.4;

  // Perimeter rim gentle rise outside 105m
  const rim = Math.max(0, (distCamp - 102) * 0.25);

  const flatFactor = Math.max(campFlat, gwFlat, qFlat, bFlat, roadFlat);
  const microBump = (Math.sin(x * 0.25) * Math.cos(z * 0.25) * 0.08) * (1 - roadFlat);

  // Radiation corner shallow crater
  const radDist = Math.hypot(x - RADIATION_ZONE.center[0], z - RADIATION_ZONE.center[1]);
  const radDip = radDist < 6.5 ? -Math.min(0.38, (6.5 - radDist) * 0.1) : 0;

  return Number((hillNoise * (1 - flatFactor * 0.96) + rim + microBump + radDip).toFixed(3));
}

export function detectRegion(x: number, z: number): RegionId {
  if (Math.hypot(x - AREA_CENTERS.greenwoods[0], z - AREA_CENTERS.greenwoods[1]) <= 27) return "greenwoods";
  if (Math.hypot(x - AREA_CENTERS.quarry[0], z - AREA_CENTERS.quarry[1]) <= 27) return "quarry";
  if (Math.hypot(x - AREA_CENTERS.burlington[0], z - AREA_CENTERS.burlington[1]) <= 27) return "burlington";
  return "basecamp";
}

export const REGION_META: Record<RegionId, { name: string; subtitle: string }> = {
  basecamp: { name: "Base Camp", subtitle: "Home Yard" },
  greenwoods: { name: "Greenwoods", subtitle: "Projects" },
  quarry: { name: "Quarry", subtitle: "Skills & Experience" },
  burlington: { name: "Burlington", subtitle: "Education, Credentials & Contact" },
};

export interface FastTravelPoint {
  id: string;
  label: string;
  region: RegionId;
  position: [number, number, number];
  yaw: number;
}

export const FAST_TRAVEL_POINTS: FastTravelPoint[] = [
  { id: "ft-basecamp", label: "Base Camp (About & Resume)", region: "basecamp", position: [0, 1.2, 8], yaw: 0 },
  {
    id: "ft-greenwoods",
    label: "Greenwoods Entrance (Projects)",
    region: "greenwoods",
    position: [AREA_ENTRANCES.greenwoods[0], 1.2, AREA_ENTRANCES.greenwoods[1] + 2],
    yaw: AREA_DIRS.greenwoods.yaw,
  },
  {
    id: "ft-quarry",
    label: "Quarry Entrance (Skills & Experience)",
    region: "quarry",
    position: [AREA_ENTRANCES.quarry[0] - AREA_DIRS.quarry.dx * 2, 1.2, AREA_ENTRANCES.quarry[1] - AREA_DIRS.quarry.dz * 2],
    yaw: AREA_DIRS.quarry.yaw,
  },
  {
    id: "ft-burlington",
    label: "Burlington Entrance (Town)",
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
  { id: "int-about", label: "About Pavan (Home Porch)", region: "basecamp", position: [-7.5, 0, -3.5], kind: "about" },
  { id: "int-resume", label: "Resume (PDF)", region: "basecamp", position: [7.5, 0, -3.5], kind: "resume" },

  // Greenwoods (5 Projects inside 40x40m, none in Radiation Zone corner (-14, -13))
  { id: "int-proj-ledger", label: "01 Distributed Ledger ABM", region: "greenwoods", position: gwPos(10, 8), kind: "project", refId: "ledger-abm" },
  { id: "int-proj-selectshans", label: "02 SelectShans - RDT", region: "greenwoods", position: gwPos(11, -9), kind: "project", refId: "selectshans" },
  { id: "int-proj-khata", label: "03 My Khata - Ledger System", region: "greenwoods", position: gwPos(0, -14), kind: "project", refId: "my-khata" },
  { id: "int-proj-lexitree", label: "04 LexiTree - AVL Word Counter", region: "greenwoods", position: gwPos(-11, 2), kind: "project", refId: "lexitree" },
  { id: "int-proj-rythu", label: "05 Rythu Mitra", region: "greenwoods", position: gwPos(-10, 12), kind: "project", refId: "rythu-mitra" },

  // Quarry (4 large skill stations + 2 internship signboards inside 40x40m)
  { id: "int-skill-languages", label: "Cobalt Station — Languages", region: "quarry", position: qPos(-11, 8), kind: "skill-cluster", refId: "languages" },
  { id: "int-skill-frameworks", label: "Azurite Station — Frameworks", region: "quarry", position: qPos(-11, -6), kind: "skill-cluster", refId: "frameworks" },
  { id: "int-skill-devops", label: "Crimson Station — Tools & DevOps", region: "quarry", position: qPos(11, 8), kind: "skill-cluster", refId: "devops" },
  { id: "int-skill-core", label: "Amber Station — Core CS", region: "quarry", position: qPos(11, -6), kind: "skill-cluster", refId: "core" },
  { id: "int-exp-meshasec", label: "MeshaSec Internship", region: "quarry", position: qPos(-4.5, -13), kind: "experience", refId: "meshasec" },
  { id: "int-exp-cisco", label: "Cisco Internship", region: "quarry", position: qPos(4.5, -13), kind: "experience", refId: "cisco" },

  // Burlington (40x40m town: School, Supermarket with certs, Bus shelter/Profiles, Post Office)
  { id: "int-school", label: "Burlington School (Education)", region: "burlington", position: bPos(-11, 4), kind: "school" },
  { id: "int-supermarket", label: "Supermarket (Certifications)", region: "burlington", position: bPos(10, -5), kind: "supermarket-shelf" },
  { id: "int-billboards", label: "Coding Profiles (Bus Shelter)", region: "burlington", position: bPos(-4, 11), kind: "billboard" },
  { id: "int-postoffice", label: "Post Office (Contact)", region: "burlington", position: bPos(-10, -11), kind: "postoffice" },
];
