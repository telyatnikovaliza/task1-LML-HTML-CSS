import type { Plan, PlanStatus, Spot, SpotArt } from "@/lib/types";

// Строки таблиц, как их отдаёт Supabase.
export interface SpotRow {
  id: string;
  name: string;
  category: string;
  tags: string[] | null;
  opens_at: string;
  closes_at: string;
  price_rub: number;
  walk_minutes: number;
  features: string[] | null;
  art: string;
  photo_path: string | null;
  photo_alt: string | null;
}

export interface PlanRowData {
  id: string;
  spot_id: string;
  starts_at: string;
  goes_alone: boolean;
  is_private: boolean;
  status: string;
  review: string | null;
  spots: { name: string } | null;
}

// «21:00:00» из базы → «21:00».
const hhmm = (value: string) => value.slice(0, 5);

export function mapSpot(row: SpotRow): Spot {
  return {
    id: row.id,
    name: row.name,
    category: row.category,
    tags: row.tags ?? [],
    opensAt: hhmm(row.opens_at),
    closesAt: hhmm(row.closes_at),
    priceRub: row.price_rub,
    walkMinutes: row.walk_minutes,
    features: row.features ?? [],
    art: row.art as SpotArt,
    photo:
      row.photo_path && row.photo_alt ? { src: row.photo_path, alt: row.photo_alt } : undefined,
  };
}

export function mapPlan(row: PlanRowData): Plan {
  return {
    id: row.id,
    spotId: row.spot_id,
    spotName: row.spots?.name ?? "Спот",
    startsAt: row.starts_at,
    goesAlone: row.goes_alone,
    isPrivate: row.is_private,
    status: row.status as PlanStatus,
    review: row.review,
  };
}
