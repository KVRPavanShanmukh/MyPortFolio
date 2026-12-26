export type RegionId = "basecamp" | "greenwoods" | "radiation" | "burlington" | "quarry";

export type OutfitId = "scavenger" | "scale" | "scrap" | "raider";

export interface FastTravelPoint {
  id: string;
  label: string;
  region: RegionId;
  position: [number, number, number];
  yaw: number;
  category: "hub" | "project" | "skills" | "experience" | "education" | "credentials" | "contact";
}

export interface WorldInteractableDef {
  id: string;
  label: string;
  hint: string;
  region: RegionId;
  position: [number, number, number];
  kind:
    | "npc"
    | "resume"
    | "wardrobe"
    | "stash"
    | "project"
    | "loot"
    | "skill-cluster"
    | "minecart"
    | "school"
    | "supermarket-shelf"
    | "billboard"
    | "postoffice";
  refId?: string;
}

export function getTrailCenterX(z: number): number {
  return -1.2 + Math.sin(z * 0.085) * 3.6 + Math.cos(z * 0.035) * 1.1;
}

export function getTerrainHeight(x: number, z: number): number {
  // Flat central Base Camp around (0, 0) radius 36m
  const distCamp = Math.hypot(x, z);
  const campFlat = Math.max(0, 1 - Math.max(0, distCamp - 28) / 22);

  // Corridor flattening along West (z=0) & East (z=0) roads
  const eastRoadMask = x > 18 && x < 245 ? Math.max(0, 1 - Math.abs(z) / 14) : 0;
  const westRoadMask = x < -18 && x > -255 ? Math.max(0, 1 - Math.abs(z) / 16) : 0;

  // Natural rolling hills outside roads
  const hillNoise =
    Math.sin(x * 0.032) * Math.cos(z * 0.028) * 2.2 +
    Math.sin(x * 0.08 + z * 0.05) * 0.75 +
    Math.cos(x * 0.015 - z * 0.02) * 1.4;

  // Greenwoods (North, z < -65): sculpted sunken 3m dirt trail, wheel ruts, left stream flat, right mossy cliff, radio pad
  let greenwoodBias = 0;
  let greenwoodMask = 0;
  if (z < -65) {
    greenwoodMask = Math.min(1, (-z - 65) / 30);
    const trailX = getTrailCenterX(z);
    const dxTrail = x - trailX;
    const absDx = Math.abs(dxTrail);

    // Sunken ~3.2m trail + dual wheel ruts + slightly raised shoulders
    const inTrail = Math.max(0, 1 - absDx / 2.2);
    const rutLeft = Math.exp(-Math.pow((dxTrail + 0.72) / 0.28, 2));
    const rutRight = Math.exp(-Math.pow((dxTrail - 0.72) / 0.28, 2));
    const shoulder = Math.exp(-Math.pow((absDx - 2.35) / 0.9, 2)) * 0.24;
    const trailOffset = -inTrail * 0.28 - (rutLeft + rutRight) * 0.075 + shoulder;

    // Right-side rising rocky cliff wall along the trail (greenwoods-1)
    const rightCliff =
      dxTrail > 4.2 && z > -220 && z < -90
        ? Math.min(9.5, Math.pow(dxTrail - 4.2, 1.18) * 0.45 + Math.sin(z * 0.17) * 0.45)
        : 0;

    // Left-side wet rocky flat and shallow stream depression
    const streamX = -15.5 + Math.sin(z * 0.065) * 2.4;
    const distStream = Math.abs(x - streamX);
    const streamDip = z > -215 && z < -98 ? -Math.max(0, 1 - distStream / 5.8) * 1.15 : 0;

    // Gentle north rise + distant mountain backdrop far north
    const northSlope = Math.min(1.5, (-z - 65) / 70);
    const farPeak = z < -280 ? Math.max(0, 32 - Math.hypot(x + 25, z + 335) * 0.55) : 0;
    const radBasin = z < -215 && x > -58 && x < 38 ? -1.8 * Math.min(1, (-z - 215) / 25) : 0;

    greenwoodBias = northSlope + trailOffset + rightCliff + streamDip + farPeak + radBasin;
  }

  // Burlington (West, x < -85): mostly level town plateau
  const burlingtonMask = x < -105 ? Math.min(1, (-x - 105) / 35) : 0;

  // Quarry (East, x > 85): stepped ochre terraces rising up then dropping into flooded pit around (225, 22)
  let quarryBias = 0;
  if (x > 85) {
    const qRise = Math.min(1, (x - 85) / 55) * 2.8;
    const pitDist = Math.hypot(x - 226, z - 20);
    const pitDip = pitDist < 34 ? -Math.min(7.5, (34 - pitDist) * 0.35) : 0;
    const ridgeWall = z < -32 && x > 140 ? Math.min(9.0, (-z - 32) * 0.36) : 0;
    quarryBias = qRise + pitDip + ridgeWall;
  }

  const flatFactor = Math.max(campFlat, eastRoadMask * 0.72, westRoadMask * 0.92, burlingtonMask * 0.85, greenwoodMask * 0.55);
  let raw = hillNoise * (1 - flatFactor * 0.88) + greenwoodBias + quarryBias;

  // Carve a smooth, gently sloped dirt pad for the Radio Station at (6.5, -142) matching trail height
  const padDist = Math.hypot(x - 6.5, z + 142);
  if (padDist < 11.0) {
    const padBlend = Math.max(0, 1 - Math.max(0, padDist - 5.2) / 5.8);
    const padHeight = 0.92;
    raw = raw * (1 - padBlend) + padHeight * padBlend;
  }

  return Number(raw.toFixed(3));
}

