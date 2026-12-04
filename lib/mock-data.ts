// Моковые данные до подключения базы (КТ-3).
export type PlanStatus = "planned" | "moved" | "cancelled" | "done";

export interface Spot {
  id: string;
  name: string;
  category: string;
  tags: string[];
}

export interface Plan {
  id: string;
  spotId: string;
  startsAt: string;
  goingAlone: boolean;
  status: PlanStatus;
}

export const currentUser = {
  name: "Лина",
  district: "Петроградская",
  weekInDistrict: 1,
};

export const spots: Spot[] = [
  {
    id: "skver-shevchenko",
    name: "Сквер Шевченко",
    category: "сквер",
    tags: ["тихо", "бесплатно", "7 мин", "открыто до 21:00"],
  },
  {
    id: "rynok-sytninsky",
    name: "Рынок на Сытнинской",
    category: "рынок",
    tags: ["людно", "до 400 ₽", "5 мин"],
  },
];

export const spotOfDay = spots[0];

export const nearestPlan: Plan = {
  id: "plan-1",
  spotId: "rynok-sytninsky",
  startsAt: "2026-12-05T19:00:00+03:00",
  goingAlone: true,
  status: "planned",
};

export function findSpot(id: string): Spot | undefined {
  return spots.find((spot) => spot.id === id);
}
