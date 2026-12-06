"use client";

import { useFormStatus } from "react-dom";
import type { ReactNode } from "react";
import { Button, type ButtonProps } from "@/components/ui/button";
import type { FriendlyError } from "@/lib/errors";
import { cn } from "@/lib/utils";

export interface FieldProps {
  id: string;
  label: string;
  error?: string;
  hint?: string;
  children: ReactNode;
}

// Подпись, поле и текст ошибки под ним. Ошибка связана с полем через aria-describedby.
export function Field({ id, label, error, hint, children }: FieldProps) {
  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={id} className="text-caption text-secondary">
        {label}
      </label>
      {children}
      {error ? (
        <p id={`${id}-error`} className="text-caption text-danger">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="text-caption text-tertiary">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

// Атрибуты для поля с возможной ошибкой.
export function fieldA11y(id: string, error?: string) {
  return {
    id,
    name: id,
    "aria-invalid": error ? true : undefined,
    "aria-describedby": error ? `${id}-error` : undefined,
  } as const;
}

export interface FormAlertProps {
  error?: FriendlyError;
  notice?: string;
}

// Ошибка сервера на языке интерфейса: что случилось и что делать дальше.
export function FormAlert({ error, notice }: FormAlertProps) {
  if (error) {
    return (
      <div role="alert" className="flex flex-col gap-2 rounded-card border border-danger p-4">
        <p className="text-body">{error.title}</p>
        <p className="text-caption text-secondary">{error.hint}</p>
      </div>
    );
  }
  if (notice) {
    return (
      <p role="status" className="rounded-card bg-surface p-4 text-caption">
        {notice}
      </p>
    );
  }
  return null;
}

export interface SubmitButtonProps extends ButtonProps {
  pendingLabel: string;
}

// Кнопка отправки: пока сервер отвечает, неактивна и говорит, что происходит.
export function SubmitButton({ children, pendingLabel, className, ...props }: SubmitButtonProps) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" disabled={pending} className={cn("w-full", className)} {...props}>
      {pending ? pendingLabel : children}
    </Button>
  );
}
