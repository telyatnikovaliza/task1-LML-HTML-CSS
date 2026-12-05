import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";
// shadcn/ui-style Button on Radix Slot (asChild). MIT, see THIRD_PARTY.md.
// Хоуми: кнопки-«пилюли», цвета только из токенов app/globals.css.
export const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 rounded-control px-6 text-body transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:opacity-50 disabled:pointer-events-none aria-disabled:cursor-not-allowed",
  {
    variants: {
      variant: {
        default: "bg-primary text-on-primary hover:bg-primary-hover",
        outline: "border border-line bg-canvas text-ink hover:bg-surface",
        light: "bg-canvas text-ink hover:bg-surface",
        surface: "bg-surface text-ink hover:bg-muted",
        ghost: "text-ink hover:bg-surface",
        destructive: "bg-danger text-on-primary",
      },
      size: {
        default: "min-h-12",
        sm: "min-h-10 px-4 text-small",
        lg: "min-h-14",
        icon: "size-10 px-0",
      },
    },
    defaultVariants: { variant: "default", size: "default" },
  },
);
export interface ButtonProps
  extends
    React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}
export function Button({
  className,
  variant,
  size,
  asChild = false,
  ...props
}: ButtonProps) {
  const Comp = asChild ? Slot : "button";
  return (
    <Comp
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  );
}
