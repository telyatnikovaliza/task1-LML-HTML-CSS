// Конвейер «Спроси Хоуми» на сервере: проверка запроса → промпт → GigaChat → проверка ответа.
// Им пользуются и POST /api/ask, и прогон тест-набора (tests/evals), чтобы оценивалось ровно то,
// что видит пользователь.
import {
  buildMessages,
  parseAnswer,
  parseBudget,
  validateAsk,
  type AskAnswer,
  type AskErrorCode,
  type AskMood,
  type ChatMessage,
} from "@/lib/assistant";
import { chat, LlmError } from "@/lib/gigachat";
import type { Spot } from "@/lib/types";

export type AskOutcome =
  | { ok: true; answer: AskAnswer; raw: string }
  | { ok: false; error: AskErrorCode; raw?: string; detail?: string };

export const EMPTY_CATALOG_REASON = "В районе пока нет спотов — куратор скоро добавит.";

export async function runAsk(
  query: { text: unknown; mood: AskMood | null; now: string },
  catalog: Spot[],
  send: (messages: ChatMessage[]) => Promise<string> = chat,
): Promise<AskOutcome> {
  const checked = validateAsk(query.text);
  if (!checked.ok) return { ok: false, error: checked.reason };
  if (catalog.length === 0) {
    return { ok: true, answer: { spotIds: [], why: {}, reason: EMPTY_CATALOG_REASON }, raw: "" };
  }

  let raw: string;
  try {
    raw = await send(buildMessages({ text: checked.text, mood: query.mood, now: query.now }, catalog));
  } catch (error) {
    return {
      ok: false,
      error: error instanceof LlmError ? error.kind : "upstream",
      detail: error instanceof Error ? error.message : String(error),
    };
  }

  const answer = parseAnswer(raw, catalog, parseBudget(checked.text));
  return answer ? { ok: true, answer, raw } : { ok: false, error: "bad_answer", raw };
}
