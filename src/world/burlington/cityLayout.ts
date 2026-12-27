// Single source of truth for Burlington futuristic city layout (local coords relative to AREA_CENTERS.burlington).
// Entrance gate is at local (0, +20) => EXACTLY 45m from Base Camp (0, 0).
// City spans x ∈ [-52, 52] (104m wide), z ∈ [-88, 20] (108m deep).

export const CITY_BOUNDS = {
  minX: -52,
  maxX: 52,
  minZ: -88,
  maxZ: 20,
} as const;

// Street geometry:
// Main Boulevard runs N-S along x = 0 from gate (z = 20) to back avenue (z = -80).
//   Roadway: x ∈ [-5.0, 5.0] (10m wide, 2 lanes)
//   West pavement: x ∈ [-8.2, -5.0] (3.2m wide)
//   East pavement: x ∈ [5.0, 8.2] (3.2m wide)
//
// Cross Avenues (E-W):
//   South Avenue: z ∈ [-22, -14] (road center z = -18, 8m wide)
//     South pavement: z ∈ [-14, -11.5], North pavement: z ∈ [-24.5, -22]
//   North Avenue: z ∈ [-56, -48] (road center z = -52, 8m wide)
//     South pavement: z ∈ [-48, -45.5], North pavement: z ∈ [-58.5, -56]
//   Perimeter Loop Road: West x = -36, East x = +36 (narrow service roads)

export interface TowerSpec {
  id: string;
  name?: string; // Plain text name only (no logos!)
  x: number;
  z: number;
  w: number;
  d: number;
  h: number;
  shape: "box" | "stepped" | "cylinder" | "octagon" | "twin" | "sloped";
  glassColor: string;
  frameColor: string;
  accentColor: string;
  rotationY?: number;
}

// 11 named IT park towers (one each, plain text, Hyderabad IT-park style reflective glass)
export const NAMED_TOWERS: TowerSpec[] = [
  // West side, South block (between gate z=20 and South Ave z=-14)
  { id: "t-google", name: "Google", x: -24, z: 6, w: 12, d: 10, h: 38, shape: "stepped", glassColor: "#2563eb", frameColor: "#cbd5e1", accentColor: "#38bdf8" },
  { id: "t-microsoft", name: "Microsoft", x: -41, z: 4, w: 11, d: 11, h: 34, shape: "twin", glassColor: "#0284c7", frameColor: "#94a3b8", accentColor: "#60a5fa" },

  // East side, South block (between gate z=20 and South Ave z=-14)
  { id: "t-amazon", name: "Amazon", x: 24, z: 6, w: 12, d: 11, h: 40, shape: "sloped", glassColor: "#0f766e", frameColor: "#cbd5e1", accentColor: "#38bdf8" },
  { id: "t-facebook", name: "Facebook", x: 41, z: 4, w: 10, d: 10, h: 32, shape: "cylinder", glassColor: "#1d4ed8", frameColor: "#e2e8f0", accentColor: "#818cf8" },

  // Mid block outer wings (next to Post Office/Supermarket)
  { id: "t-flipkart", name: "Flipkart", x: -41, z: -34, w: 12, d: 11, h: 36, shape: "octagon", glassColor: "#0369a1", frameColor: "#cbd5e1", accentColor: "#38bdf8" },
  { id: "t-deloitte", name: "Deloitte", x: 41, z: -34, w: 12, d: 12, h: 42, shape: "stepped", glassColor: "#1e40af", frameColor: "#94a3b8", accentColor: "#22d3ee" },

  // North Skyline Plaza (behind North Ave z=-56)
  { id: "t-capgemini", name: "Capgemini", x: -40, z: -69, w: 12, d: 12, h: 46, shape: "sloped", glassColor: "#0284c7", frameColor: "#cbd5e1", accentColor: "#38bdf8" },
  { id: "t-tcs", name: "TCS", x: -24, z: -72, w: 13, d: 11, h: 52, shape: "twin", glassColor: "#1e3a8a", frameColor: "#e2e8f0", accentColor: "#60a5fa" },
  { id: "t-infosys", name: "Infosys", x: -8, z: -76, w: 11, d: 11, h: 48, shape: "cylinder", glassColor: "#0e7490", frameColor: "#cbd5e1", accentColor: "#22d3ee" },
  { id: "t-ncr", name: "NCR", x: 24, z: -72, w: 12, d: 12, h: 44, shape: "octagon", glassColor: "#1d4ed8", frameColor: "#94a3b8", accentColor: "#38bdf8" },
  { id: "t-jpmorgan", name: "JP Morgan", x: 40, z: -69, w: 13, d: 12, h: 56, shape: "stepped", glassColor: "#0f172a", frameColor: "#cbd5e1", accentColor: "#38bdf8" },
];

// Additional unnamed background glass towers for a dense Hyderabad IT-park skyline
export const FILLER_TOWERS: { x: number; z: number; w: number; d: number; h: number; glassColor: string }[] = [
  { x: -44, z: -10, w: 7, d: 7, h: 24, glassColor: "#1e3a8a" },
  { x: 44, z: -10, w: 7, d: 7, h: 26, glassColor: "#0f4c81" },
  { x: -44, z: -50, w: 7, d: 6, h: 28, glassColor: "#0c4a6e" },
  { x: 44, z: -50, w: 7, d: 6, h: 30, glassColor: "#1e40af" },
  { x: -32, z: -83, w: 8, d: 6, h: 35, glassColor: "#164e63" },
  { x: 32, z: -83, w: 8, d: 6, h: 39, glassColor: "#1e3a5f" },
  { x: -16, z: -84, w: 7, d: 5, h: 32, glassColor: "#172554" },
  { x: 16, z: -84, w: 7, d: 5, h: 37, glassColor: "#0e7490" },
  { x: 0, z: -85, w: 9, d: 5, h: 30, glassColor: "#1e293b" },
];

