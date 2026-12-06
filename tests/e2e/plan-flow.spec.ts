import { test, expect, type Page } from "@playwright/test";

// Ключевой сценарий Хоуми (docs/acceptance.md, AC-1 и AC-5) под тестовым аккаунтом.
// Почта и пароль — в Secrets репозитория (E2E_EMAIL, E2E_PASSWORD), в коде их нет.
// Тест сам убирает за собой созданный план.
const EMAIL = process.env.E2E_EMAIL;
const PASSWORD = process.env.E2E_PASSWORD;
const SPOT = { id: "chitalnya-na-bolshom", name: "Читальня на Большом" };

// В CI без секретов тест должен падать, а не тихо пропускаться.
test.skip(!process.env.CI && !(EMAIL && PASSWORD), "Локально: задайте E2E_EMAIL и E2E_PASSWORD");

async function signIn(page: Page) {
  if (!EMAIL || !PASSWORD) throw new Error("Нет E2E_EMAIL / E2E_PASSWORD в Secrets репозитория");
  await page.goto("/login");
  await page.getByLabel("Почта").fill(EMAIL);
  await page.getByLabel("Пароль").fill(PASSWORD);
  await page.getByRole("button", { name: "Войти", exact: true }).click();
  await expect(page).toHaveURL(/\/$/);
}

const spotRows = (page: Page) =>
  page.getByRole("link").filter({ hasText: `${SPOT.name} / запланировано` });

// Остатки прошлого упавшего прогона мешали бы правилу «один спот — один раз в день».
async function removeLeftovers(page: Page) {
  await page.goto("/plans");
  while ((await spotRows(page).count()) > 0) {
    await spotRows(page).first().click();
    await page.getByRole("button", { name: "Удалить план" }).click();
    await expect(page).toHaveURL(/\/plans$/);
  }
}

test("новый план: спот → время → «Готово» → план в календаре → удаление", async ({ page }) => {
  await signIn(page);
  await removeLeftovers(page);

  // Дано: спот открыт, в выбранный день плана на этот спот нет.
  await page.goto(`/spots/${SPOT.id}`);
  await page.getByRole("link", { name: "Запланировать" }).click();
  await expect(page).toHaveURL(new RegExp(`/plans/new\\?spot=${SPOT.id}$`));
  await expect(page.getByRole("heading", { name: /Хочешь запланировать/ })).toBeVisible();

  // Время — первый чипс-подсказка; он же попадает в черновик дня.
  const chip = page.getByRole("group", { name: "Время" }).getByRole("button", { pressed: true });
  const time = (await chip.innerText()).trim();
  expect(time).toMatch(/^\d\d:\d\d$/);
  await expect(page.getByText(`${SPOT.name} / новый план`)).toBeVisible();

  // Когда: нажимает «Запланировать».
  await page.getByRole("button", { name: "Запланировать", exact: true }).click();

  // Тогда: экран подтверждения…
  await expect(page).toHaveURL(/\/plans\/[0-9a-f-]+\/done$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(/Готово, ты идёшь в читальню на Большом!/i);

  // …и план с тем же временем в календаре.
  await page.getByRole("link", { name: "Готово", exact: true }).click();
  await expect(page).toHaveURL(/\/plans$/);
  const row = spotRows(page).filter({ hasText: time });
  await expect(row).toHaveCount(1);

  // Удаление: план исчезает из календаря.
  await row.click();
  await page.getByRole("button", { name: "Удалить план" }).click();
  await expect(page).toHaveURL(/\/plans$/);
  await expect(spotRows(page)).toHaveCount(0);
});

test("тот же спот второй раз в тот же день — кнопка неактивна, объясняем почему", async ({ page }) => {
  await signIn(page);
  await removeLeftovers(page);

  // Полоска дней листается по неделям: ищем по всем неделям сразу.
  const week = (page: Page) => page.getByRole("group", { name: "Календарь недель" });
  await page.goto(`/plans/new?spot=${SPOT.id}`);
  // День, который выбран по умолчанию, — его и займёт первый план («пн 7, завтра» → «пн 7»).
  const label = (await week(page).getByRole("button", { pressed: true }).getAttribute("aria-label")) ?? "";
  const dayName = label.split(",")[0];
  await page.getByRole("button", { name: "Запланировать", exact: true }).click();
  await expect(page).toHaveURL(/\/done$/);

  // Снова новый план на тот же спот и тот же день.
  await page.goto(`/plans/new?spot=${SPOT.id}`);
  await week(page).getByRole("button", { name: new RegExp(`^${dayName}(,|$)`) }).click();
  await expect(page.getByText(/уже в планах на этот день/)).toBeVisible();
  await expect(page.getByRole("button", { name: "Запланировать", exact: true })).toBeDisabled();

  await removeLeftovers(page);
});
