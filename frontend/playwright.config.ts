import { defineConfig } from "@playwright/test";
const localURL="http://127.0.0.1:5187/";
export default defineConfig({
  testDir: "tests",
  timeout: 120000,
  workers: 1,
  use: {
    baseURL: process.env.SITE || localURL,
    permissions: ["clipboard-read", "clipboard-write"],
    trace: "retain-on-failure",
    viewport: { width: 1440, height: 940 },
  },
  webServer: process.env.SITE
    ? undefined
    : {
        command: "npm run dev -- --host 127.0.0.1 --port 5187 --strictPort --bypass-lock",
        url: localURL,
        reuseExistingServer: false,
      },
});
