#!/usr/bin/env bash
# Хоуми: правки по ревью Кати (PR #1) — стрелки недель на широких экранах, имя теста, ограничение e2e.
# Запуск: bash app/review-fixes.sh && rm app/review-fixes.sh
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"
cat > 'components/calendar.tsx' <<'HOUMI_EOF'
"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { AlarmIcon, ArrowLeftIcon, CheckCircleIcon } from "@/components/icons";
import { MoodSurface, useMood } from "@/components/mood";
import { Button } from "@/components/ui/button";
import { formatLongDate, relativeDayLabel, type WeekDay } from "@/lib/format";
import { cn } from "@/lib/utils";

export interface WeekStripProps {
  days: WeekDay[];
  planDays: string[];
  // Для нового плана: выбранный день хранит родитель, прошедшие дни недоступны.
  selected?: string;
  onSelect?: (iso: string) => void;
  minIso?: string;
}

// Неделя по макету «Календарь – план создан · кит». В каждой ячейке всегда четыре
// элемента с шагом 6 px: день недели (10), число (16), подпись (10) и точка 5 px.
// Ненужные элементы не убираются, а становятся прозрачными — ячейки не прыгают.
// Точка видна, если в этот день есть план. Подпись «вчера / сегодня / завтра»
// видна только у выбранной даты. Выбранная дата — в градиенте настроения,
// по умолчанию выбрано сегодня.
// Неделя всегда пн–вс и не съезжает; если дней больше семи, соседние недели
// листаются свайпом назад и вперёд (scroll-snap), и полоска сама открывает неделю
// выбранного дня.
export function WeekStrip({ days, planDays, selected: selectedProp, onSelect, minIso }: WeekStripProps) {
  const todayIso = days.find((day) => day.isToday)?.iso ?? days[0]?.iso ?? "";
  const [selectedOwn, setSelectedOwn] = useState(todayIso);
  const selected = selectedProp ?? selectedOwn;
  const setSelected = onSelect ?? setSelectedOwn;
  const scrollerRef = useRef<HTMLDivElement>(null);
  const firstScroll = useRef(true);

  const weeks: WeekDay[][] = [];
  for (let index = 0; index < days.length; index += 7) weeks.push(days.slice(index, index + 7));
  const selectedWeek = Math.max(0, weeks.findIndex((week) => week.some((day) => day.iso === selected)));

  // Неделя выбранного дня — в кадре (например, в воскресенье вечером новый план
  // сразу открывает следующую неделю).
  useEffect(() => {
    const scroller = scrollerRef.current;
    const page = scroller?.children[selectedWeek] as HTMLElement | undefined;
    if (scroller && page) {
      scroller.scrollTo({ left: page.offsetLeft, behavior: firstScroll.current ? "auto" : "smooth" });
    }
    firstScroll.current = false;
  }, [selectedWeek]);

  if (weeks.length <= 1) {
    return <WeekRow days={days} label="Эта неделя" {...{ planDays, selected, setSelected, minIso, todayIso }} />;
  }
  // Стрелки недель — только на широких экранах, где листают мышью (ревью PR #1);
  // на телефоне недели листаются свайпом, как в макете.
  const go = (step: -1 | 1) => {
    const scroller = scrollerRef.current;
    if (scroller) scroller.scrollBy({ left: step * scroller.clientWidth, behavior: "smooth" });
  };
  const arrowClass =
    "flex size-10 items-center justify-center rounded-control bg-surface text-ink hover:bg-muted";
  return (
    <div className="flex flex-col gap-2">
      <div className="hidden justify-end gap-2 md:flex">
        <button type="button" onClick={() => go(-1)} aria-label="Предыдущая неделя" className={arrowClass}>
          <ArrowLeftIcon className="size-5" />
        </button>
        <button type="button" onClick={() => go(1)} aria-label="Следующая неделя" className={arrowClass}>
          <ArrowLeftIcon className="size-5 rotate-180" />
        </button>
      </div>
    <div
      ref={scrollerRef}
      role="group"
      aria-label="Календарь недель"
      className="no-scrollbar relative flex snap-x snap-mandatory gap-4 overflow-x-auto"
    >
      {weeks.map((week) => (
        <WeekRow
          key={week[0].iso}
          days={week}
          label={week.some((day) => day.isToday) ? "Эта неделя" : `Неделя с ${formatLongDate(week[0].iso)}`}
          className="w-full shrink-0 snap-start"
          {...{ planDays, selected, setSelected, minIso, todayIso }}
        />
      ))}
    </div>
    </div>
  );
}

