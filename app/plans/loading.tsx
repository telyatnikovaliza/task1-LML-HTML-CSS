import { LoadingAnnouncement, Skeleton } from "@/components/screen-states";

export default function PlansLoading() {
  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col gap-4 px-4 pb-32 pt-6">
      <LoadingAnnouncement label="Загружаем календарь…" />
      <div className="flex items-center justify-between">
        <div className="flex flex-col gap-2">
          <Skeleton className="h-6 w-36" />
          <Skeleton className="h-3 w-44" />
        </div>
        <Skeleton className="size-10 rounded-full" />
      </div>
      <div className="flex gap-1">
        {[0, 1, 2, 3, 4, 5, 6].map((index) => (
          <Skeleton key={index} className="h-17 flex-1 rounded-cell" />
        ))}
      </div>
      <Skeleton className="h-21 rounded-container" />
      <Skeleton className="h-14" />
      <Skeleton className="h-14" />
    </main>
  );
}
