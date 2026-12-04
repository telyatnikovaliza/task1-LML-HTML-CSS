// Даты планов всегда показываем по времени района, а не по часовому поясу сервера.
const TIME_ZONE = "Europe/Moscow";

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
