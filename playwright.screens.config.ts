import { defineConfig, devices } from "@playwright/test";

// Скриншоты состояний экранов для КТ-2 → docs/screens/. Не входит в CI:
// запускается вручную (README, «Скриншоты состояний»).
export default defineConfig({
  testDir: "tests/screens",
  fullyParallel: false,
  workers: 1,
  timeout: 300_000,
  reporter: "list",
  use: { baseURL: "http://127.0.0.1:3100" },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    command: "npm run dev -- --hostname 127.0.0.1 --port 3100",
    url: "http://127.0.0.1:3100",
    reuseExistingServer: true,
    timeout: 120_000,
  },
});