interface WeekRowProps {
  days: WeekDay[];
  label: string;
  planDays: string[];
  selected: string;
  setSelected: (iso: string) => void;
  minIso?: string;
  todayIso: string;
  className?: string;
}

function WeekRow({ days, label: rowLabel, planDays, selected, setSelected, minIso, todayIso, className }: WeekRowProps) {
  const { mood, moodClass } = useMood();
  return (
    <ol aria-label={rowLabel} className={cn("flex gap-1", className)}>
      {days.map((day) => {
        const hasPlan = planDays.includes(day.iso);
        const isSelected = day.iso === selected;
        const isPast = minIso !== undefined && day.iso < minIso;
        const label = relativeDayLabel(day.iso, todayIso);
        const showLabel = isSelected && label !== undefined;
        return (
          <li
            key={day.iso}
            aria-current={day.isToday ? "date" : undefined}
            data-mood={isSelected ? mood : undefined}
            className={cn(
              "min-w-0 flex-1 overflow-hidden rounded-cell",
              isSelected ? moodClass : "bg-surface",
            )}
          >
            <button
              type="button"
              aria-pressed={isSelected}
              disabled={isPast}
              aria-label={`${day.weekday} ${day.day}${label ? `, ${label}` : ""}${hasPlan ? ", есть план" : ""}`}
              onClick={() => setSelected(day.iso)}
              className="flex h-17 w-full flex-col items-center justify-center gap-1.5 disabled:opacity-40"
            >
              <span
                aria-hidden="true"
                className={cn(
                  "text-trim text-micro",
                  isSelected ? "text-on-media-secondary" : "text-tertiary",
                )}
              >
                {day.weekday}
              </span>
              <span
                aria-hidden="true"
                className={cn("text-trim text-body", isSelected ? "text-on-primary" : "text-ink")}
              >
                {day.day}
              </span>
              <span
                aria-hidden="true"
                className={cn(
                  "text-trim text-micro text-on-media-secondary",
                  !showLabel && "opacity-0",
                )}
              >
                {label ?? "сегодня"}
              </span>
              <span
                aria-hidden="true"
                className={cn(
                  "size-1.25 shrink-0 rounded-full",
                  isSelected ? "bg-canvas" : "bg-primary",
                  !hasPlan && "opacity-0",
                )}
              />
            </button>
          </li>
        );
      })}
    </ol>
  );
}

export interface TodayPlanProps {
  day: string;
  time: string;
  spotName: string;
  spotHref: string;
}

// План дня: карточка в градиенте настроения, как «Календарь – план создан · кит».
export function TodayPlan({ day, time, spotName, spotHref }: TodayPlanProps) {
  return (
    <MoodSurface as="article" label="План на сегодня" className="rounded-container p-4">
      <Link href={spotHref} className="flex items-center gap-2">
        <span className="flex h-13 w-14 shrink-0 flex-col items-center justify-center gap-1 rounded-cell bg-canvas text-ink">
          <span className="text-trim font-display text-body uppercase">{day}</span>
          <span className="text-trim text-caption">{time}</span>
        </span>
        <span className="flex min-w-0 flex-col gap-2">
          <span className="text-trim text-body text-on-primary">{spotName}</span>
          <span className="flex flex-wrap items-end gap-2 text-caption text-on-media-secondary">
            <span className="flex items-center gap-1">
              <CheckCircleIcon className="size-4" />
              <span className="text-trim">запланировано</span>
            </span>
            <span className="flex items-center gap-1">
              <AlarmIcon className="size-4" />
              <span className="text-trim">напомню за час</span>
            </span>
          </span>
        </span>
      </Link>
    </MoodSurface>
  );
}

export interface PlanToggleProps {
  name: string;
  label: string;
  hint: string;
  defaultOn?: boolean;
}

// Переключатель из кита (Toggle 56×32: выкл — Bg/BgMuted, вкл — Bg/BgPrimary).
// Работает как поле формы: значение уходит на сервер скрытым полем.
export function PlanToggle({ name, label, hint, defaultOn = false }: PlanToggleProps) {
  const [on, setOn] = useState(defaultOn);
  const { moodClass } = useMood();
  const labelId = `${name}-label`;
  return (
    <div className="flex h-18 items-center justify-between gap-4 rounded-card bg-surface p-4">
      <div className="flex min-w-0 flex-col gap-2">
        <span id={labelId} className="text-trim text-body">
          {label}
        </span>
        <span className="text-trim text-caption text-tertiary">{hint}</span>
      </div>
      <input type="hidden" name={name} value={on ? "on" : ""} />
      <button
        type="button"
        role="switch"
        aria-checked={on}
        aria-labelledby={labelId}
        onClick={() => setOn((value) => !value)}
        className={cn(
          "flex h-8 w-14 shrink-0 items-center rounded-control p-0.75 transition-colors",
          on ? cn("justify-end", moodClass) : "justify-start bg-muted",
        )}
      >
        <span aria-hidden="true" className="size-6.5 rounded-full bg-canvas" />
      </button>
    </div>
  );
}

