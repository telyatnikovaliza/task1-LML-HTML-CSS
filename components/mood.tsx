"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { cn } from "@/lib/utils";

export type Mood = "quiet" | "dark" | "open" | "new";

export const MOODS: {
  id: Mood;
  title: string;
  hint: string;
  className: string;
}[] = [
  {
    id: "quiet",
    title: "Хочу тишины",
    hint: "тихие споты, тебя не видно в «Вам по пути»",
    className: "bg-mood-quiet",
  },
  {
    id: "dark",
    title: "Нет сил",
    hint: "только рядом, до 5 минут, без планов",
    className: "bg-mood-dark",
  },
  {
    id: "open",
    title: "Хочу к людям",
    hint: "планы кружков и «Вам по пути» наверху",
    className: "bg-mood-open",
  },
  {
    id: "new",
    title: "Хочу нового",
    hint: "места, где ты ещё не была",
    className: "bg-mood-new",
  },
];

export const DEFAULT_MOOD: Mood = "quiet";
const STORAGE_KEY = "homie-mood";

interface MoodContextValue {
  mood: Mood;
  setMood: (mood: Mood) => void;
}

const MoodContext = createContext<MoodContextValue>({
  mood: DEFAULT_MOOD,
  setMood: () => {},
});

// Настроение хранится в браузере до смены; по умолчанию — «Хочу тишины».
export function MoodProvider({ children }: { children: ReactNode }) {
  const [mood, setMoodState] = useState<Mood>(DEFAULT_MOOD);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (MOODS.some((item) => item.id === saved)) setMoodState(saved as Mood);
    } catch {
      // Без localStorage остаётся настроение по умолчанию.
    }
  }, []);

  function setMood(next: Mood) {
    setMoodState(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Без localStorage настроение живёт до перезагрузки страницы.
    }
  }

  return (
    <MoodContext.Provider value={{ mood, setMood }}>
      {children}
    </MoodContext.Provider>
  );
}

export function useMood() {
  const { mood, setMood } = useContext(MoodContext);
  const current = MOODS.find((item) => item.id === mood) ?? MOODS[0];
  return { mood, setMood, current, moodClass: current.className };
}

export interface MoodSurfaceProps {
  as?: "div" | "section" | "li" | "article";
  className?: string;
  children?: ReactNode;
  label?: string;
  current?: "date";
}

// Блок, окрашенный градиентом текущего настроения (сегодняшний день, план дня, подсказка Хоуми).
export function MoodSurface({
  as: Tag = "div",
  className,
  children,
  label,
  current,
}: MoodSurfaceProps) {
  const { moodClass, mood } = useMood();
  return (
    <Tag
      data-mood={mood}
      aria-label={label}
      aria-current={current}
      className={cn(moodClass, className)}
    >
      {children}
    </Tag>
  );
}
