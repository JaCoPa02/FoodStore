import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],

  build: {
    outDir: "dist",
    minify: "esbuild",
    sourcemap: false,
    target: "es2022",

    // Split vendor code from app code so browsers can cache the large,
    // rarely-changing libraries separately from the application bundle.
    rollupOptions: {
      output: {
        manualChunks: (id) => {
          if (id.includes("node_modules")) {
            if (
              id.includes("react") ||
              id.includes("react-dom") ||
              id.includes("scheduler")
            ) {
              return "vendor-react";
            }

            if (
              id.includes("@mui") ||
              id.includes("emotion") ||
              id.includes("clsx")
            ) {
              return "vendor-mui";
            }

            if (
              id.includes("react-router") ||
              id.includes("history")
            ) {
              return "vendor-router";
            }

            if (
              id.includes("lucide-react") ||
              id.includes("stompjs") ||
              id.includes("sockjs-client")
            ) {
              return "vendor-ui";
            }

            return "vendor";
          }

          return undefined;
        },
      },
    },
  },

  server: {
    port: 5173,
    proxy: {
      // Dev-only: route API and WebSocket calls to the Spring Boot backend.
      "/api": {
        target: "http://localhost:8080",
        changeOrigin: true,
      },
      "/ws": {
        target: "http://localhost:8080",
        changeOrigin: true,
        ws: true,
      },
    },
  },
});
