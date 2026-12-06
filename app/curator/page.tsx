import Link from "next/link";
import { BottomNav } from "@/components/bottom-nav";
import { Price } from "@/components/price";
import { ErrorMessage } from "@/components/screen-states";
import { SpotForm } from "@/components/spot-form";
import { Button } from "@/components/ui/button";
import { listSpots, requireSession, spotPlanCounts } from "@/lib/data";
import { friendlyDbError } from "@/lib/errors";

interface CuratorPageProps {
  searchParams: Promise<{ saved?: string }>;
}

const SAVED_TEXT: Record<string, string> = {
  created: "Спот добавлен — новички уже видят его",
  updated: "Спот обновлён",
  deleted: "Спот удалён",
};

// Раздел куратора: споты района и сколько планов на каждый — без имён и времени.
export default async function CuratorPage({ searchParams }: CuratorPageProps) {
  const { saved } = await searchParams;
  const { supabase, profile } = await requireSession();

  if (profile.role !== "curator") return <NotCurator />;

  const [spots, counts] = await Promise.all([listSpots(supabase), spotPlanCounts(supabase)]);
  const failed = spots.error ?? counts.error;

  return (
    <>
      <main className="mx-auto flex min-h-screen max-w-md flex-col gap-6 px-4 pb-32 pt-6">
        <header className="flex flex-col gap-2">
          <h1 className="text-trim text-title">Споты района</h1>
          <p className="text-trim text-caption text-tertiary">
            ты куратор: добавляешь и правишь споты, чужих планов не видишь
          </p>
        </header>

        {saved && SAVED_TEXT[saved] ? (
          <p role="status" className="rounded-card bg-surface p-4 text-caption">
            {SAVED_TEXT[saved]}
          </p>
        ) : null}

        {failed ? (
          <ErrorMessage
            title="Не получилось загрузить споты"
            text={friendlyDbError(failed).hint}
            retryHref="/curator"
          />
        ) : spots.data && spots.data.length > 0 ? (
          <ul className="flex flex-col gap-2">
            {spots.data.map((spot) => (
              <li key={spot.id}>
                <Link
                  href={`/curator/spots/${spot.id}`}
                  className="flex items-center justify-between gap-3 rounded-card bg-surface p-4"
                >
                  <span className="flex flex-col gap-2">
                    <span className="text-trim text-body">{spot.name}</span>
                    <span className="text-trim text-caption text-tertiary">
                      {spot.category} / {spot.opensAt}–{spot.closesAt} / <Price rub={spot.priceRub} />
                    </span>
                  </span>
                  <span className="text-trim shrink-0 text-caption text-secondary">
                    планов: {counts.data?.[spot.id] ?? 0}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="rounded-card border border-dashed border-line p-4 text-caption text-secondary">
            В районе ещё нет спотов — добавь первый ниже
          </p>
        )}

        <section aria-labelledby="new-spot" className="flex flex-col gap-4">
          <h2 id="new-spot" className="text-heading">
            Новый спот:
          </h2>
          <SpotForm />
        </section>
      </main>
      <BottomNav active="home" />
    </>
  );
}

function NotCurator() {
  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center gap-4 px-4">
      <section role="alert" className="flex flex-col items-start gap-4 rounded-container bg-surface p-6">
        <h1 className="font-display text-title uppercase">Это раздел куратора</h1>
        <p className="text-body text-secondary">
          Споты района добавляет и правит куратор. Тебе доступны споты на главной и свои планы.
        </p>
        <Button asChild>
          <Link href="/">На главную</Link>
        </Button>
      </section>
    </main>
  );
}
