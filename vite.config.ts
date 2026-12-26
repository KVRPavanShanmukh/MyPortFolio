import { resolve } from "node:path";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  base: "./",
  plugins: [react()],
  build: {
    target: "es2022",
    chunkSizeWarningLimit: 3200,
    rollupOptions: {
      input: {
        main: resolve(__dirname, "index.html"),
        world: resolve(__dirname, "world.html"),
      },
      output: {
        manualChunks(id) {
          if (
            id.includes("node_modules/react/") ||
            id.includes("node_modules/react-dom/") ||
            id.includes("node_modules/scheduler/") ||
            id.includes("node_modules/zustand/")
          ) {
            return "react-vendor";
          }
          if (id.includes("node_modules/@dimforge/rapier3d")) {
            return "rapier-wasm";
          }
        },
      },
    },
  },
});
