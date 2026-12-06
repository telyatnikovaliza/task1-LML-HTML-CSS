// Правила нового плана — те же, что проверяет база (validate_plan), чтобы экран
// заранее объяснял, почему день недоступен, а не ждал ошибки от сервера.
import { calendarWeeks, formatPlanDay, planDateIso, type WeekDay } from "@/lib/format";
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

// Дни полоски нового плана: эта неделя пн–вс и соседние (свайпом назад и вперёд);
// прошедшие дни неактивны. Раньше была только эта неделя — в воскресенье вечером
// не оставалось ни одного дня (BUG-1).
export function composerDays(today: string): WeekDay[] {
  return calendarWeeks(today);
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
