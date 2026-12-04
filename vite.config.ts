import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  // GitHub Pages serves the app from a repository subpath; Vercel serves it at the domain root.
  base: process.env.VERCEL ? "/" : "/portal-digital-rt02-rw03/",
});
