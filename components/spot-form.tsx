"use client";

import { useActionState, useState } from "react";
import { createSpot, deleteSpot, updateSpot } from "@/app/curator/actions";
import { Field, FormAlert, SubmitButton, fieldA11y } from "@/components/forms";
import { INITIAL_FORM_STATE } from "@/lib/form-state";
import type { Spot } from "@/lib/types";
import { validateSpot, type FieldErrors, type SpotInput } from "@/lib/validation";

const ART_LABEL = { park: "парк", books: "книги", market: "рынок" } as const;

function readSpotInput(form: HTMLFormElement): SpotInput {
  const data = new FormData(form);
  const get = (name: string) => String(data.get(name) ?? "");
  return {
    name: get("name"),
    category: get("category"),
    tags: get("tags"),
    opensAt: get("opensAt"),
    closesAt: get("closesAt"),
    priceRub: get("priceRub"),
    walkMinutes: get("walkMinutes"),
    features: get("features"),
    art: get("art"),
  };
}

// Форма спота для куратора: создание (без spot) и правка (со spot).
export function SpotForm({ spot }: { spot?: Spot }) {
  const [state, action] = useActionState(spot ? updateSpot : createSpot, INITIAL_FORM_STATE);
  const [clientErrors, setClientErrors] = useState<FieldErrors>({});
  const errors = { ...state.fieldErrors, ...clientErrors };
  const value = (name: string, fallback: string) => state.values?.[name] ?? fallback;

  return (
    <form
      action={action}
      noValidate
      onSubmit={(event) => {
        const result = validateSpot(readSpotInput(event.currentTarget));
        setClientErrors(result.errors);
        if (!result.values) event.preventDefault();
      }}
      className="flex flex-col gap-4"
    >
      {spot ? <input type="hidden" name="spotId" value={spot.id} /> : null}
      <FormAlert error={state.error} />
      <Field id="name" label="Название" error={errors.name}>
        <input {...fieldA11y("name", errors.name)} defaultValue={value("name", spot?.name ?? "")} />
      </Field>
      <Field id="category" label="Категория" error={errors.category} hint="например: сквер, кафе, библиотека">
        <input {...fieldA11y("category", errors.category)} defaultValue={value("category", spot?.category ?? "")} />
      </Field>
      <div className="grid grid-cols-2 gap-2">
        <Field id="opensAt" label="Открывается" error={errors.opensAt}>
          <input {...fieldA11y("opensAt", errors.opensAt)} type="time" defaultValue={value("opensAt", spot?.opensAt ?? "09:00")} />
        </Field>
        <Field id="closesAt" label="Закрывается" error={errors.closesAt}>
          <input {...fieldA11y("closesAt", errors.closesAt)} type="time" defaultValue={value("closesAt", spot?.closesAt ?? "21:00")} />
        </Field>
        <Field id="priceRub" label="Цена, ₽" error={errors.priceRub} hint="0 — бесплатно">
          <input
            {...fieldA11y("priceRub", errors.priceRub)}
            inputMode="numeric"
            defaultValue={value("priceRub", String(spot?.priceRub ?? 0))}
          />
        </Field>
        <Field id="walkMinutes" label="Пешком, мин" error={errors.walkMinutes}>
          <input
            {...fieldA11y("walkMinutes", errors.walkMinutes)}
            inputMode="numeric"
            defaultValue={value("walkMinutes", String(spot?.walkMinutes ?? 10))}
          />
        </Field>
      </div>
      <Field id="tags" label="Теги через запятую" error={errors.tags} hint="тихо, бесплатно">
        <input {...fieldA11y("tags", errors.tags)} defaultValue={value("tags", spot?.tags.join(", ") ?? "")} />
      </Field>
      <Field id="features" label="Особенности через запятую" error={errors.features} hint="розетки, wi-fi">
        <input
          {...fieldA11y("features", errors.features)}
          defaultValue={value("features", spot?.features.join(", ") ?? "")}
        />
      </Field>
      <Field id="art" label="Обложка без фото" error={errors.art}>
        <select {...fieldA11y("art", errors.art)} defaultValue={value("art", spot?.art ?? "park")}>
          {(Object.keys(ART_LABEL) as (keyof typeof ART_LABEL)[]).map((art) => (
            <option key={art} value={art}>
              {ART_LABEL[art]}
            </option>
          ))}
        </select>
      </Field>
      <SubmitButton pendingLabel="Сохраняем…">{spot ? "Сохранить" : "Добавить спот"}</SubmitButton>
    </form>
  );
}

export function SpotDeleteForm({ spotId }: { spotId: string }) {
  const [state, action] = useActionState(deleteSpot, INITIAL_FORM_STATE);
  return (
    <form action={action} className="flex flex-col gap-3">
      <input type="hidden" name="spotId" value={spotId} />
      <FormAlert error={state.error} />
      <SubmitButton variant="outline" pendingLabel="Удаляем…">
        Удалить спот
      </SubmitButton>
    </form>
  );
}
