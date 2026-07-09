import { HTMLAttributes, forwardRef } from "react";
import { cn } from "@/lib/utils";

/**
 * Base panel surface. Plain rectangle by default — the "evidence tag" clip
 * corner (see docs/DESIGN.md) is opt-in via `tag`, since not every panel
 * (e.g. a settings card) should carry the forensic-evidence visual
 * metaphor, only ones that actually represent agent evidence.
 */
export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  tag?: boolean;
}

export const Card = forwardRef<HTMLDivElement, CardProps>(
  ({ className, tag = false, ...props }, ref) => (
    <div
      ref={ref}
      className={cn(
        "rounded-sm border border-border-hairline bg-bg-panel",
        tag && "evidence-tag",
        className
      )}
      {...props}
    />
  )
);
Card.displayName = "Card";

export const CardHeader = forwardRef<HTMLDivElement, HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <div ref={ref} className={cn("flex items-center justify-between gap-3 p-4 pb-3", className)} {...props} />
  )
);
CardHeader.displayName = "CardHeader";

export const CardContent = forwardRef<HTMLDivElement, HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => <div ref={ref} className={cn("px-4 pb-4", className)} {...props} />
);
CardContent.displayName = "CardContent";