export function detectRegion(x: number, z: number): RegionId {
  if (z <= -215 && x > -95 && x < 95) return "radiation";
  if (z <= -75 && Math.abs(x) < 115) return "greenwoods";
  if (x <= -80 && Math.abs(z) < 115) return "burlington";
  if (x >= 80 && Math.abs(z) < 115) return "quarry";
  return "basecamp";
}

export const REGION_META: Record<
  RegionId,
  { name: string; subtitle: string; defaultOutfit: OutfitId; fogColor: string; skyTint: string }
> = {
  basecamp: {
    name: "Base Camp",
    subtitle: "About & Supply Hub",
    defaultOutfit: "scavenger",
    fogColor: "#b8c7d4",
    skyTint: "#7fa7c7",
  },
  greenwoods: {
    name: "Greenwoods",
    subtitle: "Projects Trail",
    defaultOutfit: "scavenger",
    fogColor: "#9fb5c7",
    skyTint: "#76a4cc",
  },
  radiation: {
    name: "Radiation Zone",
    subtitle: "Greenwoods North Basin",
    defaultOutfit: "scavenger",
    fogColor: "#142636",
    skyTint: "#0b1624",
  },
  burlington: {
    name: "Burlington",
    subtitle: "Education, Credentials & Contact",
    defaultOutfit: "scrap",
    fogColor: "#c5d6e6",
    skyTint: "#5ea3db",
  },
  quarry: {
    name: "Quarry",
    subtitle: "Skills & Experience",
    defaultOutfit: "raider",
    fogColor: "#d6ba96",
    skyTint: "#7db2dc",
  },
};

export const OUTFIT_META: Record<
  OutfitId,
  { name: string; regionHint: string; primaryHex: string; accentHex: string; description: string }
> = {
  scavenger: {
    name: "Scavenger",
    regionHint: "Greenwoods",
    primaryHex: "#262b30",
    accentHex: "#7c4a2d",
    description: "Dark weathered jacket, utility trousers, combat boots, and strapped brown leather backpack.",
  },
  scale: {
    name: "Scale Armour",
    regionHint: "Burlington Supermarket",
    primaryHex: "#4b4f4a",
    accentHex: "#9aa08f",
    description: "Layered riveted scale plates, spiked pauldrons, crested hood, and leather pouch.",
  },
  scrap: {
    name: "Scrap Plate",
    regionHint: "Burlington Streets",
    primaryHex: "#5f5b57",
    accentHex: "#8d492d",
    description: "Riveted salvage chest armour, rust-brown scrap helmet, and heavy field pack.",
  },
  raider: {
    name: "Quarry Raider",
    regionHint: "Quarry",
    primaryHex: "#7c3726",
    accentHex: "#e5e7eb",
    description: "Red-brown strapped vest, white right shoulder plate, ribbed black sleeves, blue hip wrap, brown cap.",
  },
};

