import { Suspense, lazy } from "react";
import { useGameStore } from "./state/useGameStore";
import { LandingOverlay } from "./ui/LandingOverlay";
import { QuickView } from "./quickview/QuickView";
import { isWebGLAvailable } from "./utils/webgl";

const WorldExperience = lazy(() => import("./world/WorldExperience"));

export default function App() {
  const screen = useGameStore((s) => s.screen);
  const enterQuickView = useGameStore((s) => s.enterQuickView);

  if (screen === "quickview") {
    return <QuickView />;
  }

  if (screen === "world") {
    if (!isWebGLAvailable()) {
      return <QuickView />;
    }
    return (
      <Suspense
        fallback={
          <div
            style={{
              minHeight: "100vh",
              display: "grid",
              placeItems: "center",
              background: "#0b1016",
              color: "#e2e8f0",
              padding: "24px",
              textAlign: "center",
            }}
          >
            <div>
              <h2 style={{ fontFamily: "Outfit, sans-serif", marginBottom: 8 }}>Initializing 3D Survival World...</h2>
              <p style={{ color: "#94a3b8", marginBottom: 16 }}>Loading physics, terrain, and HUD modules.</p>
              <button
                type="button"
                onClick={enterQuickView}
                style={{
                  padding: "10px 18px",
                  borderRadius: 10,
                  border: "1px solid #475569",
                  background: "#1e293b",
                  color: "#f8fafc",
                  cursor: "pointer",
                  fontWeight: 700,
                }}
              >
                Switch to Quick View (2D)
              </button>
            </div>
          </div>
        }
      >
        <WorldExperience />
      </Suspense>
    );
  }

  return <LandingOverlay />;
}
