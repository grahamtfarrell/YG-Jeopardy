import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { viteSingleFile } from "vite-plugin-singlefile";

// `npm run build` produces dist/index.html: one self-contained file that opens
// with a double-click (no server, no internet needed).
export default defineConfig({
  base: "./",
  plugins: [react(), viteSingleFile()],
});
