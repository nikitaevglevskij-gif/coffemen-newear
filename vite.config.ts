import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  // Relative assets work both at a domain root and in a GitHub Pages repository.
  base: "./",
  build: { target: ["es2022", "safari15.4"], sourcemap: false },
  server: { port: 5173, strictPort: true },
});
