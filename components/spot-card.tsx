import Link from "next/link";
import { HeartIcon } from "@/components/icons";
import { SpotPhoto } from "@/components/spot-photo";
import { Button } from "@/components/ui/button";
import type { Spot, SpotArt } from "@/lib/types";
import { spotSummary } from "@/lib/types";
import { cn } from "@/lib/utils";

export const spotArtClass: Record<SpotArt, string> = {
  park: "bg-art-park",
  books: "bg-art-books",
  market: "bg-art-market",
};

export interface SpotCardProps {
  spot: Spot;
  label?: string;
}

// Карточка «Спот дня» на главной.
export function SpotCard({ spot, label = "Спот дня" }: SpotCardProps) {
  const titleId = `spot-${spot.id}`;
  return (
    <article
      aria-labelledby={titleId}
      className={cn(
        "relative isolate flex min-h-80 flex-col justify-between overflow-hidden rounded-container p-4",
        spot.photo ? "text-on-primary" : spotArtClass[spot.art],
      )}
    >
      {spot.photo ? (
        <SpotPhoto photo={spot.photo} priority sizes="(max-width: 448px) 100vw, 448px" />
      ) : null}
      <p className="relative self-start rounded-control bg-canvas px-3 py-1 text-caption text-ink">
        {label}
      </p>
      <div className="relative flex flex-col gap-3">
        <h2
          id={titleId}
          className="font-display text-display uppercase"
        >
          {spot.name}
        </h2>
        <p className="text-caption">{spotSummary(spot).join(" / ")}</p>
        <div className="flex gap-2">
          <Button asChild variant="light">
            <Link href={`/spots/${spot.id}`}>Запланировать</Link>
          </Button>
          <Button
            type="button"
            variant="light"
            size="icon"
            aria-label={`Сохранить ${spot.name}`}
          >
            <HeartIcon className="size-5" />
          </Button>
        </div>
      </div>
    </article>
  );
}
