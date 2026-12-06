import Link from "next/link";
import { notFound } from "next/navigation";
import { ConfirmBackdrop } from "@/components/confirm-backdrop";
import { getPlan, getSpot, requireSession } from "@/lib/data";
import { formatPlanDay } from "@/lib/format";
import { goPhrase, reminderTime, weekdayAccusative } from "@/lib/plan-times";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const MONTH_SHORT = ["янв", "фев", "мар", "апр", "мая", "июн", "июл", "авг", "сен", "окт", "ноя", "дек"];

interface DonePageProps {
  params: Promise<{ id: string }>;
}

// «Подтверждение – после кнопки запланировать · кит» (Figma 48:2271):
// билет с днём и временем, следующие шаги и «Что дальше».
export default async function PlanDonePage({ params }: DonePageProps) {
  const { id } = await params;
  if (!UUID_RE.test(id)) notFound();
  const { supabase } = await requireSession();
  const plan = await getPlan(supabase, id);
  if (!plan.data) notFound();
  const spot = await getSpot(supabase, plan.data.spotId);

  const { day, time } = formatPlanDay(plan.data.startsAt);
  const local = new Date(new Date(plan.data.startsAt).getTime() + 3 * 3_600_000);
  const dateShort = `${local.getUTCDate()} ${MONTH_SHORT[local.getUTCMonth()]}`;
  const reminder = reminderTime(time);
  const walk = spot.data ? `${spot.data.category} / ${spot.data.walkMinutes} мин пешком` : "";

  return (
    <main className="relative mx-auto flex h-dvh max-h-260 min-h-160 max-w-md flex-col overflow-hidden px-4 pb-2 pt-6">
      <ConfirmBackdrop />
      <h1 className="relative text-trim mt-12 font-display text-display uppercase">
        Готово, ты идёшь {goPhrase(plan.data.spotName)}!
      </h1>

      {/* Билет — ровно по центру экрана по обеим осям (половина высоты 190 = 95 px вверх),
          «Что дальше» — на 32 px ниже билета. */}
      <div className="absolute inset-x-4 top-1/2 -mt-23.75">
        <article
          aria-label="Билет на поход"
          className="ticket flex h-47.5 items-center gap-2 rounded-container bg-canvas px-4"
        >
          <div className="flex w-20 shrink-0 flex-col gap-2">
            <span className="text-trim font-display text-display uppercase">{day}</span>
            <span className="text-trim text-body">{dateShort}</span>
            <span className="text-trim font-display text-display uppercase">{time}</span>
          </div>
          <span aria-hidden="true" className="w-7 shrink-0" />
          <div className="flex min-w-0 flex-1 flex-col gap-4">
            <div className="flex flex-col gap-2">
              <h2 className="text-trim text-heading">{plan.data.spotName}</h2>
              {walk ? <p className="text-trim text-caption text-secondary">{walk}</p> : null}
            </div>
            <ul className="flex flex-col gap-2">
              <li className="text-trim text-caption">напомню в {reminder}</li>
              <li className="text-trim text-caption">маршрут откроется в Картах</li>
              <li className="text-trim text-caption">в календаре на {weekdayAccusative(day)}</li>
            </ul>
          </div>
        </article>

        <section aria-labelledby="next-title" className="mt-8 flex flex-col gap-4 text-on-primary">
          <h2 id="next-title" className="text-trim text-body">
            Что дальше:
          </h2>
          <ol className="relative grid grid-cols-3">
            <span aria-hidden="true" className="absolute left-2.5 right-1/3 top-2.5 h-px bg-on-media-secondary" />
            {[
              { when: reminder, what: "напомню" },
              { when: time, what: "идёшь" },
              { when: "после", what: "спрошу, как было" },
            ].map((step) => (
              <li key={step.what} className="relative flex flex-col gap-2">
                <span aria-hidden="true" className="size-5 rounded-full bg-canvas" />
                <span className="text-trim text-small">{step.when}</span>
                <span className="text-trim text-caption text-on-media-secondary">{step.what}</span>
              </li>
            ))}
          </ol>
        </section>
      </div>

      <div className="relative mt-auto flex flex-col items-center gap-2 pt-10">
        <Link
          href="/plans"
          className="flex h-12 w-full items-center justify-center rounded-control border border-line bg-canvas"
        >
          <span className="text-trim text-small text-ink">Готово</span>
        </Link>
        <Link
          href={`/spots/${plan.data.spotId}`}
          className="flex h-10 items-center justify-center px-4"
        >
          <span className="text-trim text-small text-on-primary">Назад</span>
        </Link>
      </div>
    </main>
  );
}
