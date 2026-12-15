import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig(() => {
  const isKantongKasDemo = process.env.VITE_KANTONG_KAS_DEMO === "true";
  const isUiuxPreview = process.env.VITE_UIUX_PREVIEW === "true";

  return {
    plugins: [
      react(),
      // Isolated previews must not register service workers or serve stale preview assets.
      ...(!isKantongKasDemo && !isUiuxPreview ? [VitePWA({
        registerType: "autoUpdate",
        injectRegister: "auto",
        includeAssets: ["favicon.svg", "apple-touch-icon.png"],
        manifest: {
          name: "Portal Digital Keuangan RT 02 / RW 03",
          short_name: "Portal RT 02/03",
          description: "Sistem digital administrasi dan keuangan RT 02 / RW 03.",
          lang: "id-ID",
          start_url: "./",
          scope: "./",
          display: "standalone",
          orientation: "any",
          theme_color: "#172554",
          background_color: "#172554",
          icons: [
            { src: "icons/portal-rt-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
            { src: "icons/portal-rt-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
            { src: "icons/portal-rt-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
            { src: "icons/portal-rt.svg", sizes: "any", type: "image/svg+xml", purpose: "any" },
            { src: "icons/portal-rt-maskable.svg", sizes: "any", type: "image/svg+xml", purpose: "maskable" }
          ]
        },
        workbox: {
          globPatterns: ["**/*.{js,css,html,ico,png,svg,webmanifest,woff2}"],
          navigateFallback: "index.html",
          // Let separately deployed previews under this path serve their own index.html.
          navigateFallbackDenylist: [
            /^\/portal-digital-rt02-rw03\/kantong-kas-preview(?:\/|$)/
          ],
          cleanupOutdatedCaches: true,
          clientsClaim: true,
          skipWaiting: true
        }
      })] : [])
    ],
    // Preserve the repository-root and /preview/ deployment paths.
    base: process.env.VITE_BASE_PATH || "/portal-digital-rt02-rw03/",
  };
});
