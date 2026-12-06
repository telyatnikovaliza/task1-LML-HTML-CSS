// Состояния экрана по адресу (КТ-2): ?state=loading | empty | error.
// Без параметра экран показывает реальные данные — это состояние «успех».
import type { DbErrorLike } from "@/lib/errors";

export type ScreenState = "loading" | "empty" | "error";

const STATES: ScreenState[] = ["loading", "empty", "error"];

export function readScreenState(value: string | string[] | undefined): ScreenState | null {
  const raw = Array.isArray(value) ? value[0] : value;
  return STATES.includes(raw as ScreenState) ? (raw as ScreenState) : null;
}

// Ошибка для ?state=error: экран показывает тот же текст, что при обрыве связи.
export const SIMULATED_ERROR: DbErrorLike = { code: "SIMULATED", message: "" };

export interface StateSearchParams {
  searchParams: Promise<{ state?: string | string[] }>;
}
