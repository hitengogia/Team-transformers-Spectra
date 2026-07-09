import { OverallVerdict, deriveRiskBand } from "@/lib/analysis";
import { VerdictBadge } from "./VerdictBadge";
import { ConfidenceGauge } from "./ConfidenceGauge";
import { RiskMeter } from "./RiskMeter";
import { Badge } from "@/components/ui/Badge";

interface OverallSummaryProps {
  verdict: OverallVerdict;
  agentCount: number;
  /** Real wall-clock ms, only available when viewing a just-completed live
   * job (see AnalysisContext) — undefined for demo/mock data, which is
   * shown honestly rather than a fabricated number. */
  totalTimeMs?: number;
}

export function OverallSummary({ verdict, agentCount, totalTimeMs }: OverallSummaryProps) {
  const band = deriveRiskBand(verdict);
  const isFake = verdict.prediction === "fake";

  return (
    <div className="rounded-sm border border-border-hairline bg-bg-panel p-6">
      <div className="flex flex-col items-center gap-6 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex flex-col items-center gap-3 sm:items-start">
          <div className="flex items-center gap-2">
            <VerdictBadge prediction={verdict.prediction} />
            <Badge variant={verdict.isFusion ? "info" : "neutral"}>
              {verdict.isFusion ? "Fusion verdict" : "Highest-confidence agent"}
            </Badge>
          </div>
          <p className="max-w-sm text-center text-sm leading-relaxed text-text-secondary sm:text-left">
            {isFake
              ? `This image shows strong indicators of synthetic generation. ${agentCount} agent(s) analyzed it independently — see each one's evidence below.`
              : `No strong synthetic-generation indicators were found across ${agentCount} independent agent(s).`}
          </p>
          <dl className="grid grid-cols-2 gap-x-6 gap-y-1 font-mono text-[11px] text-text-tertiary">
            <div>
              <dt className="inline">status: </dt>
              <dd className="inline text-text-secondary">complete</dd>
            </div>
            <div>
              <dt className="inline">total time: </dt>
              <dd className="inline text-text-secondary">
                {totalTimeMs !== undefined ? `${(totalTimeMs / 1000).toFixed(1)}s` : "n/a (demo data)"}
              </dd>
            </div>
          </dl>
        </div>

        <ConfidenceGauge confidence={verdict.confidence} prediction={verdict.prediction} />
      </div>

      <div className="mt-6 border-t border-border-hairline pt-4">
        <p className="mb-2 font-mono text-[11px] uppercase tracking-widest text-text-tertiary">Risk level</p>
        <RiskMeter band={band} />
      </div>
    </div>
  );
}
