import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  base: "./",
  plugins: [react()],
  build: {
    target: "es2022",
    chunkSizeWarningLimit: 3200,
    modulePreload: {
      resolveDependencies(_filename, deps) {
        return deps.filter(
          (dep) => !dep.includes("WorldExperience") && !dep.includes("three-core") && !dep.includes("physics"),
        );
      },
    },
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (
            id.includes("vite/preload-helper") ||
            id.includes("vite/modulepreload-polyfill") ||
            id.includes("node_modules/react/") ||
            id.includes("node_modules/react-dom/") ||
            id.includes("node_modules/scheduler/") ||
            id.includes("node_modules/zustand/") ||
            id.includes("node_modules/use-sync-external-store/")
          ) {
            return "react-vendor";
          }
          if (id.includes("node_modules/@dimforge/rapier3d") || id.includes("node_modules/@react-three/rapier")) {
            return "physics";
          }
          if (id.includes("node_modules/three/") || id.includes("node_modules/@react-three/")) {
            return "three-core";
          }
        },
      },
    },
  },
});
