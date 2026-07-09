"use client";

import { useEffect, useRef, useState } from "react";
import { AnalysisResponse } from "@/types/agent";

export type StageStatus = "queued" | "running" | "done" | "skipped" | "error";

export interface StageState {
  id: string;
  label: string;
  status: StageStatus;
}

export interface LogLine {
  id: string;
  text: string;
  ts: number;
}

const STEP_MS = 1100;

/**
 * IMPORTANT — what this actually is: the backend contract (handoff report
 * Section 4) is a single blocking POST /analyze that returns every agent's
 * result at once. There is no per-agent streaming endpoint, so there is no
 * real "agent 3 of 5 is running now" signal to display.
 *
 * This hook paces a plausible queued → running progression through the
 * known agent roster purely so the screen isn't a static spinner for
 * however long the real pipeline takes — and the moment the real response
 * arrives, every stage snaps to what actually happened (done for agents
 * present in the response, skipped for roster entries the response didn't
 * include — e.g. today's backend only returns diffusion_agent_dire). It
 * never fabricates a result; it only paces the *wait*.
 */
export function usePipelineSimulation(params: {
  active: boolean;
  agentIds: string[];
  agentLabels: Record<string, string>;
  result?: AnalysisResponse;
  errored?: boolean;
}) {
  const { active, agentIds, agentLabels, result, errored } = params;
  const [stageIndex, setStageIndex] = useState(-1); // -1 = preprocessing
  const [logs, setLogs] = useState<LogLine[]>([]);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const loggedRef = useRef<Set<string>>(new Set());

  const pushLog = (key: string, text: string) => {
    if (loggedRef.current.has(key)) return;
    loggedRef.current.add(key);
    setLogs((prev) => [...prev, { id: key, text, ts: Date.now() }]);
  };

  // Reset when a fresh run starts.
  useEffect(() => {
    if (active) {
      setStageIndex(-1);
      setLogs([]);
      loggedRef.current = new Set();
      pushLog("start", "Upload received. Queuing forensic agents…");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active]);

  // Simulated pacing, only while genuinely waiting on the network.
  useEffect(() => {
    if (!active || result || errored) {
      if (intervalRef.current) clearInterval(intervalRef.current);
      return;
    }
    intervalRef.current = setInterval(() => {
      setStageIndex((i) => {
        const next = Math.min(i + 1, agentIds.length - 1);
        const id = agentIds[next];
        if (id) pushLog(`run-${id}`, `Running ${agentLabels[id] ?? id}…`);
        return next;
      });
    }, STEP_MS);
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, result, errored, agentIds, agentLabels]);

  // Reconcile with the real response the instant it lands.
  useEffect(() => {
    if (!result) return;
    if (intervalRef.current) clearInterval(intervalRef.current);
    setStageIndex(agentIds.length);
    agentIds.forEach((id) => {
      const r = result[id];
      pushLog(
        `done-${id}`,
        r ? `${agentLabels[id] ?? id} complete — ${r.prediction} (${Math.round(r.confidence * 100)}%)` : `${agentLabels[id] ?? id} did not run for this build.`
      );
    });
    pushLog("fusion", "Compiling evidence report…");
    pushLog("complete", "Analysis complete.");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [result]);

  useEffect(() => {
    if (errored) {
      if (intervalRef.current) clearInterval(intervalRef.current);
      pushLog("error", "Pipeline run failed.");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [errored]);

  const stages: StageState[] = agentIds.map((id, i) => {
    let status: StageStatus = "queued";
    if (result) status = result[id] ? "done" : "skipped";
    else if (errored) status = i < stageIndex ? "done" : i === stageIndex ? "error" : "queued";
    else if (i < stageIndex) status = "done";
    else if (i === stageIndex) status = "running";
    return { id, label: agentLabels[id] ?? id, status };
  });

  const currentAgentId = !result && stageIndex >= 0 ? agentIds[stageIndex] : null;

  return { stages, currentAgentId, logs, preprocessing: stageIndex === -1 && !result && !errored };
}
