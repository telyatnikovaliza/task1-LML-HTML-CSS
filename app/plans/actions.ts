"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireSession } from "@/lib/data";
import { friendlyDbError } from "@/lib/errors";
import { readForm, type FormState } from "@/lib/form-state";
import { validatePlan } from "@/lib/validation";

const PLAN_FIELDS = ["planId", "spotId", "date", "time", "status", "review", "goesAlone", "isPrivate"];

export async function createPlan(_prev: FormState, formData: FormData): Promise<FormState> {
  const values = readForm(formData, PLAN_FIELDS);
  const check = validatePlan({ date: values.date, time: values.time });
  if (!check.startsAt || Object.keys(check.errors).length > 0) {
    return { fieldErrors: check.errors, values };
  }
  const { supabase, profile } = await requireSession();
  const { data, error } = await supabase
    .from("plans")
    .insert({
      user_id: profile.id,
      spot_id: values.spotId,
      starts_at: check.startsAt,
      goes_alone: values.goesAlone === "on",
      is_private: values.isPrivate === "on",
    })
    .select("id")
    .single();
  if (error || !data) return { error: friendlyDbError(error), values };
  revalidatePath("/", "layout");
  // Сразу на экран «Готово, ты идёшь…» (Figma 48:2271).
  redirect(`/plans/${data.id}/done`);
}

export async function updatePlan(_prev: FormState, formData: FormData): Promise<FormState> {
  const values = readForm(formData, PLAN_FIELDS);
  const check = validatePlan({
    date: values.date,
    time: values.time,
    status: values.status,
    review: values.review,
  });
  if (!check.startsAt || Object.keys(check.errors).length > 0) {
    return { fieldErrors: check.errors, values };
  }
  const { supabase } = await requireSession();
  // .select() возвращает изменённые строки: пустой ответ значит, что план чужой или удалён.
  const { data, error } = await supabase
    .from("plans")
    .update({
      starts_at: check.startsAt,
      status: values.status,
      review: values.review.trim() || null,
      goes_alone: values.goesAlone === "on",
      is_private: values.isPrivate === "on",
    })
    .eq("id", values.planId)
    .select("id");
  if (error) return { error: friendlyDbError(error), values };
  if (!data || data.length === 0) return { error: friendlyDbError({ code: "PGRST116" }), values };
  revalidatePath("/", "layout");
  redirect("/plans");
}

export async function deletePlan(_prev: FormState, formData: FormData): Promise<FormState> {
  const values = readForm(formData, ["planId"]);
  const { supabase } = await requireSession();
  const { data, error } = await supabase.from("plans").delete().eq("id", values.planId).select("id");
  if (error) return { error: friendlyDbError(error) };
  if (!data || data.length === 0) return { error: friendlyDbError({ code: "PGRST116" }) };
  revalidatePath("/", "layout");
  redirect("/plans");
}
