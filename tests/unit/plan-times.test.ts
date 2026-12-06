import { describe, expect, it } from "vitest";
import { freeWindows, goPhrase, reminderTime, suggestedTimes, weekdayAccusative, wheelTimes } from "@/lib/plan-times";

const MORNING = new Date("2026-12-06T09:00:00+03:00");

describe("колесо «своё время»", () => {
  it("шаг 30 минут, только пока спот открыт", () => {
    const times = wheelTimes("10:00", "12:00", "2026-12-07", MORNING);
    expect(times).toEqual(["10:00", "10:30", "11:00", "11:30"]);
  });

  it("сегодня — только позже, чем сейчас, с запасом 15 минут", () => {
    const now = new Date("2026-12-06T10:20:00+03:00");
    expect(wheelTimes("10:00", "12:00", "2026-12-06", now)).toEqual(["11:00", "11:30"]);
  });

  it("прошедший день и закрытый спот — пусто", () => {
    expect(wheelTimes("10:00", "21:00", "2026-12-05", MORNING)).toEqual([]);
    const late = new Date("2026-12-06T20:50:00+03:00");
    expect(wheelTimes("10:00", "21:00", "2026-12-06", late)).toEqual([]);
  });
});

describe("чипсы-подсказки", () => {
  it("как в макете: 16:00 и 11:00, если спот открыт", () => {
    expect(suggestedTimes(wheelTimes("08:00", "21:00", "2026-12-07", MORNING))).toEqual(["16:00", "11:00"]);
  });

  it("спот до 13:00 — подходящие часы из любимых", () => {
    expect(suggestedTimes(wheelTimes("08:00", "13:00", "2026-12-07", MORNING))).toEqual(["11:00", "10:00"]);
  });

  it("не больше двух и без повторов", () => {
    expect(suggestedTimes(["20:30"])).toEqual([]);
  });
});

describe("свободные окна дня", () => {
  it("вокруг плана в 16:00 — до и после", () => {
    expect(freeWindows("2026-12-07", ["16:00"], MORNING)).toEqual([
      { from: "10:00", to: "16:00" },
      { from: "17:00", to: "22:00" },
    ]);
  });

  it("сегодня — не раньше, чем сейчас", () => {
    const now = new Date("2026-12-06T13:10:00+03:00");
    expect(freeWindows("2026-12-06", [], now)).toEqual([{ from: "13:30", to: "22:00" }]);
  });
});

describe("подписи подтверждения", () => {
  it("куда идёшь", () => {
    expect(goPhrase("Сквер Шевченко")).toBe("в сквер Шевченко");
    expect(goPhrase("Читальня на Большом")).toBe("в читальню на Большом");
    expect(goPhrase("Рынок на Сытнинской")).toBe("на рынок на Сытнинской");
  });

  it("день недели и напоминание за час", () => {
    expect(weekdayAccusative("СР")).toBe("среду");
    expect(reminderTime("11:00")).toBe("10:00");
  });
});
