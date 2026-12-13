import { defineConfig } from "@playwright/test";
export default defineConfig({
  timeout: 90000,
  workers: 1,
  use: {
    baseURL: "http://localhost:4173",
    launchOptions: { executablePath: process.env.CHROMIUM_PATH || undefined },
  },
  webServer: {
    command: "npx vite preview --bypass-lock --strictPort",
    url: "http://localhost:4173",
  },
});
