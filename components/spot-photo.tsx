import Image from "next/image";
import type { SpotPhoto as SpotPhotoData } from "@/lib/mock-data";

export interface SpotPhotoProps {
  photo: SpotPhotoData;
  // Первый экран (спот дня, шапка спота) — грузим сразу, без ленивой загрузки.
  priority?: boolean;
  sizes: string;
}

// Фото спота на всю площадь родителя (у родителя relative и overflow-hidden)
// и затемнение снизу, чтобы белый текст поверх читался.
export function SpotPhoto({ photo, priority = false, sizes }: SpotPhotoProps) {
  return (
    <>
      <Image
        src={photo.src}
        alt={photo.alt}
        fill
        priority={priority}
        sizes={sizes}
        className="object-cover"
      />
      <span
        aria-hidden="true"
        className="absolute inset-0 bg-linear-to-t from-primary/70 via-primary/10 to-transparent"
      />
    </>
  );
}
