// Прогон тест-набора «Спроси Хоуми» на настоящей модели: npm run evals.
// Нужны GIGACHAT_AUTH_KEY и ключи Supabase (.env.local) и тестовый аккаунт новичка
// в E2E_EMAIL / E2E_PASSWORD — каталог читается под ним через RLS, как на проде.
// Каждый запрос идёт дважды (прогон и повтор); результаты дописываются в docs/llm-evals.md.
import { appendFileSync, existsSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";
import { it } from "vitest";
import { runAsk, type AskOutcome } from "@/lib/ask-service";
import { mapSpot, type SpotRow } from "@/lib/mappers";
import type { Spot } from "@/lib/types";
import { CASES, EVAL_NOW, judge } from "./cases";

if (existsSync(".env.local")) process.loadEnvFile(".env.local");

const SPOT_COLUMNS =
  "id, name, category, tags, opens_at, closes_at, price_rub, walk_minutes, features, art, photo_path, photo_alt";

function need(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Нет переменной ${name}: проверь .env.local или передай её в команде`);
  return value;
}

const cell = (text: string) => text.replace(/\s+/g, " ").replace(/\|/g, "\\|").trim();

function answerText(outcome: AskOutcome, catalog: Spot[]): string {
  if (!outcome.ok) {
    const extra = outcome.detail ?? outcome.raw?.slice(0, 120);
    return `ошибка ${outcome.error}${extra ? `: ${extra}` : ""}`;
  }
  const names = outcome.answer.spotIds.map((id) => catalog.find((spot) => spot.id === id)?.name ?? id);
  return `${names.length > 0 ? names.join(", ") : "без спотов"} · «${outcome.answer.reason}»`;
}

it("тест-набор «Спроси Хоуми»", async () => {
  const supabase = createClient(need("NEXT_PUBLIC_SUPABASE_URL"), need("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY"), {
    auth: { persistSession: false },
  });
  need("GIGACHAT_AUTH_KEY");
  const signIn = await supabase.auth.signInWithPassword({ email: need("E2E_EMAIL"), password: need("E2E_PASSWORD") });
  if (signIn.error) throw new Error(`Не удалось войти тестовым аккаунтом: ${signIn.error.message}`);
  const { data, error } = await supabase.from("spots").select(SPOT_COLUMNS).order("created_at");
  if (error) throw new Error(`Каталог не прочитался: ${error.message}`);
  const catalog = (data as SpotRow[]).map(mapSpot);

  const stamp = new Intl.DateTimeFormat("ru-RU", {
    timeZone: "Europe/Moscow",
    dateStyle: "long",
    timeStyle: "short",
  }).format(new Date());
  const model = process.env.GIGACHAT_MODEL || "GigaChat-2-Pro";
  let md = `\n## Результаты — ${stamp} МСК\n\nМодель ${model}, время в промпте ${EVAL_NOW}. Каталог: ${catalog.map((spot) => spot.name).join(", ")}.\n`;

  for (const label of ["Прогон", "Повтор"]) {
    let good = 0;
    md += `\n### ${label}\n\n| № | Ответ (споты · фраза) | Оценка | Почему |\n| --- | --- | --- | --- |\n`;
    for (const item of CASES) {
      const outcome = await runAsk({ text: item.text, mood: item.mood, now: EVAL_NOW }, catalog);
      const verdict = judge(item, outcome, catalog);
      if (verdict.good) good += 1;
      const answer = answerText(outcome, catalog);
      md += `| ${item.n} | ${cell(answer)} | ${verdict.good ? "хорошо" : "плохо"} | ${cell(verdict.why)} |\n`;
      console.log(`${label} ${item.n}: ${verdict.good ? "хорошо" : "ПЛОХО"} — ${answer}`);
    }
    md += `\nИтог: ${good} из ${CASES.length} «хорошо».\n`;
  }

  await supabase.auth.signOut();
  appendFileSync("docs/llm-evals.md", md);
});
