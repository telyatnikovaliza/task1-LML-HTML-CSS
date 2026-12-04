import { PlanRow } from "@/components/plan-row";
import { SpotCard } from "@/components/spot-card";
import {
  currentUser,
  findSpot,
  nearestPlan,
  spotOfDay,
} from "@/lib/mock-data";

export default function Home() {
  const planSpot = findSpot(nearestPlan.spotId);
  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col gap-8 px-4 py-6">
      <header className="flex items-center gap-3">
        <span
          aria-hidden="true"
          className="flex size-12 items-center justify-center rounded-full border-2 border-primary bg-surface text-title font-semibold"
        >
          {currentUser.name[0]}
        </span>
        <div className="flex-1 text-center">
          <p className="text-title font-semibold">{currentUser.district}</p>
          <p className="text-caption text-secondary">
            {currentUser.weekInDistrict}-я неделя в районе
          </p>
        </div>
        <span aria-hidden="true" className="size-12" />
      </header>

      <h1 className="text-title font-semibold uppercase leading-tight">
        <span className="block">Привет, {currentUser.name}!</span>{" "}
        <span className="block">Куда пойдём сегодня?</span>
      </h1>

      <SpotCard spot={spotOfDay} />

      <section aria-labelledby="nearest-plan" className="flex flex-col gap-3">
        <h2 id="nearest-plan" className="text-title">
          Ближайший план:
        </h2>
        {planSpot ? (
          <PlanRow
            spotName={planSpot.name}
            startsAt={nearestPlan.startsAt}
            goingAlone={nearestPlan.goingAlone}
          />
        ) : (
          <p className="text-body text-secondary">Планов пока нет.</p>
        )}
      </section>
    </main>
  );
}
