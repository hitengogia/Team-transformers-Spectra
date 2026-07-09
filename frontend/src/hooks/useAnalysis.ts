"use client";

import { useCallback, useRef, useState } from "react";
import axios from "axios";
import { analyzeImage } from "@/lib/api";
import { useAnalysisContext } from "@/context/AnalysisContext";
import { ApiError } from "@/types/api";

/**
 * Not a React Query `useMutation` — deliberately. Mutations don't have a
 * built-in cooperative-cancel story that also resets a shared context job,
 * and the dashboard's required Cancel button needs both: abort the in-flight
 * request AND clear AnalysisContext back to idle in one call. A plain hook
 * over an AbortController does that more directly than fighting React
 * Query's cancellation model.
 */
export function useAnalysis() {
  const { job, setJob, reset } = useAnalysisContext();
  const [uploadProgress, setUploadProgress] = useState(0);
  const abortRef = useRef<AbortController | null>(null);

  const start = useCallback(
    async (file: File) => {
      const controller = new AbortController();
      abortRef.current = controller;
      setUploadProgress(0);
      setJob({ status: "uploading", startedAt: Date.now() });

      try {
        const result = await analyzeImage(file, {
          signal: controller.signal,
          onUploadProgress: (pct) => {
            setUploadProgress(pct);
            if (pct >= 100) {
              setJob((prev) => ({ ...prev, status: "analyzing" }));
            }
          },
        });
        setJob({ status: "done", finishedAt: Date.now(), result });
      } catch (err) {
        if (axios.isCancel(err)) {
          reset();
          return;
        }
        setJob({ status: "error", finishedAt: Date.now(), error: err as ApiError });
      }
    },
    [setJob, reset]
  );

  const cancel = useCallback(() => {
    abortRef.current?.abort();
  }, []);

  return { job, uploadProgress, start, cancel, reset };
}
