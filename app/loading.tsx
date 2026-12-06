import { LoadingAnnouncement, Skeleton } from "@/components/screen-states";

export default function HomeLoading() {
  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col gap-6 px-4 pb-32 pt-6">
      <LoadingAnnouncement label="Загружаем район…" />
      <div className="flex items-center gap-3">
        <Skeleton className="size-12 rounded-full" />
        <div className="flex flex-1 flex-col items-center gap-2">
          <Skeleton className="h-5 w-32" />
          <Skeleton className="h-3 w-24" />
        </div>
        <Skeleton className="h-10 w-20 rounded-control" />
      </div>
      <Skeleton className="h-6 w-3/4" />
      <Skeleton className="h-80 rounded-container" />
      <Skeleton className="h-5 w-32" />
      <Skeleton className="h-16" />
    </main>
  );
}
