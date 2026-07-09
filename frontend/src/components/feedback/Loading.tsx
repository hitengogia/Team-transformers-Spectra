import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

export function Loading({ label, className }: { label?: string; className?: string }) {
  return (
    <div className={cn("flex items-center gap-2 text-text-secondary", className)}>
      <Loader2 size={16} className="animate-spin text-spectrum-cold" />
      {label && <span className="font-mono text-xs">{label}</span>}
    </div>
  );
}
