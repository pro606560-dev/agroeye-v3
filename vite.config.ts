import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";
import { defineConfig } from "vitest/config";

export default defineConfig({
  base: "/agroeye-v3/",
  plugins: [
    react(),
    VitePWA({
      registerType: "prompt",
      manifest: {
        name: "AgroEye 3.0 คู่มือปลูกพืชตามแปลง",
        short_name: "AgroEye 3",
        description: "เลือกพืช บอกสภาพแปลง แล้วดูว่าต้องแก้อะไรก่อนปลูก",
        lang: "th",
        display: "standalone",
        background_color: "#F3F6EC",
        theme_color: "#1F3864",
        icons: [
          { src: "icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
          { src: "icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
          { src: "icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
        ],
      },
      workbox: {
        // ห้ามขึ้นต้นด้วย agroeye- เพราะ service worker ของแอปเดิมลบทุกแคชที่ขึ้นต้นแบบนั้น
        cacheId: "ae3",
        globPatterns: ["**/*.{js,css,html,ttf,svg,png}"],
      },
    }),
  ],
  test: { include: ["tests/**/*.test.{js,ts,tsx}"] },
});
