import Link from "next/link";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export interface SkeletonProps {
  className?: string;
}

// Серая плашка-заглушка на время загрузки.
export function Skeleton({ className }: SkeletonProps) {
  return (
    <div
      aria-hidden="true"
      className={cn("animate-pulse rounded-card bg-surface", className)}
    />
  );
}

export interface LoadingAnnouncementProps {
  label: string;
}

// Текст для скринридера: на экране видны только плашки.
export function LoadingAnnouncement({ label }: LoadingAnnouncementProps) {
  return (
    <p role="status" className="sr-only">
      {label}
    </p>
  );
}

export interface ErrorMessageProps {
  title: string;
  text: string;
  retryHref: string;
}

export function ErrorMessage({ title, text, retryHref }: ErrorMessageProps) {
  return (
    <section
      role="alert"
      className="flex flex-col items-start gap-4 rounded-container bg-surface p-6"
    >
      <h2 className="font-display text-title uppercase">{title}</h2>
      <p className="text-body text-secondary">{text}</p>
      <Button asChild>
        <Link href={retryHref}>Повторить</Link>
      </Button>
    </section>
  );
}
