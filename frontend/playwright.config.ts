import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "tests",
  timeout: 120000,
  workers: 1,
  use: {
    baseURL: process.env.SITE || "http://127.0.0.1:5173/",
    permissions: ["clipboard-read", "clipboard-write"],
    trace: "retain-on-failure",
    viewport: { width: 1440, height: 940 },
  },
  webServer: process.env.SITE
    ? undefined
    : {
        command: "npm run dev -- --host 127.0.0.1 --bypass-lock",
        url: "http://127.0.0.1:5173",
        reuseExistingServer: true,
      },
});
