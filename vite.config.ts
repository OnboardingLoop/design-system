import { defineConfig } from "vite"
import react from "@vitejs/plugin-react"
import tailwindcss from "@tailwindcss/vite"
import { DEV_PORTS } from "./scripts/dev-ports.mjs"
import { fileURLToPath, URL } from "node:url"

// ★ WRITTEN BY THE COPY COMMAND, afresh on every copy. The build config of THIS copy.
// Changes made here are lost with the next copy: describe the change instead of
// sending it as a patch.

// Serves ./styleguide, resolves "@/..." to the repo root (so the components
// import "@/lib/utils" etc.), and runs Tailwind v4.
const BUILD_DATE = new Date().toISOString()

export default defineConfig({
  root: "styleguide",
  plugins: [react(), tailwindcss()],
  define: {
    __BUILD_DATE__: JSON.stringify(BUILD_DATE),
  },
  resolve: {
    alias: {
      "@": fileURLToPath(new URL(".", import.meta.url)),
    },
  },
  // the port comes from .env.local at the root (STYLEGUIDE_PORT=), 5173 without
  // one; strict, so a taken port is an error and never a silent move
  server: { port: DEV_PORTS.styleguide, strictPort: true },
  build: {
    rollupOptions: {
      input: {
        main: fileURLToPath(new URL("./styleguide/index.html", import.meta.url)),
        demo: fileURLToPath(new URL("./styleguide/demo.html", import.meta.url)),
      },
    },
  },
})
