import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  // Allow the preview build to live under /preview/ while production stays at the repository root.
  base: process.env.VITE_BASE_PATH || "/portal-digital-rt02-rw03/",
});
