import { Suspense, lazy } from "react";
import { isWebGLAvailable } from "./utils/webgl";

const WorldExperience = lazy(() => import("./world/WorldExperience"));

export default function App() {
  if (!isWebGLAvailable()) {
    return (
      <div
        style={{
          minHeight: "100vh",
          display: "grid",
          placeItems: "center",
          background: "#f8fafc",
          color: "#0f172a",
          padding: "24px",
          textAlign: "center",
        }}
      >
        <div>
          <h2 style={{ fontFamily: "Outfit, sans-serif", marginBottom: 8 }}>WebGL is required for the 3D World</h2>
          <p style={{ color: "#475569", marginBottom: 18 }}>
            Your browser does not currently support WebGL rendering.
          </p>
          <a
            href="./index.html"
            style={{
              display: "inline-block",
              padding: "12px 24px",
              borderRadius: 999,
              background: "linear-gradient(135deg, #2563eb 0%, #e11d48 100%)",
              color: "#ffffff",
              fontWeight: 700,
              textDecoration: "none",
            }}
          >
            Back to portfolio
          </a>
        </div>
      </div>
    );
  }

  return (
    <Suspense
      fallback={
        <div
          style={{
            minHeight: "100vh",
            display: "grid",
            placeItems: "center",
            background: "#7fa7c7",
            color: "#ffffff",
            fontFamily: "'Plus Jakarta Sans', sans-serif",
            fontWeight: 700,
          }}
        >
          Loading 3D world...
        </div>
      }
    >
      <WorldExperience />
    </Suspense>
  );
}
