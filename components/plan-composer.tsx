"use client";

import Link from "next/link";
import { useActionState, useMemo, useState } from "react";
import { useFormStatus } from "react-dom";
import { createPlan } from "@/app/plans/actions";
import { PlanToggle, WeekStrip } from "@/components/calendar";
import { FreeRow } from "@/components/day-rows";
import { useMood } from "@/components/mood";
import { TimeWheel } from "@/components/time-wheel";
import { INITIAL_FORM_STATE } from "@/lib/form-state";
import { formatLongDate, formatPlanDay, planDateIso, type WeekDay } from "@/lib/format";
import { freeWindows, suggestedTimes, wheelTimes } from "@/lib/plan-times";
import type { Plan } from "@/lib/types";
import { cn } from "@/lib/utils";

const WEEKDAY_TITLES: Record<string, string> = {
  пн: "Понедельник",
  вт: "Вторник",
  ср: "Среда",
  чт: "Четверг",
  пт: "Пятница",
  сб: "Суббота",
  вс: "Воскресенье",
};

// «Сквер Шевченко» → «сквер Шевченко»: строчная только первая буква.
const lowerFirst = (text: string) => text.charAt(0).toLowerCase() + text.slice(1);

export interface PlanComposerProps {
  spot: { id: string; name: string; opensAt: string; closesAt: string };
  week: WeekDay[];
  today: string;
  plans: Plan[];
}

