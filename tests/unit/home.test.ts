import { expect, test } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { createElement } from "react";
import { formatPlanDay } from "@/lib/format";
import { PlanRow } from "@/components/plan-row";

test("день и время плана показываются по времени района", () => {
  expect(formatPlanDay("2026-12-05T19:00:00+03:00")).toEqual({
    day: "СБ",
    time: "19:00",
  });
});

test("строка плана показывает спот, день, время и «идёшь одна»", () => {
  const html = renderToStaticMarkup(
    createElement(PlanRow, {
      spotName: "Рынок на Сытнинской",
      startsAt: "2026-12-05T19:00:00+03:00",
      goingAlone: true,
    }),
  );
  expect(html).toContain("Рынок на Сытнинской");
  expect(html).toContain("СБ");
  expect(html).toContain("19:00");
  expect(html).toContain("идёшь одна");
});
