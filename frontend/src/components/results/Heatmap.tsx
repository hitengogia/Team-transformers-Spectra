import { ImageOff } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * `heatmap` is `null` for every agent today (see src/types/agent.ts docs).
 * This renders the reserved slot honestly — an empty state that explains
 * why, not a fake placeholder image — so it doesn't look like a bug once
 * heatmaps actually start arriving.
 */
export function Heatmap({ src, className }: { src: string | null; className?: string }) {
  if (!src) {
    return (
      <div
        className={cn(
          "flex aspect-video w-full flex-col items-center justify-center gap-2 rounded-sm border border-dashed border-border-hairline bg-bg-raised/40 text-text-tertiary",
          className
        )}
      >
        <ImageOff size={20} />
        <p className="font-mono text-[11px]">Heatmap not yet available for this agent</p>
      </div>
    );
  }

  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt="Forensic heatmap overlay" className={cn("w-full rounded-sm", className)} />;
}
