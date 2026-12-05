// Состояние экрана для проверки на приёмке: ?state=loading | empty | error. Без параметра — успех.
export type ScreenState = "success" | "loading" | "empty" | "error";

const STATES: ScreenState[] = ["success", "loading", "empty", "error"];

export function parseScreenState(
  value: string | string[] | undefined,
): ScreenState {
  const raw = Array.isArray(value) ? value[0] : value;
  return STATES.find((state) => state === raw) ?? "success";
}
