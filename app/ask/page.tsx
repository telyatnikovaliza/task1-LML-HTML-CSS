import { AskHoumi } from "@/components/ask-houmi";
import { BottomNav } from "@/components/bottom-nav";
import { MenuIcon } from "@/components/icons";
import { MoodSurface } from "@/components/mood";
import { requireSession } from "@/lib/data";
import { readLlmState } from "@/lib/screen-state";

// Чат «Хоуми — Поговорить» (LLM-функция). Открывается из шторки настроения
// («Открыть чат с Хоуми»). Состояния для проверки: ?llm=loading | error | timeout.
export default async function AskPage({
  searchParams,
}: {
  searchParams: Promise<{ llm?: string | string[] }>;
}) {
  await requireSession();
  const forced = readLlmState((await searchParams).llm);
  return (
    <>
      <main className="mx-auto flex min-h-screen max-w-md flex-col gap-6 px-4 pb-64">
        {/* Шапка закреплена: при прокрутке переписка уходит под неё (как поле ввода и меню снизу). */}
        <header className="sticky top-0 z-10 -mx-4 flex flex-col items-center gap-4 bg-canvas px-4 pb-3 pt-6">
          <div className="flex w-full items-center">
            <button
              type="button"
              aria-disabled="true"
              aria-label="Меню — скоро"
              className="flex size-10 items-center justify-center rounded-control bg-surface text-ink"
            >
              <MenuIcon className="size-5" />
            </button>
            <h1 className="flex-1 pr-10 text-center text-title">Хоуми</h1>
          </div>
          <div role="group" aria-label="Режим" className="flex gap-1 rounded-control bg-surface p-1">
            <MoodSurface as="div" className="rounded-control px-4 py-1.5 text-small text-on-primary">
              <span aria-current="page">Поговорить</span>
            </MoodSurface>
            <button
              type="button"
              aria-disabled="true"
              aria-label="Найти — скоро"
              className="rounded-control px-4 py-1.5 text-small text-ink"
            >
              Найти
            </button>
          </div>
        </header>
        <AskHoumi key={forced ?? "live"} forced={forced} />
      </main>
      <BottomNav active="chat" />
    </>
  );
}
