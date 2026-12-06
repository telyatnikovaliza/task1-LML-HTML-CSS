import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeftIcon } from "@/components/icons";
import { PlanDeleteForm, PlanEditForm } from "@/components/plan-forms";
import { ErrorMessage } from "@/components/screen-states";
import { getPlan, requireSession } from "@/lib/data";
import { friendlyDbError } from "@/lib/errors";
import { formatLongDate, nextDays, planDateIso, planTime, todayIso } from "@/lib/format";
import { PLAN_STATUS_LABEL } from "@/lib/types";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

interface PlanPageProps {
  params: Promise<{ id: string }>;
}

// Свой план: перенос, статус, отзыв и удаление. Чужой план RLS не отдаст — будет 404.
export default async function PlanPage({ params }: PlanPageProps) {
  const { id } = await params;
  if (!UUID_RE.test(id)) notFound();
  const { supabase } = await requireSession();
  const result = await getPlan(supabase, id);

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col gap-6 px-4 pb-16 pt-6">
      <Link
        href="/plans"
        aria-label="Назад в календарь"
        className="flex size-10 items-center justify-center rounded-full bg-surface"
      >
        <ArrowLeftIcon className="size-5" />
      </Link>
      {result.error ? (
        <ErrorMessage
          title="Не получилось открыть план"
          text={friendlyDbError(result.error).hint}
          retryHref={`/plans/${id}`}
        />
      ) : result.data ? (
        <>
          <header className="flex flex-col gap-2">
            <h1 className="font-display text-title uppercase">{result.data.spotName}</h1>
            <p className="text-caption text-secondary">
              {formatLongDate(planDateIso(result.data.startsAt))}, {planTime(result.data.startsAt)} /{" "}
              {PLAN_STATUS_LABEL[result.data.status]}
            </p>
          </header>
          <PlanEditForm
            plan={result.data}
            date={planDateIso(result.data.startsAt)}
            time={planTime(result.data.startsAt)}
            days={nextDays(todayIso())}
          />
          <PlanDeleteForm planId={result.data.id} />
        </>
      ) : (
        notFound()
      )}
    </main>
  );
}
