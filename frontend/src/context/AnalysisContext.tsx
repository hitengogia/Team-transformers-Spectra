"use client";

import { createContext, useContext, useState, useCallback, ReactNode, Dispatch, SetStateAction } from "react";
import { AnalysisJob } from "@/types/api";

interface AnalysisContextValue {
  job: AnalysisJob;
  setJob: Dispatch<SetStateAction<AnalysisJob>>;
  reset: () => void;
}

const IDLE_JOB: AnalysisJob = { status: "idle" };

const AnalysisContext = createContext<AnalysisContextValue | null>(null);

/**
 * Holds "which job is active and its current state" — not the result data
 * itself long-term (React Query's cache is the source of truth for that
 * once Phase 6 wires real fetching). This just lets the dashboard, the
 * Phase 5 progress screen, and Phase 6 results screen share one job
 * without threading large result objects through router query params.
 */
export function AnalysisProvider({ children }: { children: ReactNode }) {
  const [job, setJob] = useState<AnalysisJob>(IDLE_JOB);
  const reset = useCallback(() => setJob(IDLE_JOB), []);

  return <AnalysisContext.Provider value={{ job, setJob, reset }}>{children}</AnalysisContext.Provider>;
}

export function useAnalysisContext() {
  const ctx = useContext(AnalysisContext);
  if (!ctx) throw new Error("useAnalysisContext must be used within AnalysisProvider");
  return ctx;
}
