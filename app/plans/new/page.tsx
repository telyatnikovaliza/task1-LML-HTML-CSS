import Link from "next/link";
import { redirect } from "next/navigation";
import { BottomNav } from "@/components/bottom-nav";
import { PlusIcon } from "@/components/icons";
import { PlanComposer } from "@/components/plan-composer";
import { ErrorMessage } from "@/components/screen-states";
import { getSpot, listMyPlans, requireSession } from "@/lib/data";
import { friendlyDbError } from "@/lib/errors";
import { formatLongDate, planDateIso, todayIso } from "@/lib/format";
import { composerDays } from "@/lib/plan-rules";

interface NewPlanPageProps {
  searchParams: Promise<{ spot?: string }>;
}

function plansLabel(count: number): string {
  if (count === 0) return "пока без планов";
  if (count === 1) return "1 план на неделе";
  if (count < 5) return `${count} плана на неделе`;
  return `${count} планов на неделе`;
}

// «Календарь – новый план»: сюда ведёт «Запланировать» с карточки спота.
export default async function NewPlanPage({ searchParams }: NewPlanPageProps) {
  const { spot: spotId } = await searchParams;
  if (!spotId) redirect("/");
  const { supabase } = await requireSession();
  const today = todayIso();
  const week = composerDays(today);
  const [spot, plans] = await Promise.all([getSpot(supabase, spotId), listMyPlans(supabase, week[0].iso)]);
  if (!spot.error && !spot.data) redirect("/");

  const weekPlans = (plans.data ?? []).filter((plan) => planDateIso(plan.startsAt) <= week[6].iso);
  const active = weekPlans.filter((plan) => plan.status === "planned" || plan.status === "moved");
  const failed = spot.error ?? plans.error;

  return (
    <>
      <main className="mx-auto flex min-h-screen max-w-md flex-col gap-6 px-4 pb-32 pt-6">
        <header className="flex items-center justify-between gap-3">
          <div className="flex flex-col gap-2">
            <h1 className="text-trim text-title">Календарь</h1>
            <p className="text-trim text-caption text-tertiary">
              {formatLongDate(today)} / {plansLabel(active.length)}
            </p>
          </div>
          <Link
            href="/"
            aria-label="Выбрать другой спот на главной"
            className="flex size-10 items-center justify-center rounded-full bg-surface"
          >
            <PlusIcon className="size-6" />
          </Link>
        </header>
        {failed || !spot.data ? (
          <ErrorMessage
            title="Не получилось открыть новый план"
            text={friendlyDbError(failed).hint}
            retryHref={`/plans/new?spot=${spotId}`}
          />
        ) : (
          <PlanComposer
            spot={{
              id: spot.data.id,
              name: spot.data.name,
              opensAt: spot.data.opensAt,
              closesAt: spot.data.closesAt,
            }}
            week={week}
            today={today}
            plans={weekPlans}
          />
        )}
      </main>
      <BottomNav active="plans" />
    </>
  );
}
