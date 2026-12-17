"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { ArrowUpIcon, CloseIcon, MicIcon, StopIcon } from "@/components/icons";
import { useMood } from "@/components/mood";
import { LoadingAnnouncement, Skeleton } from "@/components/screen-states";
import { SpotPhoto } from "@/components/spot-photo";
import { spotArtClass } from "@/components/spot-card";
import { ASK_MAX_LENGTH, type AskErrorCode, type AskResult } from "@/lib/assistant";
import type { LlmState } from "@/lib/screen-state";
import { formatPrice, type Spot } from "@/lib/types";
import { cn } from "@/lib/utils";

// Чат «Хоуми — Поговорить» по макетам «Хоуми – первое приветствие» … «Хоуми – подобрал споты»
// (файл «Интерекшен»). Каждый запрос — отдельный вызов модели; истории модель не видит.

const GREETING = "Привет! Я Хоуми. Знаю споты твоего района и помогу выбрать, куда сходить. Как ты сегодня?";
const WORDS = ["бодро", "устала", "скучно", "хочу к людям"];
const QUESTIONS = ["Где поработать с ноутбуком?", "Куда сходить в субботу утром?", "Тихое место, чтобы побыть одной"];
// Запрос, на котором показываются состояния ?llm=loading | error | timeout.
const DEMO_QUERY = "устала, хочу посидеть одной, не дороже 400 рублей";
// Сколько экран ждёт ответа сервера. Сервер сам обрывает модель через 20 с.
const CLIENT_TIMEOUT_MS = 25_000;

type TurnStatus = "loading" | "done" | "error" | "timeout" | "stopped";

interface Turn {
  id: number;
  shown: string; // что видно в пузыре пользователя
  query: string; // что уходит модели
  exclude: string[]; // уже показанные споты («другие варианты»)
  status: TurnStatus;
  result?: AskResult;
}

export interface AskHoumiProps {
  // Состояние из адреса (?llm=…) — показать без запроса к модели.
  forced: LlmState | null;
}

const FIELD_HINT: Partial<Record<AskErrorCode, string>> = {
  empty: "Выбери слово или напиши пару слов — как ты и сколько есть времени",
  too_long: `Слишком длинно — уложись в ${ASK_MAX_LENGTH} символов`,
};

