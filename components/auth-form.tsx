"use client";

import { useActionState, useState, type FormEvent } from "react";
import { signIn, signUp } from "@/app/login/actions";
import { Field, FormAlert, SubmitButton, fieldA11y } from "@/components/forms";
import { INITIAL_FORM_STATE } from "@/lib/form-state";
import { cn } from "@/lib/utils";
import { validateAuth, type FieldErrors } from "@/lib/validation";

type Mode = "signin" | "signup";

// Вход и регистрация по почте и паролю. Поля проверяются в браузере и ещё раз на сервере.
export function AuthForm() {
  const [mode, setMode] = useState<Mode>("signin");
  const [signInState, signInAction] = useActionState(signIn, INITIAL_FORM_STATE);
  const [signUpState, signUpAction] = useActionState(signUp, INITIAL_FORM_STATE);
  const [clientErrors, setClientErrors] = useState<FieldErrors>({});
  const state = mode === "signin" ? signInState : signUpState;
  const errors = { ...state.fieldErrors, ...clientErrors };

  function checkBeforeSend(event: FormEvent<HTMLFormElement>) {
    const data = new FormData(event.currentTarget);
    const found = validateAuth(
      {
        email: String(data.get("email") ?? ""),
        password: String(data.get("password") ?? ""),
        displayName: String(data.get("displayName") ?? ""),
      },
      mode,
    );
    setClientErrors(found);
    if (Object.keys(found).length > 0) event.preventDefault();
  }

  return (
    <div className="flex flex-col gap-6">
      <div role="tablist" aria-label="Вход или регистрация" className="flex gap-1 rounded-control bg-surface p-1">
        {(["signin", "signup"] as const).map((item) => (
          <button
            key={item}
            type="button"
            role="tab"
            aria-selected={mode === item}
            onClick={() => {
              setMode(item);
              setClientErrors({});
            }}
            className={cn(
              "h-10 flex-1 rounded-control text-small",
              mode === item ? "bg-canvas text-ink" : "text-secondary",
            )}
          >
            {item === "signin" ? "Войти" : "Создать аккаунт"}
          </button>
        ))}
      </div>

      <form
        key={mode}
        action={mode === "signin" ? signInAction : signUpAction}
        onSubmit={checkBeforeSend}
        noValidate
        className="flex flex-col gap-4"
      >
        <FormAlert error={state.error} notice={state.notice} />
        {mode === "signup" ? (
          <Field id="displayName" label="Как тебя зовут" error={errors.displayName}>
            <input
              {...fieldA11y("displayName", errors.displayName)}
              autoComplete="given-name"
              defaultValue={state.values?.displayName}
            />
          </Field>
        ) : null}
        <Field id="email" label="Почта" error={errors.email}>
          <input
            {...fieldA11y("email", errors.email)}
            type="email"
            autoComplete="email"
            defaultValue={state.values?.email}
          />
        </Field>
        <Field id="password" label="Пароль" error={errors.password} hint="Не меньше 8 знаков">
          <input
            {...fieldA11y("password", errors.password)}
            type="password"
            autoComplete={mode === "signin" ? "current-password" : "new-password"}
          />
        </Field>
        <SubmitButton pendingLabel={mode === "signin" ? "Входим…" : "Создаём…"}>
          {mode === "signin" ? "Войти" : "Создать аккаунт"}
        </SubmitButton>
      </form>
    </div>
  );
}
