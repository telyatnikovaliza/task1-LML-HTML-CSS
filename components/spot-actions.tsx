"use client";

import Link from "next/link";
import { useMood } from "@/components/mood";
import { cn } from "@/lib/utils";

// Нижний блок карточки спота (Wrapper/BottomBar, TwoButtons L 160 + 202):
// «Как дойти» — серая, пока неактивна; «Запланировать» — в градиенте настроения.
export function SpotActions({ spotId }: { spotId: string }) {
  const { moodClass } = useMood();
  return (
    <div className="fixed inset-x-0 bottom-0 z-20 mx-auto max-w-md bg-linear-to-t from-canvas px-4 pb-2 pt-6">
      <div className="flex gap-2">
        <button
          type="button"
          aria-disabled="true"
          aria-label="Как дойти — скоро"
          className="flex h-14 w-40 shrink-0 items-center justify-center rounded-control bg-primary/5"
        >
          <span className="text-trim text-small text-ink">Как дойти</span>
        </button>
        <Link
          href={`/plans/new?spot=${spotId}`}
          className={cn("flex h-14 flex-1 items-center justify-center rounded-control", moodClass)}
        >
          <span className="text-trim text-small text-on-primary">Запланировать</span>
        </Link>
      </div>
    </div>
  );
}
