import axios, { AxiosError } from "axios";
import { AnalysisResponse } from "@/types/agent";
import { ApiError } from "@/types/api";
import { mockFakeImageAnalysis } from "@/mocks/mockAnalysis";

const API_URL = process.env.NEXT_PUBLIC_API_URL;
const USE_MOCKS = process.env.NEXT_PUBLIC_USE_MOCKS === "true";
const TIMEOUT_MS = Number(process.env.NEXT_PUBLIC_API_TIMEOUT_MS ?? 120000);

if (!USE_MOCKS && !API_URL) {
  // Fail loud at build/boot time rather than silently hitting "undefined/analyze".
  // eslint-disable-next-line no-console
  console.warn(
    "[spectra] NEXT_PUBLIC_USE_MOCKS is false but NEXT_PUBLIC_API_URL is unset. " +
      "Set it in .env.local, or leave mocks on until Phase 8 (see docs/ROADMAP.md)."
  );
}

const client = axios.create({
  baseURL: API_URL,
  timeout: TIMEOUT_MS,
});

const MAX_RETRIES = 2;

function toApiError(err: unknown): ApiError {
  if (axios.isAxiosError(err)) {
    const e = err as AxiosError;
    if (e.code === "ECONNABORTED") {
      return { message: "The analysis is taking longer than expected. Please try again.", isTimeout: true };
    }
    if (e.response) {
      return {
        message: `Backend returned an error (${e.response.status}).`,
        status: e.response.status,
      };
    }
    return { message: "Could not reach the Spectra backend. Check your connection and try again." };
  }
  return { message: "Something went wrong while analyzing the image." };
}

async function withRetry<T>(fn: () => Promise<T>, retries = MAX_RETRIES): Promise<T> {
  try {
    return await fn();
  } catch (err) {
    // Don't retry timeouts or 4xx — only transient network/5xx failures.
    if (axios.isAxiosError(err)) {
      const status = err.response?.status;
      const isTimeout = err.code === "ECONNABORTED";
      const retryable = !isTimeout && (!status || status >= 500);
      if (retryable && retries > 0) {
        return withRetry(fn, retries - 1);
      }
    }
    throw err;
  }
}

export interface AnalyzeOptions {
  signal?: AbortSignal;
  onUploadProgress?: (percent: number) => void;
}

/**
 * POST /analyze — multipart/form-data, field "image".
 * See backend handoff Section 4 for the contract; Section 3 for the response
 * shape. Falls back to mock data when NEXT_PUBLIC_USE_MOCKS=true (default
 * until Phase 8 unblocks — see docs/ROADMAP.md).
 */
export async function analyzeImage(file: File, options: AnalyzeOptions = {}): Promise<AnalysisResponse> {
  const { signal, onUploadProgress } = options;

  if (USE_MOCKS) {
    // Simulate a realistic upload + pipeline latency, including progress
    // ticks, so Phase 4/5 UI (progress bar, elapsed timer) has something
    // real to render against before a live backend exists.
    for (let pct = 0; pct <= 100; pct += 20) {
      if (signal?.aborted) throw new axios.Cancel("Upload cancelled");
      onUploadProgress?.(pct);
      await new Promise((r) => setTimeout(r, 120));
    }
    await new Promise((r) => setTimeout(r, 1200));
    if (signal?.aborted) throw new axios.Cancel("Analysis cancelled");
    return mockFakeImageAnalysis;
  }

  const formData = new FormData();
  formData.append("image", file);

  try {
    return await withRetry(async () => {
      const res = await client.post<AnalysisResponse>("/analyze", formData, {
        headers: { "Content-Type": "multipart/form-data" },
        signal,
        onUploadProgress: (evt) => {
          if (evt.total) onUploadProgress?.(Math.round((evt.loaded / evt.total) * 100));
        },
      });
      return res.data;
    });
  } catch (err) {
    if (axios.isCancel(err)) throw err;
    throw toApiError(err);
  }
}

/** GET /health — used by the API Status page. Backend doesn't expose this
 * yet (see handoff Section 4); wire it up when the FastAPI wrapper adds it. */
export async function checkApiHealth(): Promise<{ ok: boolean; message: string }> {
  if (USE_MOCKS) {
    return { ok: true, message: "Running against mock data (NEXT_PUBLIC_USE_MOCKS=true)." };
  }
  try {
    await client.get("/health");
    return { ok: true, message: "Backend reachable." };
  } catch (err) {
    return { ok: false, message: toApiError(err).message };
  }
}
