// Адрес проекта и publishable key. Оба попадают в браузер, поэтому здесь только они:
// secret key (sb_secret_…) в коде Хоуми не используется вообще.
export interface SupabaseEnv {
  url: string;
  key: string;
}

export function supabaseEnv(): SupabaseEnv | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return null;
  return { url, key };
}
