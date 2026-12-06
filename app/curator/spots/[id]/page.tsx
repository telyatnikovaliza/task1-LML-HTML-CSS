import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeftIcon } from "@/components/icons";
import { ErrorMessage } from "@/components/screen-states";
import { SpotDeleteForm, SpotForm } from "@/components/spot-form";
import { getSpot, requireSession } from "@/lib/data";
import { friendlyDbError } from "@/lib/errors";

interface CuratorSpotPageProps {
  params: Promise<{ id: string }>;
}

export default async function CuratorSpotPage({ params }: CuratorSpotPageProps) {
  const { id } = await params;
  const { supabase, profile } = await requireSession();
  if (profile.role !== "curator") redirect("/curator");
  const result = await getSpot(supabase, id);
  if (!result.error && !result.data) notFound();

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col gap-6 px-4 pb-16 pt-6">
      <Link
        href="/curator"
        aria-label="Назад к спотам района"
        className="flex size-10 items-center justify-center rounded-full bg-surface"
      >
        <ArrowLeftIcon className="size-5" />
      </Link>
      {result.error || !result.data ? (
        <ErrorMessage
          title="Не получилось открыть спот"
          text={friendlyDbError(result.error).hint}
          retryHref={`/curator/spots/${id}`}
        />
      ) : (
        <>
          <h1 className="font-display text-title uppercase">{result.data.name}</h1>
          <SpotForm spot={result.data} />
          <SpotDeleteForm spotId={result.data.id} />
        </>
      )}
    </main>
  );
}
