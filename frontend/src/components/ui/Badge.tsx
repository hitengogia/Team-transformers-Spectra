import { HTMLAttributes, forwardRef } from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1.5 rounded-sm border px-2 py-0.5 font-mono text-[11px] uppercase tracking-wide",
  {
    variants: {
      variant: {
        neutral: "border-border-hairline bg-bg-raised text-text-secondary",
        real: "border-signal-real/40 bg-signal-real/10 text-signal-real",
        fake: "border-signal-fake/40 bg-signal-fake/10 text-signal-fake",
        info: "border-spectrum-cold/40 bg-spectrum-cold/10 text-spectrum-cold",
      },
    },
    defaultVariants: { variant: "neutral" },
  }
);

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement>, VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}
