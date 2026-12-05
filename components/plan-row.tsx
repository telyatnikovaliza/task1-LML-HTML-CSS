import { formatPlanDay } from "@/lib/format";

export interface PlanRowProps {
  spotName: string;
  startsAt: string;
  goingAlone: boolean;
}

export function PlanRow({ spotName, startsAt, goingAlone }: PlanRowProps) {
  const { day, time } = formatPlanDay(startsAt);
  return (
    <article className="flex items-center gap-3 rounded-card bg-surface p-3">
      <p className="flex min-w-14 flex-col items-center rounded-card bg-primary px-2 py-2 text-on-primary">
        <span className="font-display text-body uppercase">{day}</span>
        <span className="text-caption">{time}</span>
      </p>
      <div className="flex flex-col gap-1">
        <h3 className="text-body">{spotName}</h3>
        <p className="text-caption text-tertiary">
          {goingAlone ? "идёшь одна" : "идёшь с компанией"}
        </p>
      </div>
    </article>
  );
}
