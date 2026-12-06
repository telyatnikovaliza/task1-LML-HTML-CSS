"use client";

import { Button } from "@/components/ui/button";

// Непредвиденная ошибка сервера: понятный текст и повтор, без технических подробностей.
export default function ScreenError({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center gap-4 px-4">
      <section role="alert" className="flex flex-col items-start gap-4 rounded-container bg-surface p-6">
        <h1 className="font-display text-title uppercase">Что-то пошло не так</h1>
        <p className="text-body text-secondary">
          Сервер не ответил. Проверь интернет и попробуй ещё раз — твои планы на месте.
        </p>
        <Button type="button" onClick={reset}>
          Повторить
        </Button>
      </section>
    </main>
  );
}
