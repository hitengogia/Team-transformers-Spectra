import { cn } from "@/lib/utils";

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("animate-pulse rounded-sm bg-bg-raised", className)} />;
}

/** Matches AgentCard's layout so results screens don't jump when data lands. */
export function AgentCardSkeleton() {
  return (
    <div className="space-y-3 rounded-sm border border-border-hairline bg-bg-panel p-4">
      <div className="flex items-center justify-between">
        <Skeleton className="h-4 w-32" />
        <Skeleton className="h-5 w-14" />
      </div>
      <Skeleton className="h-2.5 w-full" />
      <Skeleton className="h-3 w-5/6" />
      <Skeleton className="h-3 w-2/3" />
    </div>
  );
}