export const FAST_TRAVEL_POINTS: FastTravelPoint[] = [
  { id: "ft-basecamp", label: "Base Camp (About & CV)", region: "basecamp", position: [0, 2, 10], yaw: 0, category: "hub" },
  { id: "ft-greenwoods", label: "Greenwoods Trailhead", region: "greenwoods", position: [-2.0, 2.5, -118], yaw: 0.06, category: "project" },
  { id: "ft-ledger", label: "01 Distributed Ledger Radio Station", region: "greenwoods", position: [-6.6, 2.5, -125.0], yaw: -0.68, category: "project" },
  { id: "ft-radzone", label: "02 SelectShans (Radiation Zone)", region: "radiation", position: [-6, 1.5, -228], yaw: 0.4, category: "project" },
  { id: "ft-khata", label: "03 My Khata Trader Stall", region: "greenwoods", position: [20, 3, -124], yaw: -0.4, category: "project" },
  { id: "ft-lexitree", label: "04 LexiTree Grove", region: "greenwoods", position: [-20, 3, -184], yaw: 0.5, category: "project" },
  { id: "ft-rythu", label: "05 Rythu Mitra Farm", region: "greenwoods", position: [-24, 3, -128], yaw: 0.6, category: "project" },
  { id: "ft-burlington", label: "Burlington Main Street", region: "burlington", position: [-140, 2.5, 0], yaw: Math.PI / 2, category: "credentials" },
  { id: "ft-school", label: "Burlington School (Education)", region: "burlington", position: [-176, 2.5, -14], yaw: 0, category: "education" },
  { id: "ft-supermarket", label: "Supermarket (Certifications)", region: "burlington", position: [-205, 2.5, 16], yaw: Math.PI, category: "credentials" },
  { id: "ft-postoffice", label: "Post Office (Contact Form)", region: "burlington", position: [-238, 2.5, -12], yaw: 0.2, category: "contact" },
  { id: "ft-quarry", label: "Quarry Ridge & Skill Ores", region: "quarry", position: [148, 3.5, 0], yaw: -Math.PI / 2, category: "skills" },
  { id: "ft-minecart", label: "Quarry Mine-Cart (Experience)", region: "quarry", position: [188, 3.5, 26], yaw: -0.6, category: "experience" },
];

