import { test, expect, type Page } from "@playwright/test";

const SCREENS = ["/", "/spots/chitalnya-na-bolshom", "/plans"];
const WIDTHS = [375, 768, 1280];

async function expectNoHorizontalScroll(page: Page) {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
}

test("главная показывает приветствие, спот дня и ближайший план", async ({
  page,
}) => {
  await page.goto("/");
  await expect(
    page.getByRole("heading", { level: 1, name: /куда пойдём сегодня/i }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: /сквер шевченко/i }),
  ).toBeVisible();
  await expect(page.getByText("Читальня на Большом")).toBeVisible();
  await expect(page.getByText("ПТ", { exact: true })).toBeVisible();
  await expect(page.getByText("16:00", { exact: true })).toBeVisible();
  // Фото спота дня загрузилось: у картинки есть реальная ширина.
  const photo = page.getByRole("img", { name: /сквер шевченко/i });
  await expect(photo).toBeVisible();
  await expect
    .poll(() => photo.evaluate((img) => (img as HTMLImageElement).naturalWidth))
    .toBeGreaterThan(0);
});

// У Next.js на странице есть свой пустой role="alert" (объявления о переходах),
// поэтому ошибку экрана ищем по тексту, а не как единственный alert.
test("главная: загрузка, пусто и ошибка", async ({ page }) => {
  await page.goto("/?state=loading");
  await expect(page.getByRole("status")).toHaveText("Загружаем район…");
  await page.goto("/?state=empty");
  await expect(page.getByRole("heading", { name: /рядом пока тихо/i })).toBeVisible();
  await page.goto("/?state=error");
  await expect(page.getByRole("alert").filter({ hasText: "Не получилось загрузить район" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Повторить" })).toHaveAttribute("href", "/");
});

test("карточка спота: успех, пусто, загрузка и ошибка", async ({ page }) => {
  await page.goto("/spots/chitalnya-na-bolshom");
  await expect(page.getByRole("heading", { level: 1, name: /читальня на большом/i })).toBeVisible();
  await expect(page.getByRole("img", { name: /читальня на большом/i })).toBeVisible();
  await expect(page.getByText("«После 19 почти пусто»")).toBeVisible();
  await page.goto("/spots/chitalnya-na-bolshom?state=empty");
  await expect(page.getByText(/отзывов пока нет/i)).toBeVisible();
  await page.goto("/spots/chitalnya-na-bolshom?state=loading");
  await expect(page.getByRole("status")).toHaveText("Загружаем спот…");
  await page.goto("/spots/chitalnya-na-bolshom?state=error");
  await expect(page.getByRole("alert").filter({ hasText: "Не получилось открыть спот" })).toBeVisible();
});

test("календарь: успех, пусто, загрузка и ошибка", async ({ page }) => {
  await page.goto("/plans");
  await expect(page.getByText("4 декабря / 2 плана на неделе")).toBeVisible();
  await expect(page.getByRole("article", { name: "План на сегодня" })).toContainText("Читальня на Большом");
  await expect(page.getByRole("heading", { name: "Пятница, 4 декабря:" })).toBeVisible();
  await expect(page.getByRole("link", { name: /сб 19:00/i })).toBeVisible();
  const privateSwitch = page.getByRole("switch", { name: "Закрытый план" });
  await expect(privateSwitch).toHaveAttribute("aria-checked", "false");
  await privateSwitch.click();
  await expect(privateSwitch).toHaveAttribute("aria-checked", "true");
  await page.goto("/plans?state=empty");
  await expect(page.getByText(/неделя пока свободна/i)).toBeVisible();
  await page.goto("/plans?state=loading");
  await expect(page.getByRole("status")).toHaveText("Загружаем календарь…");
  await page.goto("/plans?state=error");
  await expect(page.getByRole("alert").filter({ hasText: "Не получилось загрузить планы" })).toBeVisible();
});

test("настроение: по умолчанию тишина, выбор меняет градиент меню", async ({
  page,
}) => {
  await page.goto("/");
  const moodButton = page.getByRole("button", { name: /настроение/i });
  await expect(moodButton).toHaveAttribute("data-mood", "quiet");
  const orb = moodButton.locator("[data-orb]");
  await expect(orb).toHaveClass(/opacity-30/);
  await moodButton.click();
  await expect(page.getByRole("dialog", { name: "Как ты сегодня?" })).toBeVisible();
  await expect(orb).toHaveClass(/opacity-100/);
  expect(await page.evaluate(() => document.body.style.overflow)).toBe("hidden");
  await page.getByText("Нет сил").click();
  await expect(moodButton).toHaveAttribute("data-mood", "dark");
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toBeHidden();
  expect(await page.evaluate(() => document.body.style.overflow)).toBe("");
  await page.reload();
  await expect(page.getByRole("button", { name: /настроение/i })).toHaveAttribute(
    "data-mood",
    "dark",
  );
  await page.goto("/plans");
  await expect(page.locator('li[aria-current="date"]')).toHaveAttribute("data-mood", "dark");
  await expect(page.getByRole("link", { name: "Календарь" })).toHaveClass(/bg-mood-dark/);
});

for (const width of WIDTHS) {
  test(`экраны без горизонтальной прокрутки на ширине ${width}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    for (const path of SCREENS) {
      await page.goto(path);
      await expectNoHorizontalScroll(page);
    }
  });
}

test("серверный маршрут отвечает без ключей", async ({ request }) => {
  const response = await request.get("/api/health");
  expect(response.ok()).toBe(true);
  expect(await response.json()).toMatchObject({ ok: true });
});
