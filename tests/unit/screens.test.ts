import { expect, test } from "vitest";
import { formatLongDate, nextDays, planDateIso, todayIso, weekOf } from "@/lib/format";

test("неделя начинается с понедельника и отмечает сегодня", () => {
  const week = weekOf("2026-12-04");
  expect(week[0]).toMatchObject({ iso: "2026-11-30", weekday: "пн", day: 30 });
  expect(week.find((day) => day.isToday)?.iso).toBe("2026-12-04");
  expect(week).toHaveLength(7);
});

test("дата плана и подписи — по времени района", () => {
  expect(planDateIso("2026-12-04T22:30:00Z")).toBe("2026-12-05");
  expect(formatLongDate("2026-12-04")).toBe("4 декабря");
  expect(todayIso(new Date("2026-12-04T21:30:00Z"))).toBe("2026-12-05");
});

test("дни в форме плана: сегодня, завтра и дальше по дням недели", () => {
  const days = nextDays("2026-12-04", 3);
  expect(days.map((day) => day.label)).toEqual([
    "сегодня, 4 декабря",
    "завтра, 5 декабря",
    "вс, 6 декабря",
  ]);
});