export const INTERACTABLES: WorldInteractableDef[] = [
  // Base Camp
  { id: "int-npc-guide", label: "Talk to Quartermaster (About Pavan)", hint: "Read bio, CGPA 9.51 & main quest", region: "basecamp", position: [-4, 0, -5], kind: "npc" },
  { id: "int-resume-crate", label: "Supply Crate (Download Resume PDF)", hint: "Inspect & download resume.pdf", region: "basecamp", position: [5.5, 0, -4.5], kind: "resume" },
  { id: "int-wardrobe", label: "Field Wardrobe (Change Outfit)", hint: "Switch 4 outfits or toggle auto-equip", region: "basecamp", position: [8.5, 0, 3], kind: "wardrobe" },
  { id: "int-stash", label: "Stash Chest (Quest & Lore Log)", hint: "Review discovered facts & rewards", region: "basecamp", position: [-7.5, 0, 4], kind: "stash" },

  // Greenwoods (Projects)
  { id: "int-loot-mound", label: "Field Cache Mound", hint: "Scavenge starter supplies & lore", region: "greenwoods", position: [-5.5, 0, -142], kind: "loot", refId: "lore-gw-1" },
  { id: "int-proj-ledger", label: "01 Distributed Ledger Radio Station", hint: "Inspect Project 01 (Agent-Based Modelling)", region: "greenwoods", position: [4.2, 0, -141.5], kind: "project", refId: "ledger-abm" },
  { id: "int-proj-selectshans", label: "02 SelectShans Container Bunker", hint: "Inspect Project 02 + Ransomware Demo", region: "radiation", position: [-14, 0, -240], kind: "project", refId: "selectshans" },
  { id: "int-proj-khata", label: "03 My Khata Trader Stall", hint: "Inspect Project 03 + Ledger OTP Demo", region: "greenwoods", position: [25, 0, -126], kind: "project", refId: "my-khata" },
  { id: "int-proj-lexitree", label: "04 LexiTree Giant Tree", hint: "Inspect Project 04 + AVL Tree Demo", region: "greenwoods", position: [-26, 0, -190], kind: "project", refId: "lexitree" },
  { id: "int-proj-rythu", label: "05 Rythu Mitra Windmill Plot", hint: "Inspect Project 05 + EN/TE Voice Demo", region: "greenwoods", position: [-30, 0, -132], kind: "project", refId: "rythu-mitra" },

  // Burlington (Education, Supermarket Certs, Profiles, Post Office)
  { id: "int-school", label: "Burlington School (3 Classrooms)", hint: "Nalanda -> Narayana -> KL University", region: "burlington", position: [-176, 0, -24], kind: "school" },
  { id: "int-supermarket", label: "Supermarket Shelves (Certifications)", hint: "Inspect 5 certs + WBAN Antenna research", region: "burlington", position: [-205, 0, 26], kind: "supermarket-shelf" },
  { id: "int-billboards", label: "Profile Bus Shelters & Billboards", hint: "GitHub, LinkedIn, LeetCode, CodeChef, Codeforces", region: "burlington", position: [-192, 0, -6], kind: "billboard" },
  { id: "int-postoffice", label: "Burlington Post Office (Contact)", hint: "Send message via Web3Forms + Courier Drone", region: "burlington", position: [-238, 0, -20], kind: "postoffice" },

  // Quarry (Skills & Experience)
  { id: "int-skill-languages", label: "Cobalt Ore Cluster — Languages", hint: "Java, Python, JavaScript (ES6+)", region: "quarry", position: [176, 0, -26], kind: "skill-cluster", refId: "languages" },
  { id: "int-skill-frameworks", label: "Azurite Ore Cluster — Frameworks", hint: "React.js, Spring Boot, Node.js", region: "quarry", position: [216, 0, -28], kind: "skill-cluster", refId: "frameworks" },
  { id: "int-skill-devops", label: "Crimson Ore Cluster — Tools & DevOps", hint: "CI/CD, Docker & K8s, MySQL & PostgreSQL", region: "quarry", position: [178, 0, 42], kind: "skill-cluster", refId: "devops" },
  { id: "int-skill-core", label: "Amber Ore Cluster — Core CS", hint: "DSA, Computer Networks, Linux Systems", region: "quarry", position: [238, 0, 38], kind: "skill-cluster", refId: "core" },
  { id: "int-minecart", label: "Quarry Mine-Cart Station (Experience)", hint: "Ride Cisco (2024) -> MeshaSec (2026)", region: "quarry", position: [192, 0, 30], kind: "minecart" },
];

export const LORE_NOTES = [
  {
    id: "lore-camp",
    title: "Quartermaster's Field Note #1",
    region: "basecamp" as RegionId,
    text: "Roads run in three directions from Base Camp: North into Greenwoods (Capstone & Hackathon builds), West to Burlington (Education, Credentials & Post Office), and East up the Quarry pass (Skills & Internships).",
  },
  {
    id: "lore-gw-1",
    title: "Trail Cache — Distributed Systems Log",
    region: "greenwoods" as RegionId,
    text: "Recovered telemetry from the 13-phase distributed ledger simulation: 6 consensus rules tested across adversarial partitions without dedicated cluster hardware.",
  },
  {
    id: "lore-rad",
    title: "Radiation Perimeter Advisory",
    region: "radiation" as RegionId,
    text: "SelectShans pre-encryption monitors run inside the rusted container bunker ahead. Watch the radiation gauge in the basin.",
  },
  {
    id: "lore-burlington",
    title: "Burlington Town Bulletin",
    region: "burlington" as RegionId,
    text: "The Supermarket aisles still hold verified cloud & GitHub credentials. Beware the Hoarder patrolling the terracotta floor in Survival mode.",
  },
  {
    id: "lore-quarry",
    title: "Quarry Foreman Dispatch",
    region: "quarry" as RegionId,
    text: "Four ore veins carry Pavan's technical stack. Take the mine-cart past Station 1 (Cisco 2024) and Station 2 (MeshaSec 2026).",
  },
];