export function AskHoumi({ forced }: AskHoumiProps) {
  const { mood, moodClass } = useMood();
  const [turns, setTurns] = useState<Turn[]>(
    forced ? [{ id: 0, shown: DEMO_QUERY, query: DEMO_QUERY, exclude: [], status: forced }] : [],
  );
  const [chips, setChips] = useState<string[]>([]);
  const [draft, setDraft] = useState("");
  const [hint, setHint] = useState<string | undefined>();
  const nextId = useRef(1);
  const controller = useRef<AbortController | null>(null);
  const stoppedByUser = useRef(false);
  const bottom = useRef<HTMLDivElement>(null);

  const busy = turns.some((turn) => turn.status === "loading");

  useEffect(() => {
    if (turns.length > 0) bottom.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [turns]);

  function patch(id: number, update: Partial<Turn>) {
    setTurns((all) => all.map((turn) => (turn.id === id ? { ...turn, ...update } : turn)));
  }

  async function run(turn: Turn) {
    patch(turn.id, { status: "loading", result: undefined });
    const abort = new AbortController();
    controller.current = abort;
    stoppedByUser.current = false;
    const timer = setTimeout(() => abort.abort(), CLIENT_TIMEOUT_MS);
    try {
      const res = await fetch("/api/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: turn.query, mood, exclude: turn.exclude }),
        signal: abort.signal,
      });
      const data = (await res.json().catch(() => ({}))) as Partial<AskResult> & { error?: AskErrorCode };
      if (res.ok && data.reason !== undefined && data.spots) {
        patch(turn.id, { status: "done", result: { reason: data.reason, spots: data.spots, why: data.why ?? {} } });
      } else if (data.error === "unauthorized") {
        window.location.assign("/login");
      } else if (data.error && FIELD_HINT[data.error]) {
        setTurns((all) => all.filter((item) => item.id !== turn.id));
        setHint(FIELD_HINT[data.error]);
      } else {
        patch(turn.id, { status: data.error === "timeout" ? "timeout" : "error" });
      }
    } catch {
      patch(turn.id, { status: stoppedByUser.current ? "stopped" : abort.signal.aborted ? "timeout" : "error" });
    } finally {
      clearTimeout(timer);
      controller.current = null;
    }
  }

  function start(shown: string, query: string, exclude: string[] = []) {
    const turn: Turn = { id: nextId.current++, shown, query, exclude, status: "loading" };
    setTurns((all) => [...all, turn]);
    void run(turn);
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) {
      stoppedByUser.current = true;
      controller.current?.abort();
      return;
    }
    const text = [...chips, draft.trim()].filter(Boolean).join(", ");
    if (!text) {
      setHint(FIELD_HINT.empty);
      return;
    }
    setHint(undefined);
    setChips([]);
    setDraft("");
    start(text, text);
  }

  function toggleChip(chip: string) {
    setHint(undefined);
    setChips((all) => (all.includes(chip) ? all.filter((item) => item !== chip) : [...all, chip]));
  }

  const canSend = busy || chips.length > 0 || draft.trim().length > 0;

  return (
    <>
      <div className="flex flex-col gap-4">
        <Bubble from="houmi">{GREETING}</Bubble>

        {turns.length === 0 ? (
          <div className="flex flex-col gap-4">
            <ChipGroup title="Ответь одним словом:" items={WORDS} selected={chips} onToggle={toggleChip} moodClass={moodClass} />
            <ChipGroup title="Или спроси:" items={QUESTIONS} selected={chips} onToggle={toggleChip} moodClass={moodClass} column />
          </div>
        ) : null}

        {turns.map((turn) => (
          <TurnView
            key={turn.id}
            turn={turn}
            moodClass={moodClass}
            busy={busy}
            onRetry={() => void run(turn)}
            onOther={() =>
              start("Другие варианты", turn.query, [...turn.exclude, ...(turn.result?.spots.map((spot) => spot.id) ?? [])])
            }
          />
        ))}
        <div ref={bottom} />
      </div>

      <form
        onSubmit={onSubmit}
        noValidate
        className="fixed inset-x-0 bottom-26 z-10 mx-auto flex w-full max-w-md flex-col gap-2 bg-canvas px-4 pt-2"
      >
        {chips.length > 0 ? (
          <ul aria-label="Выбрано" className="flex flex-wrap gap-2">
            {chips.map((chip) => (
              <li key={chip}>
                <button
                  type="button"
                  onClick={() => toggleChip(chip)}
                  aria-label={`Убрать «${chip}»`}
                  className={cn("flex items-center gap-1 rounded-control py-1.5 pl-3 pr-2 text-small text-on-primary", moodClass)}
                >
                  {chip}
                  <CloseIcon className="size-4" />
                </button>
              </li>
            ))}
          </ul>
        ) : null}
        {hint ? (
          <p id="ask-hint" role="alert" className="text-caption text-danger">
            {hint}
          </p>
        ) : null}
        <div className="flex h-14 items-center gap-2 rounded-control bg-surface pl-4 pr-1 focus-within:outline-2 focus-within:outline-primary">
          <label htmlFor="ask" className="sr-only">
            Сообщение Хоуми
          </label>
          <input
            id="ask"
            name="ask"
            value={draft}
            maxLength={ASK_MAX_LENGTH}
            autoComplete="off"
            aria-describedby={hint ? "ask-hint" : undefined}
            onChange={(event) => {
              setDraft(event.target.value);
              setHint(undefined);
            }}
            placeholder="Напиши Хоуми…"
            className="min-w-0 flex-1 rounded-none border-0 bg-transparent p-0 text-body outline-none placeholder:text-tertiary"
          />
          <button
            type="button"
            aria-disabled="true"
            aria-label="Голосовой ввод — скоро"
            className="flex size-12 shrink-0 items-center justify-center rounded-control bg-canvas text-ink"
          >
            <MicIcon className="size-5" />
          </button>
          <button
            type="submit"
            aria-label={busy ? "Остановить" : "Отправить"}
            disabled={!canSend}
            className={cn(
              "flex size-12 shrink-0 items-center justify-center rounded-control text-on-primary transition-colors disabled:bg-muted",
              canSend && moodClass,
            )}
          >
            {busy ? <StopIcon className="size-5" /> : <ArrowUpIcon className="size-5" />}
          </button>
        </div>
      </form>
    </>
  );
}

function Bubble({ from, moodClass, children }: { from: "houmi" | "me"; moodClass?: string; children: ReactNode }) {
  return (
    <p
      className={cn(
        "max-w-[85%] rounded-card px-4 py-3 text-body",
        from === "houmi" ? "self-start bg-surface" : cn("self-end text-on-primary", moodClass),
      )}
    >
      {children}
    </p>
  );
}

interface ChipGroupProps {
  title: string;
  items: string[];
  selected: string[];
  onToggle: (item: string) => void;
  moodClass: string;
  column?: boolean;
}

