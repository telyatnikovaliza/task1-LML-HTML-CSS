import { Button } from "@/components/ui/button";
import type { Spot } from "@/lib/mock-data";

export interface SpotCardProps {
  spot: Spot;
  label?: string;
}

export function SpotCard({ spot, label = "Спот дня" }: SpotCardProps) {
  const titleId = `spot-${spot.id}`;
  return (
    <article
      aria-labelledby={titleId}
      className="rounded-card bg-muted p-5 shadow-card"
    >
      <p className="text-caption text-secondary">{label}</p>
      <h2
        id={titleId}
        className="mt-16 text-display font-semibold uppercase leading-none"
      >
        {spot.name}
      </h2>
      <p className="mt-2 text-caption">{spot.tags.join(" / ")}</p>
      <div className="mt-4 flex gap-2">
        <Button type="button" variant="outline">
          Запланировать
        </Button>
        <Button
          type="button"
          variant="outline"
          aria-label={`Сохранить ${spot.name}`}
        >
          ♡
        </Button>
      </div>
    </article>
  );
}
