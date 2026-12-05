"use client";

import Link from "next/link";
import { useState } from "react";
import { AlarmIcon, CheckCircleIcon } from "@/components/icons";
import { MoodSurface, useMood } from "@/components/mood";
import { Button } from "@/components/ui/button";
import { relativeDayLabel, type WeekDay } from "@/lib/format";
import { cn } from "@/lib/utils";

export interface WeekStripProps {
  days: WeekDay[];
  planDays: string[];
}

// Неделя по макету «Календарь – план создан · кит». В каждой ячейке всегда четыре
// элемента с шагом 6 px: день недели (10), число (16), подпись (10) и точка 5 px.
// Ненужные элементы не убираются, а становятся прозрачными — ячейки не прыгают.
// Точка видна, если в этот день есть план. Подпись «вчера / сегодня / завтра»
// видна только у выбранной даты. Выбранная дата — в градиенте настроения,
// по умолчанию выбрано сегодня.
export function WeekStrip({ days, planDays }: WeekStripProps) {
  const { mood, moodClass } = useMood();
  const todayIso = days.find((day) => day.isToday)?.iso ?? days[0]?.iso ?? "";
  const [selected, setSelected] = useState(todayIso);

  return (
    <ol aria-label="Эта неделя" className="flex gap-1">
      {days.map((day) => {
        const hasPlan = planDays.includes(day.iso);
        const isSelected = day.iso === selected;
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
              aria-label={`${day.weekday} ${day.day}${label ? `, ${label}` : ""}${hasPlan ? ", есть план" : ""}`}
              onClick={() => setSelected(day.iso)}
              className="flex h-17 w-full flex-col items-center justify-center gap-1.5"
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
    <MoodSurface as="article" label="План на сегодня" className="rounded-highlight p-4">
      <Link href={spotHref} className="flex items-center gap-2">
        <span className="flex h-13 w-14 shrink-0 flex-col items-center justify-center gap-1 rounded-badge bg-canvas text-ink">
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

// «Закрытый план»: компонент Toggle из кита (56×32, выкл — Bg/BgMuted, вкл — Bg/BgPrimary).
// Пока только на экране, сохранение — на КТ-3. По умолчанию выключен, как в макете.
export function PrivatePlanToggle() {
  const [on, setOn] = useState(false);
  return (
    <div className="flex h-18 items-center justify-between gap-4 rounded-card bg-surface p-4">
      <div className="flex min-w-0 flex-col gap-2">
        <span id="private-plan" className="text-trim text-body">
          Закрытый план
        </span>
        <span className="text-trim text-caption text-tertiary">
          идёшь на спот одна, план никто не увидит
        </span>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={on}
        aria-labelledby="private-plan"
        onClick={() => setOn((value) => !value)}
        className={cn(
          "flex h-8 w-14 shrink-0 items-center rounded-control p-0.75 transition-colors",
          on ? "justify-end bg-primary" : "justify-start bg-muted",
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
    <MoodSurface as="section" className="flex flex-col gap-4 rounded-highlight p-4 text-on-primary">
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
