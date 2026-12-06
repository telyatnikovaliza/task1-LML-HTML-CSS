import Link from "next/link";
import type { ReactNode } from "react";
import { Price } from "@/components/price";
import { notFound } from "next/navigation";
import { ArrowLeftIcon, HeartIcon } from "@/components/icons";
import { ErrorMessage } from "@/components/screen-states";
import { SpotActions } from "@/components/spot-actions";
import { spotArtClass } from "@/components/spot-card";
import { SpotPhoto } from "@/components/spot-photo";
import { getSpot, requireSession } from "@/lib/data";
import { friendlyDbError } from "@/lib/errors";
import { spotReviews } from "@/lib/mock-data";
import { type Spot } from "@/lib/types";
import { cn } from "@/lib/utils";
import { readScreenState, SIMULATED_ERROR } from "@/lib/screen-state";
import SpotLoading from "@/app/spots/[id]/loading";

interface SpotPageProps {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ state?: string | string[] }>;
}

// Карточка спота по макету «Карточка спота библиотеки» (Figma 58:2031 / 26:1051).
// Состояния для проверки: ?state=loading | empty | error (lib/screen-state.ts).
// «Пусто» у спота — нет отзывов новичков: сам спот без данных не открывается.
export default async function SpotPage({ params, searchParams }: SpotPageProps) {
  const { id } = await params;
  const { supabase } = await requireSession();
  const state = readScreenState((await searchParams).state);
  if (state === "loading") return <SpotLoading />;
  const loaded = await getSpot(supabase, id);
  const spot = state === "error" ? { data: null, error: SIMULATED_ERROR } : loaded;

  if (spot.error) {
    return (
      <main className="mx-auto flex min-h-screen max-w-md flex-col gap-6 px-4 py-6">
        <BackLink />
        <ErrorMessage
          title="Не получилось открыть спот"
          text={friendlyDbError(spot.error).hint}
          retryHref={`/spots/${id}`}
        />
      </main>
    );
  }
  if (!spot.data) notFound();

  const data = spot.data;
  const reviews = state === "empty" ? [] : (spotReviews[data.id] ?? []);
  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col pb-32">
      <SpotHero spot={data} />
      <div className="flex flex-col gap-6 px-4 pt-4">
        <ul className="grid grid-cols-3 gap-2">
          <InfoTile value={`до ${data.closesAt}`} label="открыто" />
          <InfoTile value={<Price rub={data.priceRub} />} label="вход" />
          <InfoTile value={`${data.walkMinutes} мин`} label="пешком" />
        </ul>

        <section aria-labelledby="reviews" className="flex flex-col gap-4">
          <h2 id="reviews" className="text-trim text-heading">
            Новички говорят:
          </h2>
          <div className="flex flex-col gap-3">
            {reviews.length > 0 ? (
              <ul className="flex flex-col gap-2">
                {reviews.map((review) => (
                  <li key={review.text} className="flex items-center gap-1">
                    <span
                      aria-hidden="true"
                      className="flex size-8 shrink-0 items-center justify-center rounded-full bg-muted text-micro"
                    >
                      {review.author[0]}
                    </span>
                    <span className="flex flex-col gap-1">
                      <span className="text-trim text-caption">«{review.text}»</span>
                      <span className="text-trim text-micro text-tertiary">
                        {review.author} / {review.since}
                      </span>
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="rounded-card border border-dashed border-line p-4 text-caption text-secondary">
                Отзывов пока нет — после похода Хоуми спросит, как было
              </p>
            )}
            {data.features.length > 0 ? (
              <ul aria-label="Особенности" className="flex flex-wrap gap-2">
                {data.features.map((feature) => (
                  <li key={feature} className="flex items-center rounded-control border border-line px-3 py-2">
                    <span className="text-trim text-caption">{feature}</span>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
        </section>
      </div>
      <SpotActions spotId={data.id} />
    </main>
  );
}

function BackLink() {
  return (
    <Link
      href="/"
      aria-label="Назад на главную"
      className="flex size-10 items-center justify-center rounded-full bg-surface text-ink"
    >
      <ArrowLeftIcon className="size-6" />
    </Link>
  );
}

function SpotHero({ spot }: { spot: Spot }) {
  return (
    <header
      className={cn(
        "relative isolate flex h-100 flex-col justify-between overflow-hidden px-4 pb-4 pt-4",
        spot.photo ? "bg-primary text-on-primary" : spotArtClass[spot.art],
      )}
    >
      {spot.photo ? (
        <SpotPhoto photo={spot.photo} priority shade="none" sizes="(max-width: 448px) 100vw, 448px" />
      ) : null}
      <div className="relative flex items-center justify-between">
        <BackLink />
        <button
          type="button"
          aria-label={`Сохранить ${spot.name}`}
          className="flex size-10 items-center justify-center rounded-full bg-surface text-ink"
        >
          <HeartIcon className="size-6" />
        </button>
      </div>
      <div className="relative flex flex-col items-start gap-4">
        <p className="flex items-center rounded-control bg-surface px-3 py-2 text-ink">
          <span className="text-trim text-caption">{spot.category}</span>
        </p>
        <h1 className="text-trim font-display text-display uppercase">{spot.name}</h1>
      </div>
    </header>
  );
}

function InfoTile({ value, label }: { value: ReactNode; label: string }) {
  return (
    <li className="flex h-16 flex-col justify-center gap-2 rounded-card bg-surface px-4">
      <span className="text-trim text-body">{value}</span>
      <span className="text-trim text-caption text-secondary">{label}</span>
    </li>
  );
}
