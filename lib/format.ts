// Упрощение: день и время через toLocale*, без отдельного форматтера.
export function formatPlanDay(iso: string): { day: string; time: string } {
  const date = new Date(iso);
  const day = date
    .toLocaleDateString("ru-RU", { weekday: "short" })
    .replace(".", "")
    .toUpperCase();
  const time = date.toLocaleTimeString("ru-RU", {
    hour: "2-digit",
    minute: "2-digit",
  });
  return { day, time };
}
