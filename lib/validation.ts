// Проверка форм — одна и та же в браузере (подсказки сразу) и в серверном действии.
// Последняя линия обороны — ограничения и триггер в базе (supabase/migrations).
import type { PlanStatus, SpotArt } from "@/lib/types";

export type FieldErrors = Partial<Record<string, string>>;

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;
const STATUSES: PlanStatus[] = ["planned", "moved", "cancelled", "done"];
const ARTS: SpotArt[] = ["park", "books", "market"];

// Время района — Москва, без перехода на летнее время: всегда +03:00.
export function moscowIso(date: string, time: string): string {
  return `${date}T${time}:00+03:00`;
}

export interface PlanInput {
  date: string;
  time: string;
  status?: string;
  review?: string;
}

export interface PlanCheck {
  errors: FieldErrors;
  startsAt?: string;
}

export function validatePlan(input: PlanInput, now: Date = new Date()): PlanCheck {
  const errors: FieldErrors = {};
  if (!DATE_RE.test(input.date)) errors.date = "Выбери день";
  if (!TIME_RE.test(input.time)) errors.time = "Укажи время в формате 18:30";
  if (input.status !== undefined && !STATUSES.includes(input.status as PlanStatus)) {
    errors.status = "Выбери статус из списка";
  }
  if (input.review !== undefined && input.review.length > 500) {
    errors.review = "Отзыв — не длиннее 500 знаков";
  }
  if (errors.date || errors.time) return { errors };
  const startsAt = moscowIso(input.date, input.time);
  const past = new Date(startsAt).getTime() <= now.getTime();
  const keepsPast = input.status === "done" || input.status === "cancelled";
  if (past && !keepsPast) errors.time = "Это время уже прошло — выбери позже";
  return { errors, startsAt };
}

export interface SpotInput {
  name: string;
  category: string;
  tags: string;
  opensAt: string;
  closesAt: string;
  priceRub: string;
  walkMinutes: string;
  features: string;
  art: string;
}

export interface SpotValues {
  name: string;
  category: string;
  tags: string[];
  opens_at: string;
  closes_at: string;
  price_rub: number;
  walk_minutes: number;
  features: string[];
  art: SpotArt;
}

export interface SpotCheck {
  errors: FieldErrors;
  values?: SpotValues;
}

function splitList(value: string): string[] {
  return value
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean)
    .slice(0, 8);
}

export function validateSpot(input: SpotInput): SpotCheck {
  const errors: FieldErrors = {};
  const name = input.name.trim();
  const category = input.category.trim();
  if (name.length < 2 || name.length > 60) errors.name = "Название — от 2 до 60 знаков";
  if (category.length < 2 || category.length > 30) errors.category = "Категория — от 2 до 30 знаков";
  if (!TIME_RE.test(input.opensAt)) errors.opensAt = "Укажи время открытия, например 09:00";
  if (!TIME_RE.test(input.closesAt)) errors.closesAt = "Укажи время закрытия, например 21:00";
  if (!errors.opensAt && !errors.closesAt && input.closesAt <= input.opensAt) {
    errors.closesAt = "Закрывается позже, чем открывается";
  }
  const price = Number(input.priceRub);
  if (input.priceRub.trim() === "" || !Number.isInteger(price) || price < 0 || price > 100000) {
    errors.priceRub = "Цена — целое число от 0 до 100 000";
  }
  const walk = Number(input.walkMinutes);
  if (!Number.isInteger(walk) || walk < 1 || walk > 120) {
    errors.walkMinutes = "Пешком — от 1 до 120 минут";
  }
  if (!ARTS.includes(input.art as SpotArt)) errors.art = "Выбери обложку из списка";
  if (Object.keys(errors).length > 0) return { errors };
  return {
    errors,
    values: {
      name,
      category,
      tags: splitList(input.tags),
      opens_at: input.opensAt,
      closes_at: input.closesAt,
      price_rub: price,
      walk_minutes: walk,
      features: splitList(input.features),
      art: input.art as SpotArt,
    },
  };
}

export interface AuthInput {
  email: string;
  password: string;
  displayName?: string;
}

export function validateAuth(input: AuthInput, mode: "signin" | "signup"): FieldErrors {
  const errors: FieldErrors = {};
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.email.trim())) errors.email = "Введи почту, например lina@mail.ru";
  if (input.password.length < 8) errors.password = "Пароль — не меньше 8 знаков";
  if (mode === "signup") {
    const name = (input.displayName ?? "").trim();
    if (name.length < 1 || name.length > 40) errors.displayName = "Как тебя зовут? До 40 знаков";
  }
  return errors;
}
