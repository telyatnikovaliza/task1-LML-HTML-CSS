// Иллюстрация подтверждения — файл из Figma как есть (public/illustrations/confirm.svg),
// без наложений и обрезки. Положение и ширина — как в макете 48:2271:
// группа шириной 532 из 402 начинается на 65 px левее экрана и на 159 px ниже верха контента.
export function ConfirmBackdrop() {
  return (
    // Обычный <img>: векторной картинке оптимизация next/image не нужна.
    <img
      src="/illustrations/confirm.svg"
      alt=""
      aria-hidden="true"
      className="pointer-events-none absolute left-[-16.2%] top-40 h-auto w-[132.3%] max-w-none"
    />
  );
}