// Key landmark placements inside Burlington (local coordinates)
export const CITY_LANDMARKS = {
  // Bus Stop on West pavement near entrance
  busStop: { x: -7.5, z: 11.5 },
  // Benches along the way in on the main boulevard pavements
  benches: [
    { x: -6.8, z: 16.0, ry: Math.PI / 2 },
    { x: 6.8, z: 16.0, ry: -Math.PI / 2 }, // Banging-fist pair sits on this bench!
    { x: 6.8, z: 8.0, ry: -Math.PI / 2 },
    { x: -6.8, z: -2.0, ry: Math.PI / 2 },
    { x: 6.8, z: -2.0, ry: -Math.PI / 2 },
    { x: -6.8, z: -27.5, ry: Math.PI / 2 },
  ],
  // Burlington School (West side south of South Ave)
  school: { x: -18, z: -6 },
  // Burlington Post Office (West side mid block, facing main boulevard)
  postOffice: { x: -18, z: -32 },
  // Burlington Supermarket (East side mid block, facing main boulevard)
  supermarket: { x: 18, z: -32 },
  // Portfolio Tower (Center-North focal landmark overlooking all of Burlington!)
  portfolioTower: { x: 8, z: -67 },
};

// Fewer, carefully spaced trees with random sizes — EVERY tree verified clear of all buildings, roads, and benches!
// Supermarket spans x ∈ [8.8, 27.2], z ∈ [-40.2, -23.8]
// Post Office spans x ∈ [-25.0, -11.0], z ∈ [-38.4, -25.6]
// School + Yard spans x ∈ [-29.0, -8.5], z ∈ [-11.5, +1.5]
// Main Boulevard + pavements spans x ∈ [-8.2, +8.2]
export const CITY_TREES: { x: number; z: number; s: number }[] = [
  // Open south plaza corners (well clear of benches, bus stop & towers)
  { x: -13.8, z: 16.2, s: 1.08 },
  { x: 14.5, z: 16.8, s: 0.92 },
  // Open space between Google/Amazon podiums & cross avenues
  { x: -33.5, z: -3.2, s: 0.85 }, // Well clear of School yard & Google tower
  { x: 29.5, z: -5.8, s: 1.18 }, // Moved clear of Burlington Mall
  // Mid-block open plaza strips (north of Post Office / Supermarket, well clear of North Ave z=-46)
  { x: -17.5, z: -43.2, s: 0.96 },
  { x: 18.2, z: -43.5, s: 1.12 },
  { x: 31.5, z: -42.8, s: 0.82 },
  // Outer campus landscaping between towers
  { x: -33.2, z: -26.5, s: 1.04 },
  { x: 31.8, z: -22.5, s: 0.94 },
  // North skyline plaza
  { x: -14.8, z: -61.8, s: 1.22 },
  { x: 20.5, z: -61.5, s: 0.88 },
];

// Street light positions along Main Boulevard and Cross Avenues
export const STREET_LIGHTS: { x: number; z: number; armDir: number }[] = [
  { x: -5.4, z: 14, armDir: 1 },
  { x: 5.4, z: 14, armDir: -1 },
  { x: -5.4, z: 2, armDir: 1 },
  { x: 5.4, z: 2, armDir: -1 },
  { x: -5.4, z: -9, armDir: 1 },
  { x: 5.4, z: -9, armDir: -1 },
  { x: -5.4, z: -25, armDir: 1 },
  { x: 5.4, z: -25, armDir: -1 },
  { x: -5.4, z: -39, armDir: 1 },
  { x: 5.4, z: -39, armDir: -1 },
  { x: -5.4, z: -60, armDir: 1 },
  { x: 5.4, z: -60, armDir: -1 },
  { x: -22, z: -14.2, armDir: 0 },
  { x: 22, z: -14.2, armDir: 0 },
  { x: -22, z: -48.2, armDir: 0 },
  { x: 22, z: -48.2, armDir: 0 },
];

// Pavement walking paths for NPCs (all strictly inside pavement strips, zero intersections with buildings!)
export const SIDEWALK_PATHS: { waypoints: [number, number][]; closed?: boolean }[] = [
  // West main boulevard pavement (x = -6.6)
  { waypoints: [[-6.5, 17.5], [-6.5, -11.8]], closed: false },
  { waypoints: [[-6.5, -24.5], [-6.5, -45.5]], closed: false },
  { waypoints: [[-6.5, -58.5], [-6.5, -67.5]], closed: false },
  // East main boulevard pavement (x = +6.6)
  { waypoints: [[6.5, 13.0], [6.5, -11.8]], closed: false },
  { waypoints: [[6.5, -24.5], [6.5, -45.5]], closed: false },
  // South Avenue north & south pavements
  { waypoints: [[-28, -12.6], [-6.6, -12.6]], closed: false },
  { waypoints: [[6.6, -12.6], [28, -12.6]], closed: false },
  // North Avenue pavement loop
  { waypoints: [[-30, -46.8], [30, -46.8]], closed: false },
  { waypoints: [[-30, -57.2], [30, -57.2]], closed: false },
];

// Portfolio Tower height constants (shared with PlayerRig & lift)
export const PORTFOLIO_TOWER = {
  floorHeight: 3.1, // Floor 22 deck is at 21 * 3.1 = 65.1m? Let's make lobby tall + compact shaft:
  totalFloors: 22,
  lobbyHeight: 5.5,
  topFloorY: 52.0, // Dramatic high vantage above almost every tower in Burlington!
  shaftCenterLocal: { x: 8, z: -67 },
  liftLocal: { x: 8, z: -67 },
} as const;
