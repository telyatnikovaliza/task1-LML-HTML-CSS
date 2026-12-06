// Цена с рублём. В Helvetica нет знака ₽, браузер берёт его из другого шрифта —
// поэтому знак нарисован линиями в цвет текста и по высоте цифр (cap height).
export function RubleSign() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 10 14"
      className="inline-block h-[0.72em] w-auto align-baseline"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.25"
    >
      <path d="M3 14V0.6h3.3a3.55 3.55 0 0 1 0 7.1H0.8M0.8 10.9h6" />
    </svg>
  );
}

export function Price({ rub }: { rub: number }) {
  return (
    <span aria-label={rub === 0 ? "0 рублей" : `до ${rub} рублей`}>
      <span aria-hidden="true">
        {rub === 0 ? "0" : `до ${rub}`} <RubleSign />
      </span>
    </span>
  );
}
