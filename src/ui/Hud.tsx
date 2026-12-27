import { useEffect, useRef, useState } from "react";
import { INTERACTABLES } from "../data/worldLayout";
import { PORTFOLIO } from "../data/portfolio";
import { useGameStore } from "../state/useGameStore";
import { isTouchDevice } from "../utils/webgl";
import { openInteractable } from "../world/PlayerRig";
import { liftCabinState } from "../world/burlington/PortfolioTower";
import { mallState } from "../world/burlington/BurlingtonMall";
import { startAmbientAudio, toggleAmbientMute } from "../utils/ambientAudio";
import { Minimap } from "./Minimap";
import "./hud.css";

export function Hud() {
  const nearestInteractableId = useGameStore((s) => s.nearestInteractableId);
  const pointerLocked = useGameStore((s) => s.pointerLocked);
  const activePanel = useGameStore((s) => s.activePanel);
  const hp = useGameStore((s) => s.hp);
  const ep = useGameStore((s) => s.ep);
  const inhalers = useGameStore((s) => s.inhalers);
  const inhalerCooldown = useGameStore((s) => s.inhalerCooldown);
  const inRadiation = useGameStore((s) => s.inRadiation);
  const fadingOut = useGameStore((s) => s.fadingOut);
  const evacMessage = useGameStore((s) => s.evacMessage);
  const liftRiding = useGameStore((s) => s.liftRiding);
  const liftCurrentFloor = useGameStore((s) => s.liftCurrentFloor);
  const costume = useGameStore((s) => s.costume);
  const setCostume = useGameStore((s) => s.setCostume);

  const openPanel = useGameStore((s) => s.openPanel);
  const useInhaler = useGameStore((s) => s.useInhaler);
  const dismissEvacMessage = useGameStore((s) => s.dismissEvacMessage);
  const setTouchMove = useGameStore((s) => s.setTouchMove);
  const setTouchJump = useGameStore((s) => s.setTouchJump);

  const [isTouch] = useState(() => isTouchDevice());
  const [joyOffset, setJoyOffset] = useState({ x: 0, y: 0 });
  const [nearLift, setNearLift] = useState(false);
  const [nearMall, setNearMall] = useState(false);
  const [muted, setMuted] = useState(false);
  const joyOrigin = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    startAmbientAudio(() => useGameStore.getState().playerPos);
    const id = window.setInterval(() => {
      setNearLift(liftCabinState.nearLift || liftCabinState.active);
      setNearMall(mallState.nearChangingRoom);
    }, 150);
    return () => window.clearInterval(id);
  }, []);

  const nearestItem = INTERACTABLES.find((x) => x.id === nearestInteractableId);
  const canUseInhaler = hp < 100 && inhalers > 0;
  const callLift = (dir: "up" | "down") => {
    const api = (window as unknown as Record<string, { goUp?: () => void; goDown?: () => void }>).__portfolioLift;
    if (dir === "up") api?.goUp?.();
    else api?.goDown?.();
  };

  return (
    <div className="hud-root" aria-label="World HUD">
      {/* Fade-out overlay when HP drops to 0 */}
      {fadingOut && <div className="hud-fade-overlay" />}

      {/* TOP LEFT: Name, Back link, HP, EP, Inhaler & Countdown ONLY (no area label pill!) */}
      <div className="hud-top-left">
        <div className="hud-identity">
          <span className="hud-player-name">{PORTFOLIO.shortName}</span>
          <a href="./index.html" className="hud-back-link">
            Back to portfolio
          </a>
        </div>

        <div className="hud-vitals-card">
          <div className="hud-vital-row">
            <span className="hud-vital-label">HP</span>
            <div className="hud-vital-track">
              <div
                className={`hud-vital-fill hp ${inRadiation ? "draining" : ""}`}
                style={{ width: `${Math.round(hp)}%` }}
              />
            </div>
            <span className="hud-vital-num">{Math.round(hp)}</span>
          </div>
          <div
            style={{
              fontSize: 10.5,
              fontWeight: 700,
              color: costume === "armour" ? "#7dd3fc" : "#fca5a5",
              marginTop: -2,
              marginBottom: 4,
              letterSpacing: 0.2,
            }}
          >
            {costume === "armour"
              ? "Armour: reduces radiation damage"
              : "Employee clothes: no radiation protection"}
          </div>

          <div className="hud-vital-row">
            <span className="hud-vital-label">EP</span>
            <div className="hud-vital-track">
              <div className="hud-vital-fill ep" style={{ width: `${Math.round(ep)}%` }} />
            </div>
            <span className="hud-vital-num">{Math.round(ep)}</span>
          </div>

          <div className="hud-inhaler-row">
            <button
              type="button"
              className="hud-inhaler-btn"
              disabled={!canUseInhaler}
              onClick={useInhaler}
              title={hp >= 100 ? "HP is full" : inhalers <= 0 ? "No inhalers left" : "Use Inhaler (+50 HP) [Q]"}
            >
              <kbd>Q</kbd> Inhaler ({inhalers}/3)
            </button>
            {inhalers < 3 && (
              <span className="hud-inhaler-cd" aria-label="Inhaler refill countdown">
                +1 in {Math.ceil(inhalerCooldown)}s
              </span>
            )}
          </div>
        </div>
      </div>

      {/* TOP CENTER: Radiation Warning / Pointer Lock Hint / Evac Notice */}
      <div className="hud-top-center">
        {inRadiation && (
          <div className="hud-rad-warning" role="alert">
            {costume === "armour"
              ? "RADIATION ZONE (-4 HP/s)"
              : "Wear the radiation suit from Burlington Mall (-20 HP/s)"}
          </div>
        )}
        {!isTouch && !pointerLocked && !activePanel && (
          <div className="hud-lock-hint">Click anywhere to look around • Esc to release</div>
        )}
        {evacMessage && (
          <div className="hud-evac-banner">
            <span>{evacMessage}</span>
            <button type="button" onClick={dismissEvacMessage}>
              OK
            </button>
          </div>
        )}
      </div>

      {/* TOP RIGHT: Mute + Map button + Round Minimap */}
      <div className="hud-top-right">
        <button
          type="button"
          className="hud-map-btn"
          onClick={() => setMuted(toggleAmbientMute())}
          aria-label="Toggle Audio"
          title={muted ? "Unmute ambient audio" : "Mute ambient audio"}
        >
          {muted ? "Muted" : "Audio"}
        </button>
        <button
          type="button"
          className="hud-map-btn"
          onClick={() => openPanel({ type: "map" })}
          aria-label="Open Map"
        >
          Map
        </button>
        <Minimap />
      </div>

      {/* BOTTOM CENTER: Portfolio Tower Lift Controls OR Short View Prompt */}
      {nearLift && !activePanel && (
        <div
          style={{
            position: "absolute",
            bottom: 24,
            left: "50%",
            transform: "translateX(-50%)",
            display: "flex",
            alignItems: "center",
            gap: 10,
            background: "rgba(15, 23, 42, 0.9)",
            color: "#f8fafc",
            padding: "10px 16px",
            borderRadius: 12,
            border: "1px solid rgba(56, 189, 248, 0.45)",
            pointerEvents: "auto",
            zIndex: 20,
            fontSize: 13,
            fontWeight: 600,
          }}
        >
          <kbd>E</kbd>
          <span>Lift — Floor {liftCurrentFloor}</span>
          {liftRiding ? (
            <span style={{ color: "#38bdf8" }}>Moving...</span>
          ) : (
            <>
              <button
                type="button"
                onClick={() => callLift("up")}
                style={{ background: "#0284c7", color: "#fff", border: "none", borderRadius: 8, padding: "6px 12px", fontWeight: 700, cursor: "pointer" }}
              >
                Go up
              </button>
              <button
                type="button"
                onClick={() => callLift("down")}
                style={{ background: "#e11d48", color: "#fff", border: "none", borderRadius: 8, padding: "6px 12px", fontWeight: 700, cursor: "pointer" }}
              >
                Go down
              </button>
            </>
          )}
        </div>
      )}

      {nearMall && !nearLift && !activePanel && (
        <div
          style={{
            position: "absolute",
            bottom: 24,
            left: "50%",
            transform: "translateX(-50%)",
            display: "flex",
            alignItems: "center",
            gap: 10,
            background: "rgba(15, 23, 42, 0.9)",
            color: "#f8fafc",
            padding: "10px 16px",
            borderRadius: 12,
            border: "1px solid rgba(56, 189, 248, 0.45)",
            pointerEvents: "auto",
            zIndex: 20,
            fontSize: 13,
            fontWeight: 600,
          }}
        >
          <span>Changing Room</span>
          <button
            type="button"
            onClick={() => setCostume(costume === "armour" ? "employee" : "armour")}
            style={{ background: "#0284c7", color: "#fff", border: "none", borderRadius: 8, padding: "6px 12px", fontWeight: 700, cursor: "pointer" }}
          >
            {costume === "armour" ? "Wear IT Employee" : "Wear Armour"}
          </button>
        </div>
      )}

      {!nearLift && !nearMall && nearestItem && !activePanel && (
        <button
          type="button"
          className="hud-view-prompt"
          onClick={() => openInteractable(nearestItem)}
        >
          {!isTouch && <kbd>E</kbd>}
          <span>Press E to view {nearestItem.label}</span>
        </button>
      )}

      {/* PHONES: Touch Joystick & Jump */}
      {isTouch && (
        <>
          <div className="hud-bottom-left">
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
                const maxR = 38;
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
              onPointerCancel={() => {
                joyOrigin.current = null;
                setJoyOffset({ x: 0, y: 0 });
                setTouchMove(0, 0, false);
              }}
            >
              <div className="hud-joystick-knob" style={{ transform: `translate(${joyOffset.x}px, ${joyOffset.y}px)` }} />
            </div>
          </div>
          <div className="hud-bottom-right">
            <button
              type="button"
              className="hud-touch-jump"
              onPointerDown={() => setTouchJump(true)}
              onPointerUp={() => setTouchJump(false)}
              onPointerCancel={() => setTouchJump(false)}
            >
              Jump
            </button>
          </div>
        </>
      )}
    </div>
  );
}