// Пустая неделя: подсказка Хоуми в градиенте настроения.
export function EmptyWeekHint() {
  return (
    <MoodSurface as="section" className="flex flex-col gap-4 rounded-container p-4 text-on-primary">
      <p className="text-caption text-on-media-secondary">Хоуми</p>
      <h2 className="text-body">Неделя пока свободна. Начнём с одного спота рядом?</h2>
      <ul aria-label="Когда удобно" className="flex flex-wrap gap-2">
        {["сегодня вечером", "завтра", "в выходные"].map((when) => (
          <li
            key={when}
            className="rounded-control border border-on-media-secondary px-3 py-1 text-caption"
          >
            {when}
          </li>
        ))}
      </ul>
      <Button asChild variant="light">
        <Link href="/">Подобрать спот</Link>
      </Button>
    </MoodSurface>
  );
}
HOUMI_EOF
echo "5d28871d60f42cf7a82286f20f1db93e  components/calendar.tsx" | md5sum -c --quiet && echo "   ок: стрелки недель (ревью, замечание 1)"
python3 - <<'HOUMI_PY'
def patch(path, old, new, label):
    s = open(path, encoding="utf-8").read()
    if new in s:
        print("   уже есть:", label); return
    if old not in s:
        raise SystemExit(f"   ⚠ не нашёл место для «{label}» в {path} — пришлите это сообщение агенту")
    open(path, "w", encoding="utf-8").write(s.replace(old, new, 1))
    print("   ок:", label)

patch("tests/unit/plan-rules.test.ts",
  'it("BUG-1: недели листаются назад и вперёд — каждая пн–вс, эта неделя не съезжает", () => {',
  'it("BUG-1: календарь содержит девять недель пн–вс — четыре назад, эту и четыре вперёд", () => {',
  "имя теста (ревью, замечание 3)")

patch("docs/bugs.md",
  "- E2E ключевого сценария (`tests/e2e/plan-flow.spec.ts`) проходит в любой день и час — раньше в воскресенье после 20:45 он падал.",
  "- E2E ключевого сценария (`tests/e2e/plan-flow.spec.ts`) проходит в любой день и час — раньше в воскресенье после 20:45 он падал.\n\n"
  "**Ограничение проверки (ревью Кати Стрельцовой, 17 декабря).** Браузерного теста «воскресенье 20:50 → понедельник виден в полоске без прокрутки» нет. "
  "Первый доступный день считает сервер по своему времени, а подмена часов в Playwright (`page.clock`) меняет время только в браузере — такой тест проверял бы не то. "
  "Данные полоски проверяет unit BUG-1, видимость понедельника без прокрутки — проверено вручную на превью pull request #1. "
  "Чтобы автоматизировать, серверу нужно уметь принимать «сейчас» из теста — в рамках курса не делаем.",
  "ограничение e2e (ревью, замечание 2)")

patch("DECISIONS.md",
  "## 17 декабря · защита · известная проблема: ключ модели попал на скриншот",
  "## 17 декабря · КТ-4 · правки по ревью pull request #1 (Катя Стрельцова)\n"
  "Решение: из трёх замечаний ревью два приняты. Тест «недели листаются…» переименован в «календарь содержит девять недель пн–вс…» — он проверяет данные, а не жест в браузере (замечание 3). "
  "Браузерный тест на воскресенье 20:50 не добавлен, ограничение записано в docs/bugs.md: день считает сервер, а подмена часов в Playwright действует только в браузере (замечание 2). "
  "Кнопки «Предыдущая / Следующая неделя» (замечание 1) добавлены только на широких экранах (от 768 px), где недели листают мышью; на телефоне их нет — там свайп, как в макете (`WeekStrip` в components/calendar.tsx). Отклонённая альтернатива: кнопки на всех экранах — лишние элементы в мобильном макете.\n"
  "Предложил: ревьюер (Катя Стрельцова), решения — автор.\n"
  "Исход: замечание 1 — доработано (только широкие экраны); замечание 2 — принято как известное ограничение; замечание 3 — принято.\n\n"
  "## 17 декабря · защита · известная проблема: ключ модели попал на скриншот",
  "запись в DECISIONS")
HOUMI_PY
npm run typecheck
npm test
echo "ГОТОВО: правки по ревью"
