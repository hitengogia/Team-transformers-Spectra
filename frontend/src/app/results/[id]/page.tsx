"use client";

import Link from "next/link";
import { mockAnalysisById, mockFakeImageAnalysis } from "@/mocks/mockAnalysis";
import { useAnalysisContext } from "@/context/AnalysisContext";
import { deriveOverallVerdict } from "@/lib/analysis";
import { isDireFeatures } from "@/types/agent";
import { AgentCard } from "@/components/results/AgentCard";
import { OverallSummary } from "@/components/results/OverallSummary";
import { AgentCardSkeleton } from "@/components/feedback/Skeleton";
import { ErrorState } from "@/components/feedback/ErrorBoundary";
import { Button } from "@/components/ui/Button";
import { ConfidenceComparisonChart } from "@/components/charts/ConfidenceComparisonChart";
import { AgentRadarChart } from "@/components/charts/AgentRadarChart";
import { ConfidenceTimelineChart } from "@/components/charts/ConfidenceTimelineChart";
import { CheckpointScoresChart } from "@/components/charts/CheckpointScoresChart";
import { ReportActions } from "@/components/report/ReportActions";

export default function ResultsPage({ params }: { params: { id: string } }) {
  const { job } = useAnalysisContext();
  const isLive = params.id === "live";

  // Live job wired to AnalysisContext (Phase 4/5's real upload flow) takes
  // priority; any other id resolves against mock data, falling back to a
  // known-good sample so this route never 404s on a typo'd demo id.
  const analysis = isLive ? job.result : (mockAnalysisById[params.id] ?? mockFakeImageAnalysis);
  const isDemo = !isLive;

  if (isLive && (job.status === "idle" || job.status === "uploading" || job.status === "analyzing")) {
    return (
      <main className="mx-auto max-w-3xl px-6 py-16">
        <p className="font-mono text-xs uppercase tracking-widest text-text-tertiary">Analysis Results</p>
        <h1 className="mt-2 font-display text-3xl text-text-primary">No completed analysis yet</h1>
        <p className="mt-3 text-text-secondary">
          {job.status === "idle"
            ? "Start an investigation from the dashboard to see results here."
            : "Your analysis is still running — head back to watch its progress."}
        </p>
        <Link href="/dashboard" className="mt-4 inline-block">
          <Button variant="secondary">Back to dashboard</Button>
        </Link>
      </main>
    );
  }

  if (isLive && job.status === "error") {
    return (
      <main className="mx-auto max-w-3xl px-6 py-16">
        <p className="font-mono text-xs uppercase tracking-widest text-text-tertiary">Analysis Results</p>
        <h1 className="mt-2 font-display text-3xl text-text-primary">Analysis failed</h1>
        <div className="mt-4">
          <ErrorState message={job.error?.message ?? "Something went wrong."} />
        </div>
        <Link href="/dashboard" className="mt-4 inline-block">
          <Button variant="secondary">Back to dashboard</Button>
        </Link>
      </main>
    );
  }

  if (!analysis) {
    return (
      <main className="mx-auto max-w-3xl px-6 py-16">
        <AgentCardSkeleton />
      </main>
    );
  }

  const agents = Object.entries(analysis).filter(([name]) => name !== "fusion");
  const verdict = deriveOverallVerdict(analysis);
  const direResult = analysis.diffusion_agent_dire;
  const direFeatures = direResult && isDireFeatures(direResult.features) ? direResult.features : null;
  const totalTimeMs =
    isLive && job.startedAt && job.finishedAt ? job.finishedAt - job.startedAt : undefined;

  return (
    <main className="mx-auto max-w-3xl px-6 py-16">
      <p className="font-mono text-xs uppercase tracking-widest text-text-tertiary">
        Analysis Results {isDemo && "// demo data"}
      </p>
      <h1 className="mt-2 font-display text-3xl text-text-primary">Investigation Report</h1>
      <p className="mt-2 text-sm text-text-secondary">
        Job <code className="font-mono">{params.id}</code>
      </p>

      {verdict && (
        <div className="mt-4">
          <ReportActions analysis={analysis} verdict={verdict} jobId={params.id} />
        </div>
      )}

      {verdict && (
        <div className="mt-6">
          <OverallSummary verdict={verdict} agentCount={agents.length} totalTimeMs={totalTimeMs} />
        </div>
      )}

      <div className="mt-8">
        <p className="mb-3 font-mono text-[11px] uppercase tracking-widest text-text-tertiary">
          Visualizations
        </p>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <ConfidenceComparisonChart analysis={analysis} />
          <AgentRadarChart analysis={analysis} />
          <ConfidenceTimelineChart analysis={analysis} />
          {direFeatures && <CheckpointScoresChart features={direFeatures} />}
        </div>
      </div>

      <div className="mt-8">
        <p className="mb-3 font-mono text-[11px] uppercase tracking-widest text-text-tertiary">
          Per-agent evidence
        </p>
        <div className="space-y-4">
          {agents.map(([, result]) => (
            <AgentCard key={result.agent_name} result={result} />
          ))}
        </div>
      </div>
    </main>
  );
}
