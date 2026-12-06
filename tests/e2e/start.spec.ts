import { test, expect, type Page } from "@playwright/test";

// В CI нет базы и тестовых аккаунтов: проверяем вход, защиту экранов и вёрстку.
// Сценарий с настоящими аккаунтами (вход → план → календарь) — на КТ-4, ключи в Secrets.
const PROTECTED = ["/", "/plans", "/spots/chitalnya-na-bolshom", "/curator"];
const WIDTHS = [375, 768, 1280];

async function expectNoHorizontalScroll(page: Page) {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
}

test("без входа экраны Хоуми недоступны — переход на вход", async ({ page }) => {
  for (const path of PROTECTED) {
    await page.goto(path);
    await expect(page).toHaveURL(/\/login$/);
  }
});

test("вход: проверка полей в форме до отправки на сервер", async ({ page }) => {
  await page.goto("/login");
  await expect(page.getByRole("heading", { level: 1, name: "Хоуми" })).toBeVisible();
  await page.getByRole("button", { name: "Войти", exact: true }).click();
  await expect(page.getByText(/Введи почту/)).toBeVisible();
  await expect(page.getByText("Пароль — не меньше 8 знаков")).toBeVisible();
  await expect(page.getByLabel("Почта")).toHaveAttribute("aria-invalid", "true");
});

test("регистрация спрашивает имя", async ({ page }) => {
  await page.goto("/login");
  await page.getByRole("tab", { name: "Создать аккаунт" }).click();
  await expect(page.getByLabel("Как тебя зовут")).toBeVisible();
  await page.getByRole("button", { name: "Создать аккаунт", exact: true }).click();
  await expect(page.getByText(/Как тебя зовут\? До 40 знаков/)).toBeVisible();
});

for (const width of WIDTHS) {
  test(`вход без горизонтальной прокрутки на ширине ${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/login");
    await expectNoHorizontalScroll(page);
  });
}

test("серверный маршрут отвечает без ключей", async ({ request }) => {
  const response = await request.get("/api/health");
  expect(response.ok()).toBe(true);
  expect(await response.json()).toMatchObject({ ok: true });
});
