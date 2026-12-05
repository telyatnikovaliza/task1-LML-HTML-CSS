import Link from "next/link";
import { HeartIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import type { Spot, SpotArt } from "@/lib/mock-data";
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
        "flex min-h-80 flex-col justify-between rounded-container p-4",
        spotArtClass[spot.art],
      )}
    >
      <p className="self-start rounded-control bg-canvas px-3 py-1 text-caption">
        {label}
      </p>
      <div className="flex flex-col gap-3">
        <h2
          id={titleId}
          className="font-display text-display uppercase"
        >
          {spot.name}
        </h2>
        <p className="text-caption">{spot.tags.join(" / ")}</p>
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
