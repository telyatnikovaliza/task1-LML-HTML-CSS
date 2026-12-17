import { describe, expect, it } from "vitest";
import {
  ASK_MAX_LENGTH,
  buildMessages,
  NOTHING_FITS,
  parseAnswer,
  parseBudget,
  readAskMood,
  readExclude,
  validateAsk,
} from "@/lib/assistant";
import type { Spot } from "@/lib/types";

// Три спота из сида supabase/migrations/20261205150100_homie_seed_spots.sql.
const spots: Spot[] = [
  {
    id: "skver-shevchenko",
    name: "Сквер Шевченко",
    category: "сквер",
    tags: ["тихо", "бесплатно"],
    opensAt: "08:00",
    closesAt: "21:00",
    priceRub: 0,
    walkMinutes: 7,
    features: ["тихо", "лавочки", "можно с кофе"],
    art: "park",
    photo: { src: "/spots/skver-shevchenko.jpg", alt: "Сквер" },
  },
  {
    id: "rynok-sytninsky",
    name: "Рынок на Сытнинской",
    category: "рынок",
    tags: ["людно"],
    opensAt: "08:00",
    closesAt: "20:00",
    priceRub: 400,
    walkMinutes: 5,
    features: ["людно", "еда", "можно одной"],
    art: "market",
  },
  {
    id: "chitalnya-na-bolshom",
    name: "Читальня на Большом",
    category: "библиотека",
    tags: ["тихо", "розетки"],
    opensAt: "10:00",
    closesAt: "21:00",
    priceRub: 0,
    walkMinutes: 7,
    features: ["тихо", "розетки", "wi-fi", "можно надолго"],
    art: "books",
  },
];

describe("validateAsk", () => {
  it("пустой и из одних пробелов запрос — empty, в модель не уходит", () => {
    expect(validateAsk("")).toEqual({ ok: false, reason: "empty" });
    expect(validateAsk("   \n ")).toEqual({ ok: false, reason: "empty" });
    expect(validateAsk(undefined)).toEqual({ ok: false, reason: "empty" });
    expect(validateAsk(42)).toEqual({ ok: false, reason: "empty" });
  });

  it("длиннее лимита — too_long; пробелы схлопываются", () => {
    expect(validateAsk("а".repeat(ASK_MAX_LENGTH + 1))).toEqual({ ok: false, reason: "too_long" });
    expect(validateAsk("  устала,\n  хочу   тишины ")).toEqual({ ok: true, text: "устала, хочу тишины" });
  });
});

describe("parseBudget", () => {
  it("находит сумму в рублях", () => {
    expect(parseBudget("устала, хочу посидеть одной до 400 ₽")).toBe(400);
    expect(parseBudget("есть 300 руб")).toBe(300);
    expect(parseBudget("бюджет 250")).toBe(250);
  });

  it("ноль и «бесплатно» — 0", () => {
    expect(parseBudget("денег ноль, хочу подышать")).toBe(0);
    expect(parseBudget("что-нибудь бесплатное")).toBe(0);
  });

  it("время — не бюджет", () => {
    expect(parseBudget("есть 20 минут")).toBeNull();
    expect(parseBudget("до 21:00 свободна")).toBeNull();
    expect(parseBudget("дойти до 5 минут")).toBeNull();
    expect(parseBudget("устала")).toBeNull();
  });
});

describe("buildMessages", () => {
  const messages = buildMessages({ text: "устала «очень»", mood: "quiet", now: "19:40" }, spots);

  it("в промпте каталог с id, время, настроение и запрос", () => {
    const all = messages.map((message) => message.content).join("\n");
    for (const spot of spots) expect(all).toContain(spot.id);
    expect(messages[1].content).toContain("Сейчас 19:40");
    expect(messages[1].content).toContain("хочу тишины");
    expect(messages[1].content).toContain('«устала "очень"»');
  });

  it("в промпт не попадают фото и ничего, кроме состояния, времени и каталога", () => {
    const all = JSON.stringify(messages);
    expect(all).not.toContain("/spots/");
    expect(Object.keys(messages[0]).sort()).toEqual(["content", "role"]);
  });
});

describe("parseAnswer", () => {
  it("разбирает JSON, в том числе в ```json", () => {
    const raw = '```json\n{"spots": ["chitalnya-na-bolshom", "skver-shevchenko"], "reason": "Тихо и рядом"}\n```';
    expect(parseAnswer(raw, spots, null)).toEqual({
      spotIds: ["chitalnya-na-bolshom", "skver-shevchenko"],
      why: {},
      reason: "Тихо и рядом",
    });
  });

  it("выкидывает чужие id и повторы, не больше трёх мест", () => {
    const raw = JSON.stringify({
      spots: ["kafe-pushkin", "skver-shevchenko", "skver-shevchenko", "rynok-sytninsky", "chitalnya-na-bolshom"],
      reason: "Вот",
    });
    expect(parseAnswer(raw, spots, null)?.spotIds).toEqual([
      "skver-shevchenko",
      "rynok-sytninsky",
      "chitalnya-na-bolshom",
    ]);
  });

  it("сервер не показывает спот дороже бюджета, даже если модель его выбрала", () => {
    const raw = JSON.stringify({ spots: ["rynok-sytninsky", "skver-shevchenko"], reason: "Вот" });
    expect(parseAnswer(raw, spots, 0)?.spotIds).toEqual(["skver-shevchenko"]);
  });

  it("если все места отброшены — честная фраза вместо выдуманной", () => {
    const raw = JSON.stringify({ spots: ["kafe-pushkin"], reason: "Кафе Пушкин" });
    expect(parseAnswer(raw, spots, null)).toEqual({ spotIds: [], why: {}, reason: NOTHING_FITS });
  });

  it("отказ модели (пустой список) — это ответ, а не ошибка", () => {
    const raw = JSON.stringify({ spots: [], reason: "Я помогаю только выбрать место в районе" });
    expect(parseAnswer(raw, spots, null)).toEqual({
      spotIds: [],
      why: {},
      reason: "Я помогаю только выбрать место в районе",
    });
  });

  it("«почему» для каждого спота — из объектов {id, why}; у отброшенных не сохраняется", () => {
    const raw = JSON.stringify({
      spots: [
        { id: "chitalnya-na-bolshom", why: "тихо, есть розетки" },
        { id: "rynok-sytninsky", why: "людно и вкусно" },
        { id: "kafe-pushkin", why: "выдумано" },
      ],
      reason: "Вот",
    });
    expect(parseAnswer(raw, spots, 0)).toEqual({
      spotIds: ["chitalnya-na-bolshom"],
      why: { "chitalnya-na-bolshom": "тихо, есть розетки" },
      reason: "Вот",
    });
  });

  it("мусор вместо JSON — null, экран покажет ошибку", () => {
    expect(parseAnswer("Конечно! Сходи в сквер.", spots, null)).toBeNull();
    expect(parseAnswer('{"spots": "skver"}', spots, null)).toBeNull();
    expect(parseAnswer('{"spots": [], "reason": ""}', spots, null)).toBeNull();
  });
});

describe("readExclude", () => {
  it("берёт только строки", () => {
    expect(readExclude(["a", 1, null, "b"])).toEqual(["a", "b"]);
    expect(readExclude("a")).toEqual([]);
  });
});

describe("readAskMood", () => {
  it("принимает только известные настроения", () => {
    expect(readAskMood("dark")).toBe("dark");
    expect(readAskMood("admin")).toBeNull();
    expect(readAskMood(undefined)).toBeNull();
  });
});
