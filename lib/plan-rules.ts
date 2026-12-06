// Правила нового плана — те же, что проверяет база (validate_plan), чтобы экран
// заранее объяснял, почему день недоступен, а не ждал ошибки от сервера.
import { formatPlanDay, planDateIso, type WeekDay } from "@/lib/format";
import { wheelTimes } from "@/lib/plan-times";
import type { Plan } from "@/lib/types";

export interface PlanSpot {
  id: string;
  name: string;
  opensAt: string;
  closesAt: string;
}

// «Сквер Шевченко» → «сквер Шевченко»: строчная только первая буква.
const lowerFirst = (text: string) => text.charAt(0).toLowerCase() + text.slice(1);

export const isActivePlan = (plan: Plan) => plan.status === "planned" || plan.status === "moved";

const DAY_MS = 86_400_000;
const WEEKDAYS = ["вс", "пн", "вт", "ср", "чт", "пт", "сб"];

// Дни, из которых выбирают день нового плана: сегодня и ещё шесть вперёд.
// Не календарная неделя: в воскресенье вечером иначе не осталось бы ни одного дня (BUG-1).
export function composerDays(today: string): WeekDay[] {
  const start = Date.parse(`${today}T00:00:00Z`);
  return Array.from({ length: 7 }, (_, index) => {
    const current = new Date(start + index * DAY_MS);
    const iso = current.toISOString().slice(0, 10);
    return { iso, weekday: WEEKDAYS[current.getUTCDay()], day: current.getUTCDate(), isToday: index === 0 };
  });
}

// Почему в этот день нельзя запланировать спот, или null, если можно.
export function blockedReason(
  spot: PlanSpot,
  plans: Plan[],
  iso: string,
  now: Date = new Date(),
): string | null {
  const onDay = plans.filter(isActivePlan).filter((plan) => planDateIso(plan.startsAt) === iso);
  const same = onDay.find((plan) => plan.spotId === spot.id);
  if (same) {
    return `${spot.name} уже в планах на этот день — в ${formatPlanDay(same.startsAt).time}. Выбери другой день.`;
  }
  if (onDay.length >= 3) return "На этот день уже три плана — Хоуми бережёт силы. Выбери другой день.";
  if (wheelTimes(spot.opensAt, spot.closesAt, iso, now).length === 0) {
    return `В этот день ${lowerFirst(spot.name)} уже закрыт — выбери другой день.`;
  }
  return null;
}

// Первый день, на который спот можно запланировать, или null, если такого дня нет.
export function firstOpenDay(
  spot: PlanSpot,
  days: WeekDay[],
  today: string,
  plans: Plan[],
  now: Date = new Date(),
): string | null {
  return days.find((day) => day.iso >= today && blockedReason(spot, plans, day.iso, now) === null)?.iso ?? null;
}
