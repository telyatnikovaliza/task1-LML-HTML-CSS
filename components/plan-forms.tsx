"use client";

import { useActionState, useState, type FormEvent } from "react";
import { deletePlan, updatePlan } from "@/app/plans/actions";
import { PlanToggle } from "@/components/calendar";
import { Field, FormAlert, SubmitButton, fieldA11y } from "@/components/forms";
import { INITIAL_FORM_STATE } from "@/lib/form-state";
import { PLAN_STATUS_LABEL, type Plan, type PlanStatus } from "@/lib/types";
import { validatePlan, type FieldErrors } from "@/lib/validation";

export interface DayOption {
  iso: string;
  label: string;
}

function useClientCheck() {
  const [errors, setErrors] = useState<FieldErrors>({});
  function check(event: FormEvent<HTMLFormElement>) {
    const data = new FormData(event.currentTarget);
    const result = validatePlan({
      date: String(data.get("date") ?? ""),
      time: String(data.get("time") ?? ""),
      status: data.has("status") ? String(data.get("status")) : undefined,
      review: data.has("review") ? String(data.get("review")) : undefined,
    });
    setErrors(result.errors);
    if (Object.keys(result.errors).length > 0) event.preventDefault();
  }
  return { errors, check };
}

export interface PlanEditFormProps {
  plan: Plan;
  date: string;
  time: string;
  days: DayOption[];
}

// Перенос, статус и отзыв «как было?» для своего плана.
export function PlanEditForm({ plan, date, time, days }: PlanEditFormProps) {
  const [state, action] = useActionState(updatePlan, INITIAL_FORM_STATE);
  const { errors: clientErrors, check } = useClientCheck();
  const errors = { ...state.fieldErrors, ...clientErrors };
  const dayOptions = days.some((day) => day.iso === date) ? days : [{ iso: date, label: date }, ...days];
  return (
    <form action={action} onSubmit={check} noValidate className="flex flex-col gap-4">
      <input type="hidden" name="planId" value={plan.id} />
      <FormAlert error={state.error} />
      <div className="grid grid-cols-2 gap-2">
        <Field id="date" label="День" error={errors.date}>
          <select {...fieldA11y("date", errors.date)} defaultValue={state.values?.date ?? date}>
            {dayOptions.map((day) => (
              <option key={day.iso} value={day.iso}>
                {day.label}
              </option>
            ))}
          </select>
        </Field>
        <Field id="time" label="Время" error={errors.time}>
          <input {...fieldA11y("time", errors.time)} type="time" defaultValue={state.values?.time ?? time} />
        </Field>
      </div>
      <Field id="status" label="Статус" error={errors.status}>
        <select {...fieldA11y("status", errors.status)} defaultValue={state.values?.status ?? plan.status}>
          {(Object.keys(PLAN_STATUS_LABEL) as PlanStatus[]).map((status) => (
            <option key={status} value={status}>
              {PLAN_STATUS_LABEL[status]}
            </option>
          ))}
        </select>
      </Field>
      <Field id="review" label="Как было?" error={errors.review} hint="До 500 знаков — увидишь только ты">
        <textarea
          {...fieldA11y("review", errors.review)}
          rows={3}
          defaultValue={state.values?.review ?? plan.review ?? ""}
        />
      </Field>
      <PlanToggle
        name="goesAlone"
        label="Иду одна"
        hint="Хоуми подскажет, где спокойно одной"
        defaultOn={state.values ? state.values.goesAlone === "on" : plan.goesAlone}
      />
      <PlanToggle
        name="isPrivate"
        label="Закрытый план"
        hint="идёшь на спот одна, план никто не увидит"
        defaultOn={state.values ? state.values.isPrivate === "on" : plan.isPrivate}
      />
      <SubmitButton pendingLabel="Сохраняем…">Сохранить</SubmitButton>
    </form>
  );
}

export function PlanDeleteForm({ planId }: { planId: string }) {
  const [state, action] = useActionState(deletePlan, INITIAL_FORM_STATE);
  return (
    <form action={action} className="flex flex-col gap-3">
      <input type="hidden" name="planId" value={planId} />
      <FormAlert error={state.error} />
      <SubmitButton variant="outline" pendingLabel="Удаляем…">
        Удалить план
      </SubmitButton>
    </form>
  );
}
