import Link from "next/link";
import { BottomNav } from "@/components/bottom-nav";
import { EmptyWeekHint, TodayPlan, WeekStrip } from "@/components/calendar";
import { PlusIcon } from "@/components/icons";
import { EmptyRow, FreeRow } from "@/components/day-rows";
import { ErrorMessage } from "@/components/screen-states";
import { listMyPlans, requireSession } from "@/lib/data";
import { friendlyDbError } from "@/lib/errors";
import { calendarWeeks, formatLongDate, formatPlanDay, planDateIso, todayIso, weekOf } from "@/lib/format";
import { freeWindows, type FreeWindow } from "@/lib/plan-times";
import { PLAN_STATUS_LABEL, type Plan } from "@/lib/types";
import { readScreenState, SIMULATED_ERROR, type StateSearchParams } from "@/lib/screen-state";
import PlansLoading from "@/app/plans/loading";


const WEEKDAY_TITLES: Record<string, string> = {
  пн: "Понедельник",
  вт: "Вторник",
  ср: "Среда",
  чт: "Четверг",
  пт: "Пятница",
  сб: "Суббота",
  вс: "Воскресенье",
};

function plansLabel(count: number): string {
  if (count === 0) return "пока без планов";
  if (count === 1) return "1 план на неделе";
  if (count < 5) return `${count} плана на неделе`;
  return `${count} планов на неделе`;
}

const isActive = (plan: Plan) => plan.status === "planned" || plan.status === "moved";

// Состояния для проверки: ?state=loading | empty | error (lib/screen-state.ts).
export default async function PlansPage({ searchParams }: StateSearchParams) {
  const { supabase } = await requireSession();
  const state = readScreenState((await searchParams).state);
  if (state === "loading") return <PlansLoading />;
  const today = todayIso();
  const week = weekOf(today);
  const weekStart = week[0].iso;
  const weekEnd = week[6].iso;
  // Полоска листается на четыре недели назад и вперёд: точки нужны и там.
  const stripDays = calendarWeeks(today);
  const loaded = await listMyPlans(supabase, stripDays[0].iso);
  const result = {
    error: state === "error" ? SIMULATED_ERROR : loaded.error,
    data: state === "empty" ? [] : loaded.data,
  };
  const allPlans = result.data ?? [];
  const plans = allPlans.filter((plan) => planDateIso(plan.startsAt) >= weekStart);
  const weekPlans = plans.filter((plan) => planDateIso(plan.startsAt) <= weekEnd);
  const todayPlans = plans.filter((plan) => planDateIso(plan.startsAt) === today);
  // «Ещё на неделе» — планы после сегодня, но в пределах этой недели.
  const laterPlans = weekPlans.filter((plan) => planDateIso(plan.startsAt) > today);
  const free = freeWindows(
    today,
    todayPlans.filter(isActive).map((plan) => formatPlanDay(plan.startsAt).time),
  )[0];
  const highlight = todayPlans.find(isActive);
  const todayDay = week.find((day) => day.isToday);

  return (
    <>
      <main className="mx-auto flex min-h-screen max-w-md flex-col gap-4 px-4 pb-32 pt-6">
        <div className="flex flex-col gap-6">
          <header className="flex items-center justify-between gap-3">
            <div className="flex flex-col gap-2">
              <h1 className="text-trim text-title">Календарь</h1>
              <p className="text-trim text-caption text-tertiary">
                {formatLongDate(today)} /{" "}
                {result.error ? "нет связи" : plansLabel(weekPlans.filter(isActive).length)}
              </p>
            </div>
            <Link
              href="/"
              aria-label="Новый план — выбрать спот на главной"
              className="flex size-10 items-center justify-center rounded-full bg-surface"
            >
              <PlusIcon className="size-6" />
            </Link>
          </header>
          <WeekStrip
            days={stripDays}
            planDays={allPlans.filter(isActive).map((plan) => planDateIso(plan.startsAt))}
          />
        </div>

        {result.error ? (
          <ErrorMessage
            title="Не получилось загрузить планы"
            text={friendlyDbError(result.error).hint}
            retryHref="/plans"
          />
        ) : plans.length === 0 ? (
          <EmptyWeekHint />
        ) : (
          <>
            {highlight ? (
              <TodayPlan
                {...formatPlanDay(highlight.startsAt)}
                spotName={highlight.spotName}
                spotHref={`/plans/${highlight.id}`}
              />
            ) : null}
            <div className="flex flex-col gap-6">
              <PlanList
                id="today-title"
                title={`${todayDay ? WEEKDAY_TITLES[todayDay.weekday] : "Сегодня"}, ${formatLongDate(today)}:`}
                plans={todayPlans}
                empty="Весь день"
                emptyHint="Свободно"
                free={free}
                withDay={false}
              />
              <PlanList
                id="later-title"
                title="Ещё на неделе:"
                plans={laterPlans}
                empty="Планов нет"
                emptyHint="выбери спот на главной"
                withDay
              />
            </div>
          </>
        )}
      </main>
      <BottomNav active="plans" />
    </>
  );
}

interface PlanListProps {
  id: string;
  title: string;
  plans: Plan[];
  empty: string;
  emptyHint?: string;
  free?: FreeWindow;
  withDay: boolean;
}

function PlanList({ id, title, plans, empty, emptyHint, free, withDay }: PlanListProps) {
  return (
    <section aria-labelledby={id} className="flex flex-col gap-4">
      <h2 id={id} className="text-trim text-heading">
        {title}
      </h2>
      {plans.length === 0 ? (
        <ul className="flex flex-col gap-2">
          {free ? <FreeRow window={free} /> : <EmptyRow text={empty} hint={emptyHint} />}
        </ul>
      ) : (
        <ul className="flex flex-col gap-2">
          {plans.map((plan) => {
            const { day, time } = formatPlanDay(plan.startsAt);
            return (
              <li key={plan.id}>
                <Link
                  href={`/plans/${plan.id}`}
                  className="flex h-14 items-center gap-2 rounded-card bg-surface px-4"
                >
                  <span className="text-trim text-body">
                    {withDay ? `${day.toLowerCase()} ${time}` : time}
                  </span>
                  <span className="text-trim text-caption">
                    {plan.spotName} / {PLAN_STATUS_LABEL[plan.status]}
                  </span>
                </Link>
              </li>
            );
          })}
          {free ? <FreeRow window={free} /> : null}
        </ul>
      )}
    </section>
  );
}
