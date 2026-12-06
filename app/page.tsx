import Link from "next/link";
import { signOut } from "@/app/login/actions";
import { BottomNav } from "@/components/bottom-nav";
import { PlanRow } from "@/components/plan-row";
import { ErrorMessage } from "@/components/screen-states";
import { SpotCard } from "@/components/spot-card";
import { Button } from "@/components/ui/button";
import { listMyPlans, listSpots, requireSession } from "@/lib/data";
import { friendlyDbError } from "@/lib/errors";
import { todayIso } from "@/lib/format";
import { circlePlans, district, neighbours } from "@/lib/mock-data";
import type { Plan, Profile, Spot } from "@/lib/types";
import { readScreenState, SIMULATED_ERROR, type StateSearchParams } from "@/lib/screen-state";
import HomeLoading from "@/app/loading";

// Состояния для проверки: ?state=loading | empty | error (lib/screen-state.ts).
export default async function Home({ searchParams }: StateSearchParams) {
  const { supabase, profile } = await requireSession();
  const state = readScreenState((await searchParams).state);
  if (state === "loading") return <HomeLoading />;
  const today = todayIso();
  const [spots, plans] = await Promise.all([listSpots(supabase), listMyPlans(supabase, today)]);
  const failed = state === "error" ? SIMULATED_ERROR : (spots.error ?? plans.error);
  const spotList = state === "empty" ? [] : spots.data;

  return (
    <>
      <main className="mx-auto flex min-h-screen max-w-md flex-col gap-8 px-4 pb-32 pt-6">
        <HomeHeader profile={profile} />
        {failed ? (
          <ErrorMessage
            title="Не получилось загрузить район"
            text={friendlyDbError(failed).hint}
            retryHref="/"
          />
        ) : spotList && spotList.length > 0 ? (
          <HomeSuccess spots={spotList} plans={plans.data ?? []} today={today} />
        ) : (
          <HomeEmpty isCurator={profile.role === "curator"} />
        )}
      </main>
      <BottomNav active="home" />
    </>
  );
}

function HomeHeader({ profile }: { profile: Profile }) {
  const isCurator = profile.role === "curator";
  return (
    <>
      <header className="flex items-center gap-3">
        <span
          aria-hidden="true"
          className="flex size-12 items-center justify-center rounded-full border-2 border-ink bg-surface text-heading"
        >
          {profile.displayName[0]?.toUpperCase()}
        </span>
        <div className="flex-1 text-center">
          <p className="text-heading">{district.name}</p>
          <p className="text-caption text-secondary">
            {isCurator ? "куратор района" : `${district.weekInDistrict}-я неделя в районе`}
          </p>
        </div>
        <form action={signOut}>
          <Button type="submit" variant="surface" size="sm">
            Выйти
          </Button>
        </form>
      </header>
      <h1 className="font-display text-title uppercase">
        <span className="block">Привет, {profile.displayName}!</span>{" "}
        <span className="block">Куда пойдём сегодня?</span>
      </h1>
      {isCurator ? (
        <Button asChild variant="outline">
          <Link href="/curator">Споты района — добавить и изменить</Link>
        </Button>
      ) : null}
    </>
  );
}

// Спот дня меняется каждый день: номер дня по кругу списка спотов.
function spotOfDay(spots: Spot[], today: string): Spot {
  const day = Math.floor(Date.parse(`${today}T00:00:00Z`) / 86_400_000);
  return spots[day % spots.length];
}

function HomeSuccess({ spots, plans, today }: { spots: Spot[]; plans: Plan[]; today: string }) {
  const now = Date.now();
  const nearest = plans.find(
    (plan) => (plan.status === "planned" || plan.status === "moved") && Date.parse(plan.startsAt) >= now,
  );
  return (
    <>
      <SpotCard spot={spotOfDay(spots, today)} />

      <section aria-labelledby="nearest-plan" className="flex flex-col gap-3">
        <h2 id="nearest-plan" className="text-heading">
          Ближайший план:
        </h2>
        {nearest ? (
          <Link href={`/plans/${nearest.id}`} className="rounded-card">
            <PlanRow spotName={nearest.spotName} startsAt={nearest.startsAt} goingAlone={nearest.goesAlone} />
          </Link>
        ) : (
          <p className="rounded-card border border-dashed border-line p-4 text-caption text-secondary">
            Пока нет планов — открой спот дня и нажми «Запланировать»
          </p>
        )}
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

function HomeEmpty({ isCurator }: { isCurator: boolean }) {
  return (
    <section className="flex min-h-72 flex-col justify-end gap-3 rounded-container bg-surface p-4">
      <h2 className="font-display text-display uppercase">Рядом пока тихо</h2>
      <p className="text-small text-secondary">
        {isCurator
          ? "В районе ещё нет спотов. Добавь первый — новички увидят его на главной."
          : "Куратор района ещё не добавил споты. Загляни чуть позже."}
      </p>
      {isCurator ? (
        <Button asChild variant="light" className="self-start">
          <Link href="/curator">Добавить спот</Link>
        </Button>
      ) : null}
    </section>
  );
}
