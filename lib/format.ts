// Даты планов всегда показываем по времени района, а не по часовому поясу сервера.
const TIME_ZONE = "Europe/Moscow";
const DAY_MS = 86_400_000;
const WEEKDAYS = ["вс", "пн", "вт", "ср", "чт", "пт", "сб"];

export function formatPlanDay(iso: string): { day: string; time: string } {
  const date = new Date(iso);
  const day = new Intl.DateTimeFormat("ru-RU", {
    weekday: "short",
    timeZone: TIME_ZONE,
  })
    .format(date)
    .replace(".", "")
    .toUpperCase();
  const time = new Intl.DateTimeFormat("ru-RU", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone: TIME_ZONE,
  }).format(date);
  return { day, time };
}

// Дата плана в виде YYYY-MM-DD по времени района.
export function planDateIso(iso: string): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(iso));
}

// «4 декабря» для даты вида YYYY-MM-DD.
export function formatLongDate(dateIso: string): string {
  return new Intl.DateTimeFormat("ru-RU", {
    day: "numeric",
    month: "long",
    timeZone: "UTC",
  }).format(new Date(`${dateIso}T00:00:00Z`));
}

export interface WeekDay {
  iso: string;
  weekday: string;
  day: number;
  isToday: boolean;
}

// Неделя с понедельника, в которую попадает дата вида YYYY-MM-DD.
export function weekOf(dateIso: string): WeekDay[] {
  const date = new Date(`${dateIso}T00:00:00Z`);
  const shift = (date.getUTCDay() + 6) % 7;
  const monday = date.getTime() - shift * DAY_MS;
  return Array.from({ length: 7 }, (_, index) => {
    const current = new Date(monday + index * DAY_MS);
    const iso = current.toISOString().slice(0, 10);
    return {
      iso,
      weekday: WEEKDAYS[current.getUTCDay()],
      day: current.getUTCDate(),
      isToday: iso === dateIso,
    };
  });
}

// Подпись под числом в календаре: «вчера», «сегодня» или «завтра», иначе пусто.
export function relativeDayLabel(dateIso: string, todayIso: string): string | undefined {
  const diff = Math.round(
    (Date.parse(`${dateIso}T00:00:00Z`) - Date.parse(`${todayIso}T00:00:00Z`)) / DAY_MS,
  );
  if (diff === -1) return "вчера";
  if (diff === 0) return "сегодня";
  if (diff === 1) return "завтра";
  return undefined;
}
