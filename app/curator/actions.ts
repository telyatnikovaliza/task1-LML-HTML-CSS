"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireSession } from "@/lib/data";
import { friendlyDbError } from "@/lib/errors";
import { readForm, type FormState } from "@/lib/form-state";
import { validateSpot, type SpotInput } from "@/lib/validation";

const SPOT_FIELDS = [
  "spotId",
  "name",
  "category",
  "tags",
  "opensAt",
  "closesAt",
  "priceRub",
  "walkMinutes",
  "features",
  "art",
];

const NOT_CURATOR = {
  title: "Это может только куратор района",
  hint: "Войди под аккаунтом куратора или вернись на главную.",
};

// Роль проверяется дважды: здесь, на сервере, и политиками RLS в базе.
export async function createSpot(_prev: FormState, formData: FormData): Promise<FormState> {
  const values = readForm(formData, SPOT_FIELDS);
  const check = validateSpot(values as unknown as SpotInput);
  if (!check.values) return { fieldErrors: check.errors, values };
  const { supabase, profile } = await requireSession();
  if (profile.role !== "curator") return { error: NOT_CURATOR, values };
  const { error } = await supabase.from("spots").insert(check.values);
  if (error) return { error: friendlyDbError(error), values };
  revalidatePath("/", "layout");
  redirect("/curator?saved=created");
}

export async function updateSpot(_prev: FormState, formData: FormData): Promise<FormState> {
  const values = readForm(formData, SPOT_FIELDS);
  const check = validateSpot(values as unknown as SpotInput);
  if (!check.values) return { fieldErrors: check.errors, values };
  const { supabase, profile } = await requireSession();
  if (profile.role !== "curator") return { error: NOT_CURATOR, values };
  const { data, error } = await supabase
    .from("spots")
    .update(check.values)
    .eq("id", values.spotId)
    .select("id");
  if (error) return { error: friendlyDbError(error), values };
  if (!data || data.length === 0) return { error: friendlyDbError({ code: "PGRST116" }), values };
  revalidatePath("/", "layout");
  redirect("/curator?saved=updated");
}

export async function deleteSpot(_prev: FormState, formData: FormData): Promise<FormState> {
  const values = readForm(formData, ["spotId"]);
  const { supabase, profile } = await requireSession();
  if (profile.role !== "curator") return { error: NOT_CURATOR };
  const { data, error } = await supabase.from("spots").delete().eq("id", values.spotId).select("id");
  if (error) return { error: friendlyDbError(error) };
  if (!data || data.length === 0) return { error: friendlyDbError({ code: "PGRST116" }) };
  revalidatePath("/", "layout");
  redirect("/curator?saved=deleted");
}
