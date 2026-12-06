import { LoadingAnnouncement, Skeleton } from "@/components/screen-states";

export default function SpotLoading() {
  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col gap-6 pb-32">
      <LoadingAnnouncement label="Загружаем спот…" />
      <Skeleton className="h-96 rounded-none" />
      <div className="flex flex-col gap-6 px-4">
        <div className="grid grid-cols-3 gap-2">
          {[0, 1, 2].map((index) => (
            <Skeleton key={index} className="h-16" />
          ))}
        </div>
        <Skeleton className="h-5 w-40" />
        <Skeleton className="h-12" />
        <Skeleton className="h-12" />
      </div>
    </main>
  );
}
