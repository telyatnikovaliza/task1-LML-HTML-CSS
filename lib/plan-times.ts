// Время для нового плана: колесо «своё время» и два чипса-подсказки.
import { formatPlanDay, todayIso } from "@/lib/format";

const STEP = 30;
// Сколько минут минимум до похода, если план на сегодня.
const LEAD = 15;
// Чипсы-подсказки: сначала эти часы (как в макете 16:00 и 11:00), если спот открыт.
const PREFERRED = ["16:00", "11:00", "19:00", "13:00", "18:00", "10:00", "20:00"];

const toMinutes = (time: string) => {
  const [hours, minutes] = time.split(":").map(Number);
  return hours * 60 + minutes;
};
const toTime = (minutes: number) =>
  `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;

// Все времена с шагом 30 минут, пока спот открыт; на сегодня — только позже, чем сейчас.
export function wheelTimes(opensAt: string, closesAt: string, dateIso: string, now: Date = new Date()): string[] {
  const today = todayIso(now);
  if (dateIso < today) return [];
  const start = Math.ceil(toMinutes(opensAt) / STEP) * STEP;
  const end = toMinutes(closesAt);
  const nowMinutes = toMinutes(formatPlanDay(now.toISOString()).time);
  const times: string[] = [];
  for (let minutes = start; minutes < end; minutes += STEP) {
    if (dateIso === today && minutes < nowMinutes + LEAD) continue;
    times.push(toTime(minutes));
  }
  return times;
}

// Два чипса: любимые часы Хоуми, а если спот в них закрыт — ближайшие целые часы.
export function suggestedTimes(available: string[]): string[] {
  const picks = PREFERRED.filter((time) => available.includes(time)).slice(0, 2);
  for (const time of available) {
    if (picks.length >= 2) break;
    if (time.endsWith(":00") && !picks.includes(time)) picks.push(time);
  }
  return picks;
}

// Свободные окна дня для календаря: с 10:00 до 22:00, план занимает час.
// Сегодня окно начинается не раньше, чем сейчас (с округлением вверх до 30 минут).
const DAY_FROM = 10 * 60;
const DAY_TO = 22 * 60;
const PLAN_LENGTH = 60;

export interface FreeWindow {
  from: string;
  to: string;
}

export function freeWindows(dateIso: string, planTimes: string[], now: Date = new Date()): FreeWindow[] {
  const today = todayIso(now);
  if (dateIso < today) return [];
  let start = DAY_FROM;
  if (dateIso === today) {
    const nowMinutes = toMinutes(formatPlanDay(now.toISOString()).time);
    start = Math.max(start, Math.ceil(nowMinutes / STEP) * STEP);
  }
  const busy = planTimes.map(toMinutes).sort((a, b) => a - b);
  const windows: FreeWindow[] = [];
  let cursor = start;
  for (const begin of busy) {
    if (begin - cursor >= PLAN_LENGTH) windows.push({ from: toTime(cursor), to: toTime(begin) });
    cursor = Math.max(cursor, begin + PLAN_LENGTH);
  }
  if (DAY_TO - cursor >= PLAN_LENGTH) windows.push({ from: toTime(cursor), to: toTime(DAY_TO) });
  return windows;
}

// «Готово, ты идёшь в читальню на Большом!» — куда идёшь, по первому слову названия.
export function goPhrase(spotName: string): string {
  const [first, ...rest] = spotName.split(" ");
  const tail = rest.length > 0 ? ` ${rest.join(" ")}` : "";
  const word = first.toLowerCase();
  if (word === "рынок") return `на рынок${tail}`;
  if (word.endsWith("я")) return `в ${word.slice(0, -1)}ю${tail}`;
  if (word.endsWith("а")) return `в ${word.slice(0, -1)}у${tail}`;
  return `в ${word}${tail}`;
}

// «в календаре на среду».
const WEEKDAY_ACCUSATIVE: Record<string, string> = {
  пн: "понедельник",
  вт: "вторник",
  ср: "среду",
  чт: "четверг",
  пт: "пятницу",
  сб: "субботу",
  вс: "воскресенье",
};

export function weekdayAccusative(short: string): string {
  return WEEKDAY_ACCUSATIVE[short.toLowerCase()] ?? short;
}

// Напоминание за час до похода.
export function reminderTime(time: string): string {
  return toTime(Math.max(0, toMinutes(time) - 60));
}
