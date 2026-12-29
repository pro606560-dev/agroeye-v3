import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

export default defineConfig({
  base: "/agroeye-v3/",
  plugins: [react()],
  test: { include: ["tests/**/*.test.{js,ts,tsx}"] },
});
