import { BottomNav } from "@/components/bottom-nav";
import { BellIcon } from "@/components/icons";
import { PlanRow } from "@/components/plan-row";
import {
  ErrorMessage,
  LoadingAnnouncement,
  Skeleton,
} from "@/components/screen-states";
import { SpotCard } from "@/components/spot-card";
import { Button } from "@/components/ui/button";
import {
  circlePlans,
  currentUser,
  findSpot,
  nearestPlan,
  neighbours,
  spotOfDay,
} from "@/lib/mock-data";
import { parseScreenState, type ScreenState } from "@/lib/screen-state";

interface HomeProps {
  searchParams: Promise<{ state?: string | string[] }>;
}

export default async function Home({ searchParams }: HomeProps) {
  const state = parseScreenState((await searchParams).state);
  return (
    <>
      <main className="mx-auto flex min-h-screen max-w-md flex-col gap-6 px-4 pb-32 pt-6">
        {state === "loading" ? <HomeLoading /> : <HomeHeader />}
        <HomeContent state={state} />
      </main>
      <BottomNav active="home" />
    </>
  );
}

function HomeHeader() {
  return (
    <>
      <header className="flex items-center gap-3">
        <span
          aria-hidden="true"
          className="flex size-12 items-center justify-center rounded-full border-2 border-ink bg-surface text-heading"
        >
          {currentUser.name[0]}
        </span>
        <div className="flex-1 text-center">
          <p className="text-heading">{currentUser.district}</p>
          <p className="text-caption text-secondary">
            {currentUser.weekInDistrict}-я неделя в районе
          </p>
        </div>
        <button
          type="button"
          aria-disabled="true"
          aria-label="Уведомления — скоро"
          className="flex size-10 items-center justify-center rounded-full bg-surface"
        >
          <BellIcon className="size-5" />
        </button>
      </header>
      <h1 className="font-display text-title uppercase">
        <span className="block">Привет, {currentUser.name}!</span>{" "}
        <span className="block">Куда пойдём сегодня?</span>
      </h1>
    </>
  );
}

function HomeContent({ state }: { state: ScreenState }) {
  if (state === "loading") return null;
  if (state === "error") {
    return (
      <ErrorMessage
        title="Не получилось загрузить район"
        text="Проверь интернет и попробуй ещё раз."
        retryHref="/"
      />
    );
  }
  if (state === "empty") return <HomeEmpty />;
  return <HomeSuccess />;
}

function HomeSuccess() {
  const planSpot = findSpot(nearestPlan.spotId);
  return (
    <>
      <SpotCard spot={spotOfDay} />

      <section aria-labelledby="nearest-plan" className="flex flex-col gap-3">
        <h2 id="nearest-plan" className="text-heading">
          Ближайший план:
        </h2>
        {planSpot ? (
          <PlanRow
            spotName={planSpot.name}
            startsAt={nearestPlan.startsAt}
            goingAlone={nearestPlan.goingAlone}
          />
        ) : null}
      </section>

      <section aria-labelledby="on-the-way" className="flex flex-col gap-2">
        <h2 id="on-the-way" className="text-heading">
          Вам по пути:
        </h2>
        <p className="text-caption text-secondary">рядом с тобой и любят то же</p>
        <ul className="flex gap-2 overflow-x-auto">
          {neighbours.map((person) => (
            <li key={person.name} className="flex shrink-0 flex-col items-center gap-1">
              <span
                aria-hidden="true"
                className="flex size-13 items-center justify-center rounded-full bg-muted text-heading"
              >
                {person.name[0]}
              </span>
              <span className="text-trim text-caption">{person.name}</span>
              <span className="text-trim text-micro text-tertiary">{person.interest}</span>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="circle-plans" className="flex flex-col gap-3">
        <h2 id="circle-plans" className="text-heading">
          Планы твоих кружков
        </h2>
        <ul className="flex snap-x gap-3 overflow-x-auto">
          {circlePlans.map((plan) => (
            <li
              key={plan.id}
              className="flex w-64 shrink-0 snap-start flex-col gap-4 rounded-container bg-surface p-4"
            >
              <div className="flex gap-3">
                <span
                  aria-hidden="true"
                  className="flex size-10 shrink-0 items-center justify-center rounded-full bg-muted"
                >
                  {plan.author[0]}
                </span>
                <div>
                  <p className="text-small">{plan.title}</p>
                  <p className="text-caption text-tertiary">
                    {plan.when} / {plan.circle}
                  </p>
                </div>
              </div>
              <p className="text-small">{plan.note}</p>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}

function HomeEmpty() {
  return (
    <>
      <section className="flex min-h-72 flex-col justify-end gap-3 rounded-container bg-surface p-4">
        <h2 className="font-display text-display uppercase">
          Рядом пока тихо
        </h2>
        <p className="text-small text-secondary">
          Новички района только приходят. Начни со спота под себя — Хоуми
          подберёт.
        </p>
        <Button type="button" variant="light" aria-disabled="true" className="self-start">
          Спросить Хоуми
        </Button>
      </section>

      <section aria-labelledby="nearest-plan-empty" className="flex flex-col gap-3">
        <h2 id="nearest-plan-empty" className="text-heading">
          Ближайший план:
        </h2>
        <p className="rounded-card border border-dashed border-ink p-4 text-caption text-secondary">
          Пока нет планов — Хоуми предложит первый
        </p>
      </section>

      <section aria-labelledby="on-the-way-empty" className="flex flex-col gap-3">
        <div>
          <h2 id="on-the-way-empty" className="text-heading">
            Вам по пути:
          </h2>
          <p className="text-caption text-tertiary">
            появятся после первого спота
          </p>
        </div>
      </section>
    </>
  );
}

function HomeLoading() {
  return (
    <>
      <LoadingAnnouncement label="Загружаем район…" />
      <div className="flex items-center gap-3">
        <Skeleton className="size-12 rounded-full" />
        <div className="flex flex-1 flex-col items-center gap-2">
          <Skeleton className="h-5 w-32" />
          <Skeleton className="h-3 w-24" />
        </div>
        <Skeleton className="size-10 rounded-full" />
      </div>
      <Skeleton className="h-6 w-3/4" />
      <Skeleton className="h-80 rounded-container" />
      <Skeleton className="h-5 w-32" />
      <Skeleton className="h-16" />
      <div className="flex gap-3">
        {[0, 1, 2, 3].map((index) => (
          <Skeleton key={index} className="size-14 rounded-full" />
        ))}
      </div>
    </>
  );
}
