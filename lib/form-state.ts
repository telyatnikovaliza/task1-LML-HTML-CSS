import type { FriendlyError } from "@/lib/errors";
import type { FieldErrors } from "@/lib/validation";

// Ответ серверного действия форме: общая ошибка, ошибки полей и введённые значения,
// чтобы после ошибки ничего не пришлось набирать заново.
export interface FormState {
  error?: FriendlyError;
  notice?: string;
  fieldErrors?: FieldErrors;
  values?: Record<string, string>;
}

export const INITIAL_FORM_STATE: FormState = {};

export const NO_DATABASE: FriendlyError = {
  title: "База не подключена",
  hint: "Добавь адрес проекта и publishable key Supabase в .env.local и перезапусти npm run dev.",
};

export function readForm(formData: FormData, names: string[]): Record<string, string> {
  const values: Record<string, string> = {};
  for (const name of names) {
    const value = formData.get(name);
    values[name] = typeof value === "string" ? value : "";
  }
  return values;
}
