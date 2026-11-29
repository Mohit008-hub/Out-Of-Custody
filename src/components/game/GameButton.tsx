import { cva, type VariantProps } from "class-variance-authority";
import type { ButtonHTMLAttributes } from "react";

import { cn } from "@/lib/utils";

const gameButton = cva(
  "inline-flex items-center justify-center gap-2 font-display uppercase tracking-[0.18em] transition-all duration-200 disabled:pointer-events-none disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
  {
    variants: {
      variant: {
        gold: "bg-primary text-primary-foreground hover:brightness-110 shadow-[0_0_28px_-6px_var(--gold)]",
        outline: "border border-primary/60 text-gold hover:bg-gold-soft hover:border-primary",
        ghost: "text-muted-foreground hover:text-foreground",
        danger: "border border-danger/70 text-danger hover:bg-danger/10",
      },
      size: {
        sm: "h-9 px-4 text-[11px]",
        md: "h-11 px-6 text-xs",
        lg: "h-14 px-9 text-sm",
      },
    },
    defaultVariants: { variant: "gold", size: "md" },
  },
);

type Props = ButtonHTMLAttributes<HTMLButtonElement> & VariantProps<typeof gameButton>;

export function GameButton({ className, variant, size, ...rest }: Props) {
  return <button className={cn(gameButton({ variant, size }), className)} {...rest} />;
}
