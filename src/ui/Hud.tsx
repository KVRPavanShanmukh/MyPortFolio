import { useRef, useState } from "react";
import { FAST_TRAVEL_POINTS, INTERACTABLES, REGION_META } from "../data/worldLayout";
import { PORTFOLIO } from "../data/portfolio";
import { useGameStore } from "../state/useGameStore";
import { isTouchDevice } from "../utils/webgl";
import { Minimap } from "./Minimap";
import "./hud.css";

export function Hud() {
  const level = useGameStore((s) => s.level);
  const health = useGameStore((s) => s.health);
  const food = useGameStore((s) => s.food);
  const water = useGameStore((s) => s.water);
  const radiation = useGameStore((s) => s.radiation);
  const playMode = useGameStore((s) => s.playMode);
  const currentRegion = useGameStore((s) => s.currentRegion);
  const playerPos = useGameStore((s) => s.playerPos);
  const activeWaypointId = useGameStore((s) => s.activeWaypointId);
  const nearestInteractableId = useGameStore((s) => s.nearestInteractableId);
  const targetedEnemy = useGameStore((s) => s.targetedEnemy);
  const hotbar = useGameStore((s) => s.hotbar);
  const activeHotbar = useGameStore((s) => s.activeHotbar);
  const discoveredProjects = useGameStore((s) => s.discoveredProjects);
  const radioLog = useGameStore((s) => s.radioLog);
  const soundEnabled = useGameStore((s) => s.soundEnabled);

  const openPanel = useGameStore((s) => s.openPanel);
  const toggleSound = useGameStore((s) => s.toggleSound);
  const enterQuickView = useGameStore((s) => s.enterQuickView);
  const setActiveHotbar = useGameStore((s) => s.setActiveHotbar);
  const healFromHotbar = useGameStore((s) => s.healFromHotbar);
  const setTouchMove = useGameStore((s) => s.setTouchMove);
  const triggerTouchAction = useGameStore((s) => s.triggerTouchAction);
  const markProjectDiscovered = useGameStore((s) => s.markProjectDiscovered);
  const markLoreCollected = useGameStore((s) => s.markLoreCollected);
  const pushRadio = useGameStore((s) => s.pushRadio);

  const [radioOpen, setRadioOpen] = useState(true);
  const [touchUi, setTouchUi] = useState(() => isTouchDevice());
  const [joyOffset, setJoyOffset] = useState({ x: 0, y: 0 });
  const joyOrigin = useRef<{ x: number; y: number } | null>(null);

  const regionMeta = REGION_META[currentRegion];
  const nearestItem = INTERACTABLES.find((x) => x.id === nearestInteractableId);
  const activeWp = FAST_TRAVEL_POINTS.find((w) => w.id === activeWaypointId);
  const wpDist = activeWp
    ? Math.round(Math.hypot(activeWp.position[0] - playerPos[0], activeWp.position[2] - playerPos[2]))
    : 0;

  const handleInteractClick = () => {
    if (!nearestItem) return;
    if (nearestItem.kind === "npc" || nearestItem.kind === "resume") openPanel({ type: "about" });
    else if (nearestItem.kind === "wardrobe") openPanel({ type: "wardrobe" });
    else if (nearestItem.kind === "stash") openPanel({ type: "inventory" });
    else if (nearestItem.kind === "project" && nearestItem.refId) {
      markProjectDiscovered(nearestItem.refId);
      openPanel({ type: "project", projectId: nearestItem.refId });
    } else if (nearestItem.kind === "loot" && nearestItem.refId) {
      markLoreCollected(nearestItem.refId);
      pushRadio("Field Log", `Looted ${nearestItem.label} (+20 XP).`);
    } else if (nearestItem.kind === "skill-cluster") openPanel({ type: "skills", clusterId: nearestItem.refId });
    else if (nearestItem.kind === "minecart") openPanel({ type: "experience" });
    else if (nearestItem.kind === "school") openPanel({ type: "education" });
    else if (nearestItem.kind === "supermarket-shelf") openPanel({ type: "credentials" });
    else if (nearestItem.kind === "billboard") openPanel({ type: "profiles" });
    else if (nearestItem.kind === "postoffice") openPanel({ type: "contact" });
  };

  return (
    <div className="hud-root" aria-label="Game Heads-Up Display">
      {/* TOP LEFT: Player Profile, Bars, Quest & Radio Log */}
      <div className="hud-top-left">
        <div className="hud-status-card">
          <div className="hud-player-row">
            <span className="hud-player-name">{PORTFOLIO.shortName}</span>
            <span className="hud-level">LVL {level}</span>
          </div>
          <div className="hud-bars">
            <div className="hud-bar">
              <span className="hud-bar-num">{Math.round(health)}</span>
              <div className="hud-bar-track">
                <div className="hud-bar-fill hp" style={{ width: `${health}%` }} />
              </div>
            </div>
            <div className="hud-bar">
              <span className="hud-bar-num">{Math.round(food)}</span>
              <div className="hud-bar-track">
                <div className="hud-bar-fill food" style={{ width: `${food}%` }} />
              </div>
            </div>
            <div className="hud-bar">
              <span className="hud-bar-num">{Math.round(water)}</span>
              <div className="hud-bar-track">
                <div className="hud-bar-fill water" style={{ width: `${water}%` }} />
              </div>
            </div>
            {radiation > 1 && (
              <div className="hud-bar">
                <span className="hud-bar-num">☢{Math.round(radiation)}</span>
                <div className="hud-bar-track">
                  <div className="hud-bar-fill rad" style={{ width: `${radiation}%` }} />
                </div>
              </div>
            )}
          </div>
          <div className="hud-quest-line">
            <span>
              {regionMeta.name} ({playMode === "explorer" ? "Explorer" : "Survival"}) • Projects{" "}
              {discoveredProjects.length}/5
            </span>
          </div>
        </div>

        <div className="hud-radio-wrap">
          <div className="hud-radio-tabs">
            <button type="button" className={radioOpen ? "active" : ""} onClick={() => setRadioOpen(!radioOpen)}>
              RADIO LOG
            </button>
            <button type="button" onClick={() => openPanel({ type: "about" })}>
              ABOUT
            </button>
            <button type="button" onClick={enterQuickView}>
              2D VIEW
            </button>
          </div>
          {radioOpen && (
            <div className="hud-radio-feed">
              {radioLog.slice(-3).map((msg) => (
                <div key={msg.id} className="hud-radio-msg">
                  <strong>{msg.sender}:</strong> {msg.text}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* TOP CENTER: Radiation Banner / Targeted Enemy */}
      <div className="hud-top-center">
        {currentRegion === "radiation" && (
          <div className="hud-rad-banner" role="alert">
            ☢ RADIATION ZONE ☢
          </div>
        )}
        {targetedEnemy && (
          <div className="hud-enemy-bar">
            <span>{targetedEnemy.name}</span>
            <div className="hud-enemy-track">
              <div
                className="hud-enemy-fill"
                style={{ width: `${Math.max(0, (targetedEnemy.hp / targetedEnemy.maxHp) * 100)}%` }}
              />
            </div>
          </div>
        )}
      </div>

      {/* TOP RIGHT: Minimap, Sound, Map, Menu */}
      <div className="hud-top-right">
        <div className="hud-top-actions">
          <button
            type="button"
            className="hud-circle-btn"
            onClick={toggleSound}
            title={soundEnabled ? "Mute Audio" : "Enable Audio"}
            aria-label="Toggle Sound"
          >
            {soundEnabled ? "🔊" : "🔇"}
          </button>
          <button
            type="button"
            className="hud-circle-btn"
            onClick={() => openPanel({ type: "map" })}
            title="Full Map [M]"
            aria-label="Open Map"
          >
            🗺
          </button>
          <button
            type="button"
            className="hud-circle-btn"
            onClick={() => openPanel({ type: "menu" })}
            title="Menu [Esc]"
            aria-label="Open Menu"
          >
            ☰
          </button>
        </div>
        <Minimap />
      </div>

      {/* RIGHT RAIL: Crafting / Skills, Inventory, Contextual Interact */}
      <div className="hud-right-rail">
        <button
          type="button"
          className="hud-circle-btn"
          onClick={() => openPanel({ type: "skills" })}
          title="Skills & Tech Stack"
          aria-label="Skills"
        >
          🛠
        </button>
        <button
          type="button"
          className="hud-circle-btn"
          onClick={() => openPanel({ type: "inventory" })}
          title="Inventory & Quests [I]"
          aria-label="Inventory"
        >
          🎒
        </button>
        <button
          type="button"
          className="hud-circle-btn"
          onClick={() => setTouchUi((v) => !v)}
          title="Toggle Touch Controls"
          aria-label="Toggle Touch Controls"
        >
          🎮
        </button>
      </div>

      {/* INTERACT PROMPT */}
      {nearestItem && (
        <button type="button" className="hud-interact-pill" onClick={handleInteractClick}>
          <span className="hud-hand-icon" aria-hidden="true">
            ✋
          </span>
          <div>
            <strong>[E] {nearestItem.label}</strong>
            <small>{nearestItem.hint}</small>
          </div>
        </button>
      )}

      {/* BOTTOM LEFT: Desktop hints or Virtual Joystick */}
      <div className="hud-bottom-left">
        {touchUi ? (
          <div
            className="hud-joystick-base"
            onPointerDown={(e) => {
              (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
              const rect = e.currentTarget.getBoundingClientRect();
              joyOrigin.current = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
            }}
            onPointerMove={(e) => {
              if (!joyOrigin.current) return;
              const dx = e.clientX - joyOrigin.current.x;
              const dy = e.clientY - joyOrigin.current.y;
              const maxR = 42;
              const len = Math.hypot(dx, dy);
              const clamped = len > maxR ? maxR / len : 1;
              const nx = (dx * clamped) / maxR;
              const ny = (-dy * clamped) / maxR;
              setJoyOffset({ x: dx * clamped, y: dy * clamped });
              setTouchMove(nx, ny, len > maxR * 0.85);
            }}
            onPointerUp={() => {
              joyOrigin.current = null;
              setJoyOffset({ x: 0, y: 0 });
              setTouchMove(0, 0, false);
            }}
          >
            <div
              className="hud-joystick-knob"
              style={{ transform: `translate(${joyOffset.x}px, ${joyOffset.y}px)` }}
            />
          </div>
        ) : (
          <div className="hud-key-hints">
            <span>
              <b>WASD</b> Move
            </span>
            <span>
              <b>Shift</b> Run
            </span>
            <span>
              <b>Space</b> Jump
            </span>
            <span>
              <b>E</b> Interact
            </span>
            <span>
              <b>M</b> Map
            </span>
            <span>
              <b>I</b> Inventory
            </span>
            <span>
              <b>Drag</b> Orbit
            </span>
          </div>
        )}
      </div>

      {/* BOTTOM CENTER: 6-Slot Hotbar */}
      <div className="hud-hotbar" role="toolbar" aria-label="Hotbar">
        {hotbar.map((slot, idx) => (
          <button
            key={slot.id}
            type="button"
            className={`hud-slot ${activeHotbar === idx ? "active" : ""}`}
            onClick={() => {
              setActiveHotbar(idx);
              healFromHotbar(idx);
            }}
            title={`${slot.name} [${idx + 1}]`}
          >
            <span className="slot-lvl">LVL{slot.level}</span>
            <span className="slot-ico">
              {slot.icon === "club" && "🪵"}
              {slot.icon === "pick" && "⛏"}
              {slot.icon === "scanner" && "📡"}
              {slot.icon === "medkit" && "🩹"}
              {slot.icon === "ration" && "🥫"}
              {slot.icon === "vial" && "🧪"}
            </span>
            <span className="slot-num">{idx + 1}</span>
            {slot.count > 1 && <span className="slot-cnt">x{slot.count}</span>}
          </button>
        ))}
      </div>

      {/* BOTTOM RIGHT: Waypoint distance + Touch Jump/Strike */}
      <div className="hud-bottom-right">
        {activeWp && (
          <button
            type="button"
            className="hud-waypoint-pill"
            onClick={() => openPanel({ type: "map" })}
            title="Active Waypoint — click to change on Map"
          >
            <span className="wp-diamond">◆</span>
            <span>{wpDist}m</span>
          </button>
        )}
        {touchUi && (
          <div className="hud-touch-actions">
            <button
              type="button"
              className="hud-action-circle"
              onPointerDown={() => triggerTouchAction("jump", true)}
              onPointerUp={() => triggerTouchAction("jump", false)}
              aria-label="Jump"
            >
              ⤒
            </button>
            <button
              type="button"
              className="hud-action-circle"
              onPointerDown={() => triggerTouchAction("strike", true)}
              onPointerUp={() => triggerTouchAction("strike", false)}
              aria-label="Strike"
            >
              ✊
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
