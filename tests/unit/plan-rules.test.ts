import { describe, expect, it } from "vitest";
import { blockedReason, composerDays, firstOpenDay } from "@/lib/plan-rules";
import type { Plan } from "@/lib/types";

// Acceptance criteria «Новый план», обратные случаи (docs/acceptance.md, AC-2…AC-4).
const READING_ROOM = { id: "chitalnya-na-bolshom", name: "Читальня на Большом", opensAt: "10:00", closesAt: "21:00" };
const MONDAY_MORNING = new Date("2026-12-07T09:00:00+03:00");

function plan(spotId: string, startsAt: string, status: Plan["status"] = "planned"): Plan {
  return { id: `${spotId}-${startsAt}`, spotId, spotName: spotId, startsAt, goesAlone: true, isPrivate: false, status, review: null };
}

describe("новый план: когда день недоступен", () => {
  it("AC-1: свободный день открытого спота — можно планировать", () => {
    expect(blockedReason(READING_ROOM, [], "2026-12-08", MONDAY_MORNING)).toBeNull();
  });

  it("AC-2: тот же спот второй раз в день — нельзя, и видно, во сколько уже стоит", () => {
    const plans = [plan(READING_ROOM.id, "2026-12-08T16:00:00+03:00")];
    expect(blockedReason(READING_ROOM, plans, "2026-12-08", MONDAY_MORNING)).toBe(
      "Читальня на Большом уже в планах на этот день — в 16:00. Выбери другой день.",
    );
  });

  it("AC-3: в дне уже три плана — четвёртый нельзя", () => {
    const plans = [
      plan("skver-shevchenko", "2026-12-08T11:00:00+03:00"),
      plan("rynok-sytninsky", "2026-12-08T13:00:00+03:00"),
      plan("kofeinya", "2026-12-08T18:00:00+03:00"),
    ];
    expect(blockedReason(READING_ROOM, plans, "2026-12-08", MONDAY_MORNING)).toMatch(/уже три плана/);
  });

  it("AC-3: отменённые планы лимит не занимают", () => {
    const plans = [
      plan("skver-shevchenko", "2026-12-08T11:00:00+03:00", "cancelled"),
      plan("rynok-sytninsky", "2026-12-08T13:00:00+03:00"),
      plan("kofeinya", "2026-12-08T18:00:00+03:00"),
    ];
    expect(blockedReason(READING_ROOM, plans, "2026-12-08", MONDAY_MORNING)).toBeNull();
  });

  it("AC-4: сегодня спот уже закрыт — нельзя", () => {
    const late = new Date("2026-12-07T20:50:00+03:00");
    expect(blockedReason(READING_ROOM, [], "2026-12-07", late)).toBe(
      "В этот день читальня на Большом уже закрыт — выбери другой день.",
    );
  });

  it("первый доступный день пропускает занятые", () => {
    const plans = [plan(READING_ROOM.id, "2026-12-07T16:00:00+03:00")];
    expect(firstOpenDay(READING_ROOM, composerDays("2026-12-07"), "2026-12-07", plans, MONDAY_MORNING)).toBe(
      "2026-12-08",
    );
  });

  // BUG-1 (docs/bugs.md): день нового плана выбирался только из этой недели,
  // поэтому в воскресенье вечером запланировать было нечего.
  it("BUG-1: в воскресенье вечером, когда спот уже закрыт, можно выбрать понедельник", () => {
    const sundayLate = new Date("2026-12-06T20:50:00+03:00");
    const days = composerDays("2026-12-06");
    expect(firstOpenDay(READING_ROOM, days, "2026-12-06", [], sundayLate)).toBe("2026-12-07");
  });

  it("BUG-1: календарь содержит девять недель пн–вс — четыре назад, эту и четыре вперёд", () => {
    const days = composerDays("2026-12-06");
    expect(days).toHaveLength(9 * 7);
    expect(days[0]).toMatchObject({ iso: "2026-11-02", weekday: "пн" });
    const today = days.findIndex((day) => day.isToday);
    expect(days[today]).toMatchObject({ iso: "2026-12-06", weekday: "вс" });
    expect(days[today - 6]).toMatchObject({ iso: "2026-11-30", weekday: "пн" });
    expect(days[today + 1]).toMatchObject({ iso: "2026-12-07", weekday: "пн" });
    expect(days[days.length - 1]).toMatchObject({ iso: "2027-01-03", weekday: "вс" });
  });
});
