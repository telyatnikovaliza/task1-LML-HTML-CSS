"use server";

import { redirect } from "next/navigation";
import { friendlyAuthError } from "@/lib/errors";
import { NO_DATABASE, readForm, type FormState } from "@/lib/form-state";
import { createClient } from "@/lib/supabase/server";
import { validateAuth } from "@/lib/validation";

export async function signIn(_prev: FormState, formData: FormData): Promise<FormState> {
  const values = readForm(formData, ["email", "password"]);
  const fieldErrors = validateAuth({ email: values.email, password: values.password }, "signin");
  const safeValues = { email: values.email };
  if (Object.keys(fieldErrors).length > 0) return { fieldErrors, values: safeValues };

  const supabase = await createClient();
  if (!supabase) return { error: NO_DATABASE, values: safeValues };
  const { error } = await supabase.auth.signInWithPassword({
    email: values.email.trim(),
    password: values.password,
  });
  if (error) return { error: friendlyAuthError(error), values: safeValues };
  redirect("/");
}

export async function signUp(_prev: FormState, formData: FormData): Promise<FormState> {
  const values = readForm(formData, ["displayName", "email", "password"]);
  const fieldErrors = validateAuth(
    { email: values.email, password: values.password, displayName: values.displayName },
    "signup",
  );
  const safeValues = { email: values.email, displayName: values.displayName };
  if (Object.keys(fieldErrors).length > 0) return { fieldErrors, values: safeValues };

  const supabase = await createClient();
  if (!supabase) return { error: NO_DATABASE, values: safeValues };
  // В метаданные — только имя. Роль база ставит сама (newbie), из формы её не взять.
  const { data, error } = await supabase.auth.signUp({
    email: values.email.trim(),
    password: values.password,
    options: { data: { display_name: values.displayName.trim() } },
  });
  if (error) return { error: friendlyAuthError(error), values: safeValues };
  if (!data.session) {
    return { notice: "Почти готово: открой письмо от Supabase и подтверди почту, потом войди.", values: safeValues };
  }
  redirect("/");
}

export async function signOut(): Promise<void> {
  const supabase = await createClient();
  if (supabase) await supabase.auth.signOut();
  redirect("/login");
}
