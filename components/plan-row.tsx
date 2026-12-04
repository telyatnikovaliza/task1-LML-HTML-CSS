import { formatPlanDay } from "@/lib/format";

export interface PlanRowProps {
  spotName: string;
  startsAt: string;
  goingAlone: boolean;
}

export function PlanRow({ spotName, startsAt, goingAlone }: PlanRowProps) {
  const { day, time } = formatPlanDay(startsAt);
  return (
    <article className="flex items-center gap-3 rounded-card bg-surface p-3 shadow-card">
      <p className="flex min-w-16 flex-col items-center rounded-control bg-ink px-3 py-2 text-on-primary">
        <span className="text-title font-semibold leading-none">{day}</span>
        <span className="text-caption">{time}</span>
      </p>
      <div>
        <h3 className="text-body font-semibold">{spotName}</h3>
        <p className="text-caption text-secondary">
          {goingAlone ? "идёшь одна" : "идёшь с компанией"}
        </p>
      </div>
    </article>
  );
}
