"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { useMood } from "@/components/mood";
import { cn } from "@/lib/utils";

const ROW = 36; // высота строки 32 + зазор 4

export interface TimeWheelProps {
  times: string[];
  value: string;
  onChange: (time: string) => void;
  onClose: () => void;
}

// Мини-окно «своё время» в духе iOS: колесо из трёх видимых строк на градиенте настроения
// (видно и поверх белого фона), выбранная — в центре, белая с текстом в градиенте. Листается пальцем, колёсиком и стрелками.
export function TimeWheel({ times, value, onChange, onClose }: TimeWheelProps) {
  const { moodClass } = useMood();
  const listRef = useRef<HTMLDivElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(Math.max(0, times.indexOf(value)));

  useEffect(() => {
    listRef.current?.scrollTo({ top: active * ROW });
    listRef.current?.focus();
    // Только при открытии: дальше прокрутку ведёт пользователь.
  }, []);

  useEffect(() => {
    function closeOutside(event: PointerEvent) {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) onClose();
    }
    document.addEventListener("pointerdown", closeOutside);
    return () => document.removeEventListener("pointerdown", closeOutside);
  }, [onClose]);

  function pick(index: number, smooth = true) {
    const safe = Math.min(times.length - 1, Math.max(0, index));
    setActive(safe);
    onChange(times[safe]);
    listRef.current?.scrollTo({ top: safe * ROW, behavior: smooth ? "smooth" : "auto" });
  }

  function onScroll() {
    const index = Math.round((listRef.current?.scrollTop ?? 0) / ROW);
    if (index !== active && times[index]) {
      setActive(index);
      onChange(times[index]);
    }
  }

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      pick(active + 1);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      pick(active - 1);
    } else if (event.key === "Enter" || event.key === "Escape") {
      event.preventDefault();
      onClose();
    }
  }

  return (
    <div
      ref={rootRef}
      className={cn("absolute left-0 top-full z-10 mt-2 w-24 rounded-cell border border-glass p-1", moodClass)}
    >
      <div
        ref={listRef}
        role="listbox"
        tabIndex={0}
        aria-label="Своё время"
        aria-activedescendant={`wheel-${times[active]}`}
        onScroll={onScroll}
        onKeyDown={onKeyDown}
        className="no-scrollbar flex h-26 snap-y snap-mandatory flex-col gap-1 overflow-y-auto py-9 outline-none"
      >
        {times.map((time, index) => {
          const selected = index === active;
          return (
            <button
              key={time}
              id={`wheel-${time}`}
              type="button"
              role="option"
              aria-selected={selected}
              tabIndex={-1}
              onClick={() => {
                pick(index);
                onClose();
              }}
              className={cn(
                "flex h-8 shrink-0 snap-center items-center justify-center rounded-control",
                selected ? "bg-surface" : "bg-glass",
              )}
            >
              <span
                className={cn(
                  "text-trim text-caption",
                  selected ? cn(moodClass, "text-gradient") : "text-on-primary",
                )}
              >
                {time}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
