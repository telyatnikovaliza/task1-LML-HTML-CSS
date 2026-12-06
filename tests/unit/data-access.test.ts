import { describe, expect, it } from "vitest";
import { friendlyAuthError, friendlyDbError } from "@/lib/errors";
import { mapPlan, mapSpot } from "@/lib/mappers";
import { spotSummary } from "@/lib/types";
import { moscowIso, validateAuth, validatePlan, validateSpot } from "@/lib/validation";

const NOW = new Date("2026-12-05T12:00:00+03:00");

describe("проверка плана (та же в форме и на сервере)", () => {
  it("собирает время района из дня и часов", () => {
    expect(moscowIso("2026-12-05", "18:30")).toBe("2026-12-05T18:30:00+03:00");
    expect(validatePlan({ date: "2026-12-05", time: "18:30" }, NOW)).toEqual({
      errors: {},
      startsAt: "2026-12-05T18:30:00+03:00",
    });
  });

  it("не пускает прошедшее время и кривой формат", () => {
    expect(validatePlan({ date: "2026-12-05", time: "09:00" }, NOW).errors.time).toMatch(/прошло/);
    expect(validatePlan({ date: "завтра", time: "25:00" }, NOW).errors).toMatchObject({
      date: expect.any(String),
      time: expect.any(String),
    });
  });

  it("прошедший план можно отметить «была»", () => {
    expect(validatePlan({ date: "2026-12-05", time: "09:00", status: "done" }, NOW).errors).toEqual({});
  });

  it("отзыв не длиннее 500 знаков, статус — из списка", () => {
    const result = validatePlan({ date: "2026-12-06", time: "10:00", status: "lost", review: "а".repeat(501) }, NOW);
    expect(Object.keys(result.errors).sort()).toEqual(["review", "status"]);
  });
});

describe("проверка спота куратора", () => {
  const base = {
    name: "Кофейня у моста",
    category: "кафе",
    tags: "тихо, розетки",
    opensAt: "09:00",
    closesAt: "21:00",
    priceRub: "300",
    walkMinutes: "6",
    features: "wi-fi",
    art: "books",
  };

  it("переводит поля формы в строку таблицы", () => {
    expect(validateSpot(base).values).toMatchObject({
      tags: ["тихо", "розетки"],
      price_rub: 300,
      walk_minutes: 6,
    });
  });

  it("закрытие раньше открытия и цена текстом — ошибки", () => {
    const result = validateSpot({ ...base, closesAt: "08:00", priceRub: "дорого" });
    expect(result.values).toBeUndefined();
    expect(Object.keys(result.errors).sort()).toEqual(["closesAt", "priceRub"]);
  });
});

describe("ошибки базы — на языке интерфейса", () => {
  it("закрытый спот подсказывает часы работы", () => {
    const error = friendlyDbError({ code: "P0001", message: "HOUMI_CLOSED", details: "10:00–21:00" });
    expect(error.title).toBe("Спот в это время закрыт");
    expect(error.hint).toContain("10:00–21:00");
  });

  it("никаких сырых текстов базы", () => {
    const raw = [
      { code: "23503", message: 'update or delete on table "spots" violates foreign key constraint' },
      { code: "23505", message: "duplicate key value violates unique constraint" },
      { code: "42501", message: "permission denied for table plans" },
      { code: "PGRST116", message: "JSON object requested, multiple (or no) rows returned" },
    ];
    for (const item of raw) {
      const { title, hint } = friendlyDbError(item);
      expect(`${title} ${hint}`).not.toMatch(/violates|duplicate|permission|PGRST|JSON/);
    }
  });

  it("тот же спот в тот же день — подсказывает время", () => {
    const error = friendlyDbError({ code: "P0001", message: "HOUMI_SAME_SPOT", details: "16:30" });
    expect(error.title).toMatch(/уже в планах/);
    expect(error.hint).toContain("16:30");
  });

  it("лимит дня и неизвестная ошибка", () => {
    expect(friendlyDbError({ code: "P0001", message: "HOUMI_DAY_LIMIT" }).title).toMatch(/три плана/);
    expect(friendlyDbError(null).title).toMatch(/связаться/);
    expect(friendlyAuthError({ code: "invalid_credentials" }).title).toBe("Неверная почта или пароль");
  });
});

describe("вход и регистрация", () => {
  it("проверяет почту, пароль и имя", () => {
    expect(validateAuth({ email: "lina", password: "123" }, "signin")).toMatchObject({
      email: expect.any(String),
      password: expect.any(String),
    });
    expect(validateAuth({ email: "lina@mail.ru", password: "12345678", displayName: "" }, "signup")).toEqual({
      displayName: expect.any(String),
    });
  });
});

describe("строки базы → данные интерфейса", () => {
  it("спот: часы без секунд, фото и подпись", () => {
    const spot = mapSpot({
      id: "skver-shevchenko",
      name: "Сквер Шевченко",
      category: "сквер",
      tags: ["тихо"],
      opens_at: "08:00:00",
      closes_at: "21:00:00",
      price_rub: 0,
      walk_minutes: 7,
      features: null,
      art: "park",
      photo_path: "/spots/skver-shevchenko.jpg",
      photo_alt: "Сквер",
    });
    expect(spot).toMatchObject({ opensAt: "08:00", closesAt: "21:00", features: [] });
    expect(spot.photo?.src).toBe("/spots/skver-shevchenko.jpg");
    expect(spotSummary(spot)).toEqual(["тихо", "бесплатно", "7 мин", "открыто до 21:00"]);
  });

  it("план берёт название спота из связанной таблицы", () => {
    const plan = mapPlan({
      id: "p1",
      spot_id: "rynok-sytninsky",
      starts_at: "2026-12-05T16:00:00+00:00",
      goes_alone: true,
      is_private: false,
      status: "moved",
      review: null,
      spots: { name: "Рынок на Сытнинской" },
    });
    expect(plan).toMatchObject({ spotName: "Рынок на Сытнинской", status: "moved" });
  });
});
