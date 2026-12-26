import { AREA_CENTERS, INTERACTABLES } from "../data/worldLayout";
import { useGameStore } from "../state/useGameStore";

export function Minimap() {
  const playerPos = useGameStore((s) => s.playerPos);
  const playerYaw = useGameStore((s) => s.playerYaw);
  const openPanel = useGameStore((s) => s.openPanel);

  // Round minimap centered on player (+-80m window)
  const size = 126;
  const half = size / 2;
  const scale = size / 160;

  const toMap = (wx: number, wz: number) => ({
    x: half + (wx - playerPos[0]) * scale,
    y: half + (wz - playerPos[2]) * scale,
  });

  const yawDeg = (-playerYaw * 180) / Math.PI;
  const campPt = toMap(0, 0);
  const gwPt = toMap(AREA_CENTERS.greenwoods[0], AREA_CENTERS.greenwoods[1]);
  const qPt = toMap(AREA_CENTERS.quarry[0], AREA_CENTERS.quarry[1]);
  const bPt = toMap(AREA_CENTERS.burlington[0], AREA_CENTERS.burlington[1]);

  return (
    <button
      type="button"
      className="hud-minimap-btn"
      onClick={() => openPanel({ type: "map" })}
      title="Open World Map"
      aria-label="Open Map"
    >
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <defs>
          <clipPath id="minimapClip">
            <circle cx={half} cy={half} r={half} />
          </clipPath>
        </defs>
        <g clipPath="url(#minimapClip)">
          <rect x={0} y={0} width={size} height={size} fill="#466939" />

          {/* Straight 120-deg paved roads */}
          <line x1={campPt.x} y1={campPt.y} x2={gwPt.x} y2={gwPt.y} stroke="#d6cfc2" strokeWidth={5} />
          <line x1={campPt.x} y1={campPt.y} x2={qPt.x} y2={qPt.y} stroke="#d6cfc2" strokeWidth={5} />
          <line x1={campPt.x} y1={campPt.y} x2={bPt.x} y2={bPt.y} stroke="#d6cfc2" strokeWidth={5} />

          {/* Area zones */}
          <circle cx={campPt.x} cy={campPt.y} r={16 * scale} fill="#b8ab9a" stroke="#fff" strokeWidth={1} />
          <circle cx={gwPt.x} cy={gwPt.y} r={20 * scale} fill="#3f7d3a" opacity={0.85} />
          <circle cx={qPt.x} cy={qPt.y} r={20 * scale} fill="#c87d44" opacity={0.85} />
          <circle cx={bPt.x} cy={bPt.y} r={20 * scale} fill="#5e87a6" opacity={0.85} />

          {/* Interactable dots */}
          {INTERACTABLES.map((item) => {
            const p = toMap(item.position[0], item.position[2]);
            const color =
              item.kind === "project"
                ? "#a3e635"
                : item.kind === "skill-cluster" || item.kind === "experience"
                  ? "#fbbf24"
                  : "#ffffff";
            return <circle key={item.id} cx={p.x} cy={p.y} r={2.8} fill={color} stroke="#0f172a" strokeWidth={0.7} />;
          })}

          {/* Player Arrow */}
          <g transform={`translate(${half}, ${half}) rotate(${yawDeg})`}>
            <polygon points="0,-7 5,5 0,2.5 -5,5" fill="#60a5fa" stroke="#ffffff" strokeWidth={1.2} />
          </g>
        </g>
      </svg>
      <span className="minimap-north">N</span>
    </button>
  );
}
