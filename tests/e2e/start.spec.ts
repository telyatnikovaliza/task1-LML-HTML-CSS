import { test, expect } from "@playwright/test";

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
  await expect(page.getByText("Рынок на Сытнинской")).toBeVisible();
  await expect(page.getByText("СБ", { exact: true })).toBeVisible();
  await expect(page.getByText("19:00", { exact: true })).toBeVisible();
});

test("серверный маршрут отвечает без ключей", async ({ request }) => {
  const response = await request.get("/api/health");
  expect(response.ok()).toBe(true);
  expect(await response.json()).toMatchObject({ ok: true });
});
