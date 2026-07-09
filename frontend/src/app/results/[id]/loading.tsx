import { AgentCardSkeleton } from "@/components/feedback/Skeleton";

export default function ResultsLoading() {
  return (
    <main className="mx-auto max-w-3xl px-6 py-16">
      <div className="space-y-4">
        <AgentCardSkeleton />
        <AgentCardSkeleton />
      </div>
    </main>
  );
}
