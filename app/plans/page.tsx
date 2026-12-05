import Link from "next/link";
import { BottomNav } from "@/components/bottom-nav";
import {
  EmptyWeekHint,
  PrivatePlanToggle,
  TodayPlan,
  WeekStrip,
} from "@/components/calendar";
import { PlusIcon } from "@/components/icons";
import {
  ErrorMessage,
  LoadingAnnouncement,
  Skeleton,
} from "@/components/screen-states";
import {
  formatLongDate,
  formatPlanDay,
  planDateIso,
  weekOf,
} from "@/lib/format";
import {
  findSpot,
  MOCK_TODAY,
  plans as allPlans,
  todayFreeSlots,
} from "@/lib/mock-data";
import { parseScreenState } from "@/lib/screen-state";

interface PlansPageProps {
  searchParams: Promise<{ state?: string | string[] }>;
}

function plansLabel(count: number): string {
  if (count === 0) return "пока без планов";
  if (count === 1) return "1 план на неделе";
  if (count < 5) return `${count} плана на неделе`;
  return `${count} планов на неделе`;
}

const WEEKDAY_TITLES: Record<string, string> = {
  пн: "Понедельник",
  вт: "Вторник",
  ср: "Среда",
  чт: "Четверг",
  пт: "Пятница",
  сб: "Суббота",
  вс: "Воскресенье",
};

export default async function PlansPage({ searchParams }: PlansPageProps) {
  const state = parseScreenState((await searchParams).state);
  const plans = state === "empty" ? [] : allPlans;
  const week = weekOf(MOCK_TODAY);
  const today = week.find((day) => day.isToday);
  const todayPlans = plans.filter((plan) => planDateIso(plan.startsAt) === MOCK_TODAY);
  const laterPlans = plans.filter((plan) => planDateIso(plan.startsAt) > MOCK_TODAY);
  const highlight = todayPlans[0];
  const highlightSpot = highlight ? findSpot(highlight.spotId) : undefined;

  return (
    <>
      <main className="mx-auto flex min-h-screen max-w-md flex-col gap-4 px-4 pb-32 pt-6">
        {state === "loading" ? (
          <PlansLoading />
        ) : (
          <>
            <div className="flex flex-col gap-6">
              <header className="flex items-center justify-between gap-3">
                <div className="flex flex-col gap-2">
                  <h1 className="text-trim text-title">Календарь</h1>
                  <p className="text-trim text-caption text-tertiary">
                    {formatLongDate(MOCK_TODAY)} /{" "}
                    {state === "error" ? "нет связи" : plansLabel(plans.length)}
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
                days={week}
                planDays={plans.map((plan) => planDateIso(plan.startsAt))}
              />
            </div>

            {state === "error" ? (
              <ErrorMessage
                title="Не получилось загрузить планы"
                text="Проверь интернет и попробуй ещё раз."
                retryHref="/plans"
              />
            ) : plans.length === 0 ? (
              <EmptyWeekHint />
            ) : (
              <>
                {highlight && highlightSpot ? (
                  <TodayPlan
                    {...formatPlanDay(highlight.startsAt)}
                    spotName={highlightSpot.name}
                    spotHref={`/spots/${highlightSpot.id}`}
                  />
                ) : null}
                <div className="flex flex-col gap-6">
                  <PrivatePlanToggle />

                  <section aria-labelledby="today-title" className="flex flex-col gap-4">
                    <h2 id="today-title" className="text-trim text-heading">
                      {today ? WEEKDAY_TITLES[today.weekday] : ""}, {formatLongDate(MOCK_TODAY)}:
                    </h2>
                    <ul className="flex flex-col gap-2">
                      {todayPlans.map((plan) => {
                        const spot = findSpot(plan.spotId);
                        return (
                          <li
                            key={plan.id}
                            className="flex h-14 items-center gap-2 rounded-card bg-surface px-4"
                          >
                            <span className="text-trim text-body">{formatPlanDay(plan.startsAt).time}</span>
                            <span className="text-trim text-caption">{spot?.name} / запланировано</span>
                          </li>
                        );
                      })}
                      {todayFreeSlots.map((slot) => (
                        <li
                          key={slot.from}
                          className="flex h-14 items-center gap-2 rounded-card border border-line px-4"
                        >
                          <span className="text-trim text-body">
                            {slot.from} – {slot.to}
                          </span>
                          <span className="text-trim text-caption text-secondary">Свободно</span>
                        </li>
                      ))}
                    </ul>
                  </section>

                  {laterPlans.length > 0 ? (
                    <section aria-labelledby="later-title" className="flex flex-col gap-4">
                      <h2 id="later-title" className="text-trim text-heading">
                        Ещё на неделе:
                      </h2>
                      <ul className="flex flex-col gap-2">
                        {laterPlans.map((plan) => {
                          const spot = findSpot(plan.spotId);
                          const { day, time } = formatPlanDay(plan.startsAt);
                          return (
                            <li key={plan.id}>
                              <Link
                                href={`/spots/${plan.spotId}`}
                                className="flex h-14 items-center gap-2 rounded-card bg-surface px-4"
                              >
                                <span className="text-trim text-body">
                                  {day.toLowerCase()} {time}
                                </span>
                                <span className="text-trim text-caption">{spot?.name}</span>
                              </Link>
                            </li>
                          );
                        })}
                      </ul>
                    </section>
                  ) : null}
                </div>
              </>
            )}
          </>
        )}
      </main>
      <BottomNav active="plans" />
    </>
  );
}

function PlansLoading() {
  return (
    <>
      <LoadingAnnouncement label="Загружаем календарь…" />
      <div className="flex items-center justify-between">
        <div className="flex flex-col gap-2">
          <Skeleton className="h-6 w-36" />
          <Skeleton className="h-3 w-44" />
        </div>
        <Skeleton className="size-10 rounded-full" />
      </div>
      <div className="flex gap-1">
        {[0, 1, 2, 3, 4, 5, 6].map((index) => (
          <Skeleton key={index} className="h-17 flex-1 rounded-cell" />
        ))}
      </div>
      <Skeleton className="h-21 rounded-highlight" />
      <Skeleton className="h-18" />
      <Skeleton className="h-14" />
      <Skeleton className="h-14" />
    </>
  );
}
