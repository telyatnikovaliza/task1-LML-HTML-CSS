import { expect, test } from "vitest";
import { planDateIso, weekOf, formatLongDate } from "@/lib/format";
import { parseScreenState } from "@/lib/screen-state";

test("состояние экрана берётся из ?state, неизвестное — успех", () => {
  expect(parseScreenState(undefined)).toBe("success");
  expect(parseScreenState("loading")).toBe("loading");
  expect(parseScreenState("empty")).toBe("empty");
  expect(parseScreenState(["error", "empty"])).toBe("error");
  expect(parseScreenState("что-то")).toBe("success");
});

test("неделя начинается с понедельника и отмечает сегодня", () => {
  const week = weekOf("2026-12-04");
  expect(week.map((day) => day.weekday)).toEqual([
    "пн", "вт", "ср", "чт", "пт", "сб", "вс",
  ]);
  expect(week[0].iso).toBe("2026-11-30");
  expect(week.find((day) => day.isToday)?.day).toBe(4);
});

test("день плана считается по Москве, а не по UTC", () => {
  expect(planDateIso("2026-12-06T01:30:00+03:00")).toBe("2026-12-06");
  expect(formatLongDate("2026-12-04")).toBe("4 декабря");
});
