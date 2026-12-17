"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  CalendarIcon,
  HeartIcon,
  HomeIcon,
  PeopleIcon,
} from "@/components/icons";
import { DEFAULT_MOOD, MOODS, useMood } from "@/components/mood";
import { cn } from "@/lib/utils";

export interface BottomNavProps {
  // «chat» — экран чата с Хоуми: горит центральная кнопка (макеты «Хоуми – …»).
  active: "home" | "plans" | "chat";
}

const itemClass =
  "flex size-12 items-center justify-center rounded-full text-ink transition-colors";

// Нижнее меню по компоненту Menu и шторка «Как ты сегодня?» по макету
// «Хоуми - выбор режима (тап по центральной кнопке)» из файла «Интерекшен», HW2.
export function BottomNav({ active }: BottomNavProps) {
  const { mood, setMood, current, moodClass } = useMood();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    // Пока открыта шторка, страница под ней не прокручивается.
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const activeClass = cn(moodClass, "text-on-primary");
  const pillClass = cn(
    "flex items-center gap-1 rounded-control p-1",
    open ? "bg-canvas" : "bg-surface",
  );

  return (
    <>
      {open ? (
        <div className="fixed inset-0 z-10">
          <button
            type="button"
            aria-label="Закрыть выбор настроения"
            className="absolute inset-0 bg-primary/45"
            onClick={() => setOpen(false)}
          />
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="mood-title"
            className="absolute inset-x-0 bottom-0 mx-auto flex w-full max-w-md flex-col items-center gap-6 rounded-container bg-surface px-4 pb-32 pt-4"
          >
            <span aria-hidden="true" className="h-2 w-16 rounded-small bg-primary/5" />
            <div className="flex w-full flex-col gap-6">
              <div className="flex flex-col gap-2">
                <h2 id="mood-title" className="text-trim text-title">
                  Как ты сегодня?
                </h2>
                <p className="text-trim text-caption text-secondary">
                  Хоуми подстроит главную, споты и пуши – до завтра
                </p>
              </div>
              <fieldset className="flex flex-col gap-2">
                <legend className="sr-only">Настроение</legend>
                {MOODS.map((item) => {
                  const selected = item.id === mood;
                  return (
                    <label
                      key={item.id}
                      // Строка по макету: высота 52, поля 16 × 12, кружок 24,
                      // кружок ↔ текст 8, верхний ↔ нижний текст 8 (Body/16 и Caption/12).
                      className={cn(
                        "flex h-13 shrink-0 cursor-pointer items-center gap-2 rounded-card px-4 py-3",
                        selected ? item.className : "bg-canvas",
                      )}
                    >
                      <input
                        type="radio"
                        name="mood"
                        value={item.id}
                        checked={selected}
                        onChange={() => setMood(item.id)}
                        className="peer sr-only"
                      />
                      <span
                        aria-hidden="true"
                        className={cn(
                          "size-6 shrink-0 rounded-full peer-focus-visible:outline-2 peer-focus-visible:outline-primary",
                          selected ? "bg-canvas" : "bg-primary/5",
                        )}
                      />
                      <span className="flex min-w-0 flex-1 flex-col gap-2 whitespace-nowrap">
                        <span
                          className={cn(
                            "text-trim text-body",
                            selected ? "text-on-primary" : "text-ink",
                          )}
                        >
                          {item.title}
                          {item.id === DEFAULT_MOOD ? (
                            <span className={selected ? "text-on-media-secondary" : "text-secondary"}>
                              {" "}
                              (по умолчанию)
                            </span>
                          ) : null}
                        </span>
                        <span
                          className={cn(
                            "text-trim text-caption",
                            selected ? "text-on-media-secondary" : "text-secondary",
                          )}
                        >
                          {item.hint}
                        </span>
                      </span>
                    </label>
                  );
                })}
              </fieldset>
              <Link
                href="/ask"
                onClick={() => setOpen(false)}
                className="flex h-14 w-full items-center justify-center rounded-control border border-line bg-canvas text-ink"
              >
                <span className="text-trim text-small">Открыть чат с Хоуми</span>
              </Link>
            </div>
          </section>
        </div>
      ) : null}

      <nav
        aria-label="Основное меню"
        className={cn(
          "fixed inset-x-0 bottom-0 z-20",
          !open && "bg-linear-to-t from-canvas from-70% to-transparent",
        )}
      >
        <div className="mx-auto flex max-w-md items-center justify-between px-4 pb-6 pt-6">
          <div className={pillClass}>
            <Link
              href="/"
              aria-label="Главная"
              aria-current={active === "home" ? "page" : undefined}
              className={cn(itemClass, active === "home" && !open && activeClass)}
            >
              <HomeIcon className="size-6" />
            </Link>
            <button
              type="button"
              aria-disabled="true"
              aria-label="Избранное — скоро"
              className={itemClass}
            >
              <HeartIcon className="size-6" />
            </button>
          </div>
          <button
            type="button"
            aria-label={`Настроение: ${current.title}. Выбрать`}
            aria-expanded={open}
            aria-current={active === "chat" ? "page" : undefined}
            data-mood={mood}
            onClick={() => setOpen((value) => !value)}
            className={cn(
              "size-14 shrink-0 overflow-hidden rounded-full border-[3px] bg-canvas transition-colors",
              open || active === "chat" ? "border-ink" : "border-surface",
            )}
          >
            <span
              aria-hidden="true"
              data-orb
              className={cn(
                "block size-full rounded-full transition-opacity",
                moodClass,
                open || active === "chat" ? "opacity-100" : "opacity-30",
              )}
            />
          </button>
          <div className={pillClass}>
            <Link
              href="/plans"
              aria-label="Календарь"
              aria-current={active === "plans" ? "page" : undefined}
              className={cn(itemClass, active === "plans" && !open && activeClass)}
            >
              <CalendarIcon className="size-6" />
            </Link>
            <button
              type="button"
              aria-disabled="true"
              aria-label="Люди — скоро"
              className={itemClass}
            >
              <PeopleIcon className="size-6" />
            </button>
          </div>
        </div>
      </nav>
    </>
  );
}
