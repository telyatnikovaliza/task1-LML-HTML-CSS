import type { FreeWindow } from "@/lib/plan-times";

// Плашка свободного окна, как в макете: обводка border-line, время Body/16, подпись Caption/12.
export function FreeRow({ window }: { window: FreeWindow }) {
  return (
    <li className="flex h-14 items-center gap-2 rounded-card border border-line px-4">
      <span className="text-trim text-body">
        {window.from} – {window.to}
      </span>
      <span className="text-trim text-caption text-secondary">Свободно</span>
    </li>
  );
}

// Когда планов ещё нет — та же плашка, текст Body/16.
export function EmptyRow({ text, hint }: { text: string; hint?: string }) {
  return (
    <li className="flex h-14 items-center gap-2 rounded-card border border-line px-4">
      <span className="text-trim text-body">{text}</span>
      {hint ? <span className="text-trim text-caption text-secondary">{hint}</span> : null}
    </li>
  );
}
