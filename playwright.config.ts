import { defineConfig } from "@playwright/test";

// เดินแอปที่ build แล้วบนจอ 360px สั่ง npm run build ก่อนเสมอ
export default defineConfig({
  testDir: "e2e",
  fullyParallel: true,
  timeout: 15_000,
  use: { baseURL: "http://localhost:4173/agroeye-v3/", viewport: { width: 360, height: 800 }, trace: "off" },
  webServer: { command: "npx vite preview --port 4173 --strictPort", url: "http://localhost:4173/agroeye-v3/", reuseExistingServer: !process.env.CI },
});
