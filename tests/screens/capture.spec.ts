import { test, expect, type Page } from "@playwright/test";

// Снимает каждый экран во всех состояниях: <экран>-<состояние>-<ширина>.png в docs/screens/.
// 375 px — все состояния всех экранов; 768 и 1440 px — все состояния главной и успех остальных.
// Вход — тестовым аккаунтом из окружения (E2E_EMAIL, E2E_PASSWORD), пароль в файлы не попадает.
const EMAIL = process.env.E2E_EMAIL;
const PASSWORD = process.env.E2E_PASSWORD;
const SPOT = { id: "chitalnya-na-bolshom", name: "Читальня на Большом" };
const STATES = ["success", "loading", "empty", "error"] as const;
const SCREENS = [
  { name: "home", path: "/" },
  { name: "plans", path: "/plans" },
  { name: "spot", path: `/spots/${SPOT.id}` },
] as const;

async function signIn(page: Page) {
  if (!EMAIL || !PASSWORD) throw new Error("Задайте E2E_EMAIL и E2E_PASSWORD");
  await page.goto("/login");
  await page.getByLabel("Почта").fill(EMAIL);
  await page.getByLabel("Пароль").fill(PASSWORD);
  await page.getByRole("button", { name: "Войти", exact: true }).click();
  await expect(page).toHaveURL(/\/$/);
}

const spotRows = (page: Page) => page.getByRole("link").filter({ hasText: `${SPOT.name} / запланировано` });

async function removeSpotPlans(page: Page) {
  await page.goto("/plans");
  while ((await spotRows(page).count()) > 0) {
    await spotRows(page).first().click();
    await page.getByRole("button", { name: "Удалить план" }).click();
    await expect(page).toHaveURL(/\/plans$/);
  }
}

test("скриншоты состояний экранов", async ({ page }) => {
  await signIn(page);
  // Для «успеха» в календаре нужен хотя бы один план — ставим и потом убираем.
  await removeSpotPlans(page);
  await page.goto(`/plans/new?spot=${SPOT.id}`);
  await page.getByRole("button", { name: "Запланировать", exact: true }).click();
  await expect(page).toHaveURL(/\/done$/);

  try {
    for (const screen of SCREENS) {
      for (const state of STATES) {
        const widths = screen.name === "home" || state === "success" ? [375, 768, 1440] : [375];
        for (const width of widths) {
          await page.setViewportSize({ width, height: 900 });
          const url = state === "success" ? screen.path : `${screen.path}?state=${state}`;
          await page.goto(url);
          await page.waitForLoadState("networkidle");
          await page.screenshot({ path: `docs/screens/${screen.name}-${state}-${width}.png`, fullPage: true });
        }
      }
    }
  } finally {
    await removeSpotPlans(page);
  }
});
