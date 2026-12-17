// POST /api/ask — «Спроси Хоуми». Только для вошедших. В модель уходят только запрос
// (состояние), настроение, время в Москве и каталог спотов района — без имени, почты и планов.
import { NextResponse } from "next/server";
import {
  moscowTime,
  NO_OTHER_SPOTS,
  readAskMood,
  readExclude,
  type AskErrorCode,
  type AskResult,
} from "@/lib/assistant";
import { runAsk } from "@/lib/ask-service";
import { listSpots } from "@/lib/data";
import { createClient } from "@/lib/supabase/server";

export const maxDuration = 30;

const STATUS: Record<AskErrorCode, number> = {
  empty: 400,
  too_long: 400,
  unauthorized: 401,
  catalog: 502,
  config: 503,
  timeout: 504,
  upstream: 502,
  bad_answer: 502,
};

function fail(error: AskErrorCode) {
  return NextResponse.json({ error }, { status: STATUS[error] });
}

export async function POST(request: Request) {
  const supabase = await createClient();
  if (!supabase) return fail("config");
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return fail("unauthorized");

  let body: { text?: unknown; mood?: unknown; exclude?: unknown } = {};
  try {
    body = (await request.json()) ?? {};
  } catch {
    // Пустое или битое тело — то же, что пустой запрос: runAsk вернёт empty.
  }

  // Каталог читается с токеном пользователя через RLS — как на главной.
  const loaded = await listSpots(supabase);
  const catalog = loaded.data;
  if (loaded.error || !catalog) return fail("catalog");

  // «Другие варианты»: уже показанные споты в модель не отдаём.
  const exclude = new Set(readExclude(body.exclude));
  const offered = catalog.filter((spot) => !exclude.has(spot.id));
  if (exclude.size > 0 && offered.length === 0 && catalog.length > 0) {
    return NextResponse.json<AskResult>({ reason: NO_OTHER_SPOTS, spots: [], why: {} });
  }

  const outcome = await runAsk({ text: body.text, mood: readAskMood(body.mood), now: moscowTime() }, offered);
  if (!outcome.ok) {
    if (outcome.error !== "empty" && outcome.error !== "too_long") {
      // В лог Vercel — тип ошибки и техническая причина, без текста запроса пользователя.
      console.error("HOUMI_ASK", outcome.error, outcome.detail ?? outcome.raw?.slice(0, 200) ?? "");
    }
    return fail(outcome.error);
  }

  const byId = new Map(catalog.map((spot) => [spot.id, spot]));
  return NextResponse.json<AskResult>({
    reason: outcome.answer.reason,
    spots: outcome.answer.spotIds.map((id) => byId.get(id)).filter((spot) => spot !== undefined),
    why: outcome.answer.why,
  });
}