function ChipGroup({ title, items, selected, onToggle, moodClass, column = false }: ChipGroupProps) {
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-2 text-caption text-secondary">{title}</legend>
      <div className={cn("flex gap-2", column ? "flex-col items-start" : "flex-wrap")}>
        {items.map((item) => {
          const on = selected.includes(item);
          return (
            <button
              key={item}
              type="button"
              aria-pressed={on}
              onClick={() => onToggle(item)}
              className={cn(
                "rounded-control border px-3 py-1.5 text-small transition-colors",
                on ? cn("border-transparent text-on-primary", moodClass) : "border-line bg-canvas text-ink hover:bg-surface",
              )}
            >
              {item}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}

interface TurnViewProps {
  turn: Turn;
  moodClass: string;
  busy: boolean;
  onRetry: () => void;
  onOther: () => void;
}

function TurnView({ turn, moodClass, busy, onRetry, onOther }: TurnViewProps) {
  return (
    <>
      <Bubble from="me" moodClass={moodClass}>
        {turn.shown}
      </Bubble>

      {turn.status === "loading" ? (
        <div className="flex flex-col gap-3">
          <LoadingAnnouncement label="Хоуми подбирает споты" />
          <p className="flex items-center gap-2 self-start rounded-control border border-line px-4 py-2 text-small">
            <span aria-hidden="true" className="flex gap-1">
              <span className={cn("size-2 animate-pulse rounded-control", moodClass)} />
              <span className="size-2 animate-pulse rounded-control bg-muted" />
              <span className="size-2 animate-pulse rounded-control bg-muted" />
            </span>
            Смотрю споты рядом…
          </p>
          <div className="flex gap-3">
            <Skeleton className="aspect-[4/5] w-[47%] rounded-container" />
            <Skeleton className="aspect-[4/5] w-[47%] rounded-container" />
          </div>
        </div>
      ) : turn.status === "error" ? (
        <Problem text="Хоуми не ответил — что-то пошло не так на нашей стороне. Попробуй ещё раз или выбери спот на главной." onRetry={onRetry} busy={busy} />
      ) : turn.status === "timeout" ? (
        <Problem text="Хоуми думает слишком долго: ответ не пришёл за 20 секунд. Попробуй ещё раз через минуту." onRetry={onRetry} busy={busy} />
      ) : turn.status === "stopped" ? (
        <p className="self-start text-caption text-tertiary">Запрос остановлен</p>
      ) : turn.result ? (
        <Answer result={turn.result} onOther={onOther} busy={busy} />
      ) : null}
    </>
  );
}

function Problem({ text, onRetry, busy }: { text: string; onRetry: () => void; busy: boolean }) {
  return (
    <div role="alert" className="flex flex-col items-start gap-2">
      <Bubble from="houmi">{text}</Bubble>
      <div className="flex gap-2">
        <button
          type="button"
          onClick={onRetry}
          disabled={busy}
          className="rounded-control border border-line px-3 py-1.5 text-small hover:bg-surface"
        >
          Повторить
        </button>
        <Link href="/" className="rounded-control border border-line px-3 py-1.5 text-small hover:bg-surface">
          На главную
        </Link>
      </div>
    </div>
  );
}

function Answer({ result, onOther, busy }: { result: AskResult; onOther: () => void; busy: boolean }) {
  return (
    <div className="flex flex-col gap-3">
      <Bubble from="houmi">{result.reason}</Bubble>
      {result.spots.length > 0 ? (
        <>
          <ul aria-label="Споты от Хоуми" className="no-scrollbar -mx-4 flex snap-x gap-3 overflow-x-auto px-4">
            {result.spots.map((spot) => (
              <SpotTile key={spot.id} spot={spot} why={result.why[spot.id]} />
            ))}
          </ul>
          <div className="flex gap-2">
            <button
              type="button"
              aria-disabled="true"
              aria-label="Сохранить все — скоро"
              className="rounded-control border border-line px-3 py-1.5 text-small text-tertiary"
            >
              сохранить все
            </button>
            <button
              type="button"
              onClick={onOther}
              disabled={busy}
              className="rounded-control border border-line px-3 py-1.5 text-small hover:bg-surface"
            >
              другие варианты
            </button>
          </div>
        </>
      ) : null}
    </div>
  );
}

function SpotTile({ spot, why }: { spot: Spot; why?: string }) {
  return (
    <li className="w-[47%] shrink-0 snap-start">
      <Link href={`/spots/${spot.id}`} className="flex flex-col gap-1">
        <span
          className={cn(
            "relative isolate flex aspect-[4/5] items-end overflow-hidden rounded-container p-3",
            spot.photo ? "text-on-primary" : spotArtClass[spot.art],
          )}
        >
          {spot.photo ? <SpotPhoto photo={spot.photo} sizes="(max-width: 448px) 47vw, 210px" /> : null}
          <span className="relative font-display text-heading uppercase">{spot.name}</span>
        </span>
        <span className="text-caption">
          {spot.priceRub === 0 ? "бесплатно" : formatPrice(spot.priceRub)} / {spot.walkMinutes} мин
        </span>
        {why ? <span className="text-micro text-tertiary">почему: {why}</span> : null}
      </Link>
    </li>
  );
}
