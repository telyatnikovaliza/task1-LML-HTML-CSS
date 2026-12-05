import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeftIcon, HeartIcon } from "@/components/icons";
import {
  ErrorMessage,
  LoadingAnnouncement,
  Skeleton,
} from "@/components/screen-states";
import { spotArtClass } from "@/components/spot-card";
import { SpotPhoto } from "@/components/spot-photo";
import { Button } from "@/components/ui/button";
import { findSpot, type Spot } from "@/lib/mock-data";
import { parseScreenState } from "@/lib/screen-state";
import { cn } from "@/lib/utils";

interface SpotPageProps {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ state?: string | string[] }>;
}

export default async function SpotPage({ params, searchParams }: SpotPageProps) {
  const { id } = await params;
  const state = parseScreenState((await searchParams).state);
  const spot = findSpot(id);
  if (!spot) notFound();

  if (state === "loading") return <SpotLoading />;
  if (state === "error") {
    return (
      <main className="mx-auto flex min-h-screen max-w-md flex-col gap-6 px-4 py-6">
        <BackLink />
        <ErrorMessage
          title="Не получилось открыть спот"
          text="Проверь интернет и попробуй ещё раз."
          retryHref={`/spots/${spot.id}`}
        />
      </main>
    );
  }

  const reviews = state === "empty" ? [] : spot.reviews;
  return (
    <>
      <main className="mx-auto flex min-h-screen max-w-md flex-col pb-32">
        <SpotHero spot={spot} />
        <div className="flex flex-col gap-6 px-4 pt-4">
          <ul className="grid grid-cols-3 gap-2">
            <InfoTile value={`до ${spot.openUntil}`} label="открыто" />
            <InfoTile value={spot.price} label="вход" />
            <InfoTile value={`${spot.walkMinutes} мин`} label="пешком" />
          </ul>

          <section aria-labelledby="reviews" className="flex flex-col gap-3">
            <h2 id="reviews" className="text-heading">
              Новички говорят:
            </h2>
            {reviews.length > 0 ? (
              <ul className="flex flex-col gap-3">
                {reviews.map((review) => (
                  <li key={review.text} className="flex gap-3">
                    <span
                      aria-hidden="true"
                      className="flex size-8 shrink-0 items-center justify-center rounded-full bg-muted text-caption"
                    >
                      {review.author[0]}
                    </span>
                    <div>
                      <p className="text-small">«{review.text}»</p>
                      <p className="text-caption text-tertiary">
                        {review.author} / {review.since}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="rounded-card border border-dashed border-line p-4 text-caption text-secondary">
                Отзывов пока нет — после похода Хоуми спросит, как было
              </p>
            )}
            <ul aria-label="Особенности" className="flex flex-wrap gap-2">
              {spot.features.map((feature) => (
                <li
                  key={feature}
                  className="rounded-control border border-line px-3 py-1 text-small"
                >
                  {feature}
                </li>
              ))}
            </ul>
          </section>
        </div>
      </main>
      <div className="fixed inset-x-0 bottom-0 bg-canvas/90 backdrop-blur">
        <div className="mx-auto flex max-w-md gap-2 px-4 pb-6 pt-3">
          <Button type="button" variant="surface" aria-disabled="true" className="flex-1">
            Как дойти
          </Button>
          <Button type="button" aria-disabled="true" className="flex-[2]">
            Запланировать
          </Button>
        </div>
      </div>
    </>
  );
}

function BackLink() {
  return (
    <Link
      href="/"
      aria-label="Назад на главную"
      className="flex size-10 items-center justify-center rounded-full bg-canvas"
    >
      <ArrowLeftIcon className="size-5" />
    </Link>
  );
}

function SpotHero({ spot }: { spot: Spot }) {
  return (
    <header
      className={cn(
        "relative isolate flex min-h-96 flex-col justify-between overflow-hidden p-4",
        spot.photo ? "text-on-primary" : spotArtClass[spot.art],
      )}
    >
      {spot.photo ? (
        <SpotPhoto photo={spot.photo} priority sizes="(max-width: 448px) 100vw, 448px" />
      ) : null}
      <div className="relative flex items-center justify-between text-ink">
        <BackLink />
        <button
          type="button"
          aria-label={`Сохранить ${spot.name}`}
          className="flex size-10 items-center justify-center rounded-full bg-canvas"
        >
          <HeartIcon className="size-5" />
        </button>
      </div>
      <div className="relative flex flex-col items-start gap-3">
        <p className="rounded-control bg-canvas px-3 py-1 text-caption text-ink">
          {spot.category}
        </p>
        <h1 className="font-display text-display uppercase">{spot.name}</h1>
      </div>
    </header>
  );
}

function InfoTile({ value, label }: { value: string; label: string }) {
  return (
    <li className="flex flex-col gap-1 rounded-card bg-surface p-3">
      <span className="text-body">{value}</span>
      <span className="text-caption text-tertiary">{label}</span>
    </li>
  );
}

function SpotLoading() {
  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col gap-6 pb-32">
      <LoadingAnnouncement label="Загружаем спот…" />
      <Skeleton className="h-96 rounded-none" />
      <div className="flex flex-col gap-6 px-4">
        <div className="grid grid-cols-3 gap-2">
          {[0, 1, 2].map((index) => (
            <Skeleton key={index} className="h-16" />
          ))}
        </div>
        <Skeleton className="h-5 w-40" />
        <Skeleton className="h-12" />
        <Skeleton className="h-12" />
      </div>
    </main>
  );
}
