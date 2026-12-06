// Типы данных Хоуми, как их видит интерфейс (строки базы переводит lib/data.ts).
export type UserRole = "newbie" | "curator";
export type PlanStatus = "planned" | "moved" | "cancelled" | "done";
export type SpotArt = "park" | "books" | "market";

export interface Profile {
  id: string;
  displayName: string;
  role: UserRole;
}

export interface SpotPhoto {
  src: string;
  alt: string;
}

export interface Spot {
  id: string;
  name: string;
  category: string;
  tags: string[];
  opensAt: string;
  closesAt: string;
  priceRub: number;
  walkMinutes: number;
  features: string[];
  art: SpotArt;
  photo?: SpotPhoto;
}

export interface Plan {
  id: string;
  spotId: string;
  spotName: string;
  startsAt: string;
  goesAlone: boolean;
  isPrivate: boolean;
  status: PlanStatus;
  review: string | null;
}

export const PLAN_STATUS_LABEL: Record<PlanStatus, string> = {
  planned: "запланировано",
  moved: "перенесено",
  cancelled: "отменено",
  done: "была",
};

// «0 ₽» для бесплатных, иначе «до 400 ₽».
export function formatPrice(priceRub: number): string {
  return priceRub === 0 ? "0 ₽" : `до ${priceRub} ₽`;
}

// Подпись под названием спота: свои теги + цена, путь и часы.
export function spotSummary(spot: Spot): string[] {
  return [
    ...spot.tags,
    spot.priceRub === 0 ? "бесплатно" : formatPrice(spot.priceRub),
    `${spot.walkMinutes} мин`,
    `открыто до ${spot.closesAt}`,
  ].filter((item, index, all) => all.indexOf(item) === index);
}