// «Календарь – новый план» (Figma 58:2094): день — тапом по неделе, время — чипсами
// или колесом «своё время». В списке дня — только черновик пунктиром и свободное окно
// (с учётом уже поставленных планов этого дня).
export function PlanComposer({ spot, week, today, plans }: PlanComposerProps) {
  const { moodClass } = useMood();
  const [state, action] = useActionState(createPlan, INITIAL_FORM_STATE);

  const activePlans = plans.filter((plan) => plan.status === "planned" || plan.status === "moved");
  // Почему в этот день нельзя запланировать спот — те же правила, что в базе (validate_plan).
  const blockedReason = (iso: string): string | null => {
    const onDay = activePlans.filter((plan) => planDateIso(plan.startsAt) === iso);
    const same = onDay.find((plan) => plan.spotId === spot.id);
    if (same) {
      return `${spot.name} уже в планах на этот день — в ${formatPlanDay(same.startsAt).time}. Выбери другой день.`;
    }
    if (onDay.length >= 3) return "На этот день уже три плана — Хоуми бережёт силы. Выбери другой день.";
    if (wheelTimes(spot.opensAt, spot.closesAt, iso).length === 0) {
      return `В этот день ${lowerFirst(spot.name)} уже закрыт — выбери другой день.`;
    }
    return null;
  };
  const firstOpenDay = week.find((day) => day.iso >= today && blockedReason(day.iso) === null)?.iso ?? today;
  const [date, setDate] = useState(state.values?.date ?? firstOpenDay);
  const times = useMemo(() => wheelTimes(spot.opensAt, spot.closesAt, date), [spot, date]);
  const chips = suggestedTimes(times);
  const [chosen, setChosen] = useState<string | null>(state.values?.time ?? null);
  const time = chosen && times.includes(chosen) ? chosen : (chips[0] ?? times[0] ?? "");
  const [wheelOpen, setWheelOpen] = useState(false);
  const isCustom = time !== "" && !chips.includes(time);

  const blocked = blockedReason(date);
  const dayPlans = activePlans.filter((plan) => planDateIso(plan.startsAt) === date);
  const otherPlans = activePlans.filter((plan) => planDateIso(plan.startsAt) !== date);
  const weekday = week.find((day) => day.iso === date)?.weekday ?? "";
  const busy = dayPlans.map((plan) => formatPlanDay(plan.startsAt).time);
  const free = freeWindows(date, time && !blocked ? [...busy, time] : busy)[0];

  const glassChip = "flex items-center rounded-control bg-glass px-3 py-2";
  const whiteChip = "flex items-center rounded-control bg-surface px-3 py-2";

  return (
    <form action={action} className="flex flex-col gap-6">
      <input type="hidden" name="spotId" value={spot.id} />
      <input type="hidden" name="date" value={date} />
      <input type="hidden" name="time" value={time} />
      <input type="hidden" name="goesAlone" value="on" />

      <div className="flex flex-col gap-4">
        <WeekStrip
          days={week}
          planDays={activePlans.map((plan) => planDateIso(plan.startsAt))}
          selected={date}
          onSelect={(iso) => {
            setDate(iso);
            setWheelOpen(false);
          }}
          minIso={today}
        />

        <section
          aria-labelledby="homie-ask"
          className={cn("flex flex-col gap-3 rounded-container p-4", moodClass)}
        >
          <div className="flex items-center gap-2">
            <span aria-hidden="true" className="size-7 rounded-full bg-surface" />
            <span className="text-trim text-caption text-on-media-secondary">Хоуми</span>
          </div>
          <h2 id="homie-ask" className="text-trim text-body text-on-primary">
            Хочешь запланировать {lowerFirst(spot.name)}?
          </h2>

          {!blocked ? (
            <div role="group" aria-label="Время" className="flex flex-wrap gap-2">
              {chips.map((chip) => {
                const selected = chip === time;
                return (
                  <button
                    key={chip}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => {
                      setChosen(chip);
                      setWheelOpen(false);
                    }}
                    className={selected ? whiteChip : glassChip}
                  >
                    <span
                      className={cn(
                        "text-trim text-caption",
                        selected ? cn(moodClass, "text-gradient") : "text-on-primary",
                      )}
                    >
                      {chip}
                    </span>
                  </button>
                );
              })}
              <span className="relative">
                <button
                  type="button"
                  aria-pressed={isCustom}
                  aria-expanded={wheelOpen}
                  onClick={() => setWheelOpen((open) => !open)}
                  className={isCustom ? whiteChip : glassChip}
                >
                  <span
                    className={cn(
                      "text-trim text-caption",
                      isCustom ? cn(moodClass, "text-gradient") : "text-on-primary",
                    )}
                  >
                    {isCustom ? time : "своё время"}
                  </span>
                </button>
                {wheelOpen ? (
                  <TimeWheel
                    times={times}
                    value={time}
                    onChange={setChosen}
                    onClose={() => setWheelOpen(false)}
                  />
                ) : null}
              </span>
            </div>
          ) : (
            <p className="text-caption text-on-media-secondary">{blocked}</p>
          )}

          {state.error ? (
            <div role="alert" className="flex flex-col gap-2 rounded-card bg-glass p-3">
              <p className="text-trim text-small text-on-primary">{state.error.title}</p>
              <p className="text-trim text-caption text-on-media-secondary">{state.error.hint}</p>
            </div>
          ) : null}

          <div className="flex gap-2">
            <SubmitPlan disabled={time === "" || blocked !== null} gradientClass={moodClass} />
            <Link
              href={`/spots/${spot.id}`}
              className="flex h-11 flex-1 items-center justify-center rounded-control bg-glass"
            >
              <span className="text-trim text-small text-on-primary">Не сейчас</span>
            </Link>
          </div>
        </section>
      </div>

      <PlanToggle
        name="isPrivate"
        label="Закрытый план"
        hint="идешь на спот одна, план никто не увидит"
        defaultOn={state.values?.isPrivate === "on"}
      />

      <section aria-labelledby="day-title" className="flex flex-col gap-4">
        <h2 id="day-title" className="text-trim text-heading">
          {WEEKDAY_TITLES[weekday] ?? "День"}, {formatLongDate(date)}:
        </h2>
        <ul className="flex flex-col gap-2">
          {time && !blocked ? (
            <li className="flex h-14 items-center gap-2 rounded-card border border-dashed border-ink px-4">
              <span className="text-trim text-body">{time}</span>
              <span className="text-trim text-caption">{spot.name} / новый план</span>
            </li>
          ) : null}
          {blocked
            ? dayPlans.map((plan) => (
                <li key={plan.id} className="flex h-14 items-center gap-2 rounded-card bg-surface px-4">
                  <span className="text-trim text-body">{formatPlanDay(plan.startsAt).time}</span>
                  <span className="text-trim text-caption">{plan.spotName}</span>
                </li>
              ))
            : null}
          {free ? <FreeRow window={free} /> : null}
        </ul>
      </section>

      {otherPlans.length > 0 ? (
        <section aria-labelledby="week-title" className="flex flex-col gap-4">
          <h2 id="week-title" className="text-trim text-heading">
            Ещё на неделе:
          </h2>
          <ul className="flex flex-col gap-2">
            {otherPlans.map((plan) => {
              const { day, time: planTime } = formatPlanDay(plan.startsAt);
              return (
                <li key={plan.id} className="flex h-14 items-center gap-2 rounded-card bg-surface px-4">
                  <span className="text-trim text-body">
                    {day.toLowerCase()} {planTime}
                  </span>
                  <span className="text-trim text-caption">{plan.spotName}</span>
                </li>
              );
            })}
          </ul>
        </section>
      ) : null}
    </form>
  );
}

// «Запланировать»: белая кнопка с текстом в градиенте настроения.
function SubmitPlan({ disabled, gradientClass }: { disabled: boolean; gradientClass: string }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={disabled || pending}
      className="flex h-11 basis-50 items-center justify-center rounded-control bg-surface disabled:opacity-50"
    >
      <span className={cn("text-trim text-small", gradientClass, "text-gradient")}>
        {pending ? "Сохраняем…" : "Запланировать"}
      </span>
    </button>
  );
}
