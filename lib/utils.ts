import { clsx, type ClassValue } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

// tailwind-merge не знает наши токены из app/globals.css и принимал text-caption,
// text-micro и т. п. за цвет — рядом с text-secondary размер шрифта молча пропадал.
// Здесь он узнаёт, что это кегли, а text-trim — отдельное свойство.
const twMerge = extendTailwindMerge<"text-box" | "text-fill">({
  extend: {
    theme: {
      text: ["display", "title", "heading", "body", "small", "caption", "micro"],
    },
    classGroups: {
      "text-box": ["text-trim"],
      "text-fill": ["text-gradient"],
    },
  },
});

export function cn(...values: ClassValue[]) {
  return twMerge(clsx(values));
}
