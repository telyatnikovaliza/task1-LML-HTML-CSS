import { redirect } from "next/navigation";
import { createClient, type ServerClient } from "@/lib/supabase/server";
import { mapPlan, mapSpot, type PlanRowData, type SpotRow } from "@/lib/mappers";
import type { Plan, Profile, Spot, UserRole } from "@/lib/types";
import type { DbErrorLike } from "@/lib/errors";

const SPOT_COLUMNS =
  "id, name, category, tags, opens_at, closes_at, price_rub, walk_minutes, features, art, photo_path, photo_alt";
const PLAN_COLUMNS = "id, spot_id, starts_at, goes_alone, is_private, status, review, spots(name)";

// Результат чтения: данные или ошибка, которую экран покажет понятным текстом.
export type Loaded<T> = { data: T; error: null } | { data: null; error: DbErrorLike };

export interface Session {
  supabase: ServerClient;
  profile: Profile;
}

// Только для вошедших: иначе — на страницу входа. Роль берётся из таблицы profiles,
// а не из браузера, поэтому подменить её нельзя.
export async function requireSession(): Promise<Session> {
  const supabase = await createClient();
  if (!supabase) redirect("/login");
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) redirect("/login");
  const { data } = await supabase
    .from("profiles")
    .select("id, display_name, role")
    .eq("id", auth.user.id)
    .single();
  return {
    supabase,
    profile: {
      id: auth.user.id,
      displayName: data?.display_name ?? auth.user.email?.split("@")[0] ?? "",
      role: (data?.role as UserRole | undefined) ?? "newbie",
    },
  };
}

export async function listSpots(supabase: ServerClient): Promise<Loaded<Spot[]>> {
  const { data, error } = await supabase.from("spots").select(SPOT_COLUMNS).order("created_at");
  if (error) return { data: null, error };
  return { data: (data as SpotRow[]).map(mapSpot), error: null };
}

export async function getSpot(supabase: ServerClient, id: string): Promise<Loaded<Spot | null>> {
  const { data, error } = await supabase.from("spots").select(SPOT_COLUMNS).eq("id", id).maybeSingle();
  if (error) return { data: null, error };
  return { data: data ? mapSpot(data as SpotRow) : null, error: null };
}

// Свои планы с даты from (включительно). RLS вернёт только планы вошедшего пользователя.
export async function listMyPlans(supabase: ServerClient, fromIso: string): Promise<Loaded<Plan[]>> {
  const { data, error } = await supabase
    .from("plans")
    .select(PLAN_COLUMNS)
    .gte("starts_at", `${fromIso}T00:00:00+03:00`)
    .order("starts_at")
    .limit(50);
  if (error) return { data: null, error };
  return { data: (data as unknown as PlanRowData[]).map(mapPlan), error: null };
}

export async function getPlan(supabase: ServerClient, id: string): Promise<Loaded<Plan | null>> {
  const { data, error } = await supabase.from("plans").select(PLAN_COLUMNS).eq("id", id).maybeSingle();
  if (error) return { data: null, error };
  return { data: data ? mapPlan(data as unknown as PlanRowData) : null, error: null };
}

export async function spotPlanCounts(supabase: ServerClient): Promise<Loaded<Record<string, number>>> {
  const { data, error } = await supabase.rpc("spot_plan_counts");
  if (error) return { data: null, error };
  const counts: Record<string, number> = {};
  for (const row of (data ?? []) as { spot_id: string; plans_count: number }[]) {
    counts[row.spot_id] = row.plans_count;
  }
  return { data: counts, error: null };
}
