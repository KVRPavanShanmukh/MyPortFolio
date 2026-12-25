import { FAST_TRAVEL_POINTS, INTERACTABLES } from "../data/worldLayout";
import { useGameStore } from "../state/useGameStore";

export function Minimap() {
  const playerPos = useGameStore((s) => s.playerPos);
  const playerYaw = useGameStore((s) => s.playerYaw);
  const activeWaypointId = useGameStore((s) => s.activeWaypointId);
  const openPanel = useGameStore((s) => s.openPanel);

  // Local radar window: +-95m around player mapped onto 112x112 px SVG
  const size = 112;
  const half = size / 2;
  const scale = size / 190;

  const toMap = (wx: number, wz: number) => ({
    x: half + (wx - playerPos[0]) * scale,
    y: half + (wz - playerPos[2]) * scale,
  });

  const wp = FAST_TRAVEL_POINTS.find((f) => f.id === activeWaypointId);
  const wpMap = wp ? toMap(wp.position[0], wp.position[2]) : null;
  const yawDeg = (-playerYaw * 180) / Math.PI;

  const campPt = toMap(0, 0);
  const northRoadEnd = toMap(0, -240);
  const westRoadEnd = toMap(-255, 0);
  const eastRoadEnd = toMap(245, 0);

  return (
    <button
      type="button"
      className="hud-minimap-btn"
      onClick={() => openPanel({ type: "map" })}
      title="Open World Map [M]"
      aria-label="Open Full Map"
    >
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <rect x={0} y={0} width={size} height={size} fill="#1f2821" />
        {/* Region subtle ground zones */}
        <circle cx={campPt.x} cy={campPt.y} r={32 * scale} fill="#394032" />
        {/* Connecting Roads */}
        <line x1={campPt.x} y1={campPt.y} x2={northRoadEnd.x} y2={northRoadEnd.y} stroke="#634d39" strokeWidth={5} />
        <line x1={campPt.x} y1={campPt.y} x2={westRoadEnd.x} y2={westRoadEnd.y} stroke="#475569" strokeWidth={5} />
        <line x1={campPt.x} y1={campPt.y} x2={eastRoadEnd.x} y2={eastRoadEnd.y} stroke="#8f542c" strokeWidth={5} />

        {/* Interactables */}
        {INTERACTABLES.map((item) => {
          const p = toMap(item.position[0], item.position[2]);
          if (p.x < 2 || p.x > size - 2 || p.y < 2 || p.y > size - 2) return null;
          const color =
            item.kind === "project"
              ? "#a3e635"
              : item.kind === "skill-cluster"
                ? "#38bdf8"
                : item.kind === "loot"
                  ? "#fbbf24"
                  : "#e2e8f0";
          return <circle key={item.id} cx={p.x} cy={p.y} r={2.6} fill={color} opacity={0.9} />;
        })}

        {/* Active Waypoint */}
        {wpMap && (
          <polygon
            points={`${Math.max(7, Math.min(size - 7, wpMap.x))},${Math.max(7, Math.min(size - 7, wpMap.y)) - 5} ${Math.max(7, Math.min(size - 7, wpMap.x)) + 4},${Math.max(7, Math.min(size - 7, wpMap.y))} ${Math.max(7, Math.min(size - 7, wpMap.x))},${Math.max(7, Math.min(size - 7, wpMap.y)) + 5} ${Math.max(7, Math.min(size - 7, wpMap.x)) - 4},${Math.max(7, Math.min(size - 7, wpMap.y))}`}
            fill="#facc15"
            stroke="#000"
            strokeWidth={0.8}
          />
        )}

        {/* Player Arrow */}
        <g transform={`translate(${half}, ${half}) rotate(${yawDeg})`}>
          <polygon points="0,-6 4.5,5 0,2.5 -4.5,5" fill="#ef4444" stroke="#ffffff" strokeWidth={1} />
        </g>
      </svg>
      <span className="minimap-north">N</span>
      <span className="minimap-hint">[M]</span>
    </button>
  );
}
