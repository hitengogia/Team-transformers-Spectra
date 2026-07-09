import { AnalysisResponse } from "./agent";

export type AnalysisStatus = "idle" | "uploading" | "analyzing" | "done" | "error";

export interface AnalysisJob {
  status: AnalysisStatus;
  /** Set once the upload completes and analysis starts. */
  startedAt?: number;
  /** Set once status becomes "done" or "error". */
  finishedAt?: number;
  result?: AnalysisResponse;
  error?: ApiError;
}

export interface ApiError {
  message: string;
  /** HTTP status if available, e.g. from a failed POST /analyze. */
  status?: number;
  /** True if this was a client-side timeout rather than a server response. */
  isTimeout?: boolean;
}
