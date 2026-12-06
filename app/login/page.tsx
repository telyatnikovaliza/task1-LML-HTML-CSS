import { redirect } from "next/navigation";
import { AuthForm } from "@/components/auth-form";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "Вход · Хоуми" };

export default async function LoginPage() {
  const supabase = await createClient();
  if (supabase) {
    const { data } = await supabase.auth.getUser();
    if (data.user) redirect("/");
  }
  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center gap-8 px-4 py-10">
      <div className="flex flex-col gap-3">
        <h1 className="font-display text-display uppercase">Хоуми</h1>
        <p className="text-body text-secondary">
          Свои места в новом районе — в своём темпе. Войди, чтобы видеть свои планы.
        </p>
      </div>
      {supabase ? null : (
        <p role="status" className="rounded-card bg-surface p-4 text-caption">
          База пока не подключена: вход заработает, когда в .env.local появятся адрес проекта и
          publishable key Supabase.
        </p>
      )}
      <AuthForm />
    </main>
  );
}
