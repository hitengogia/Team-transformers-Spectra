"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useState } from "react";
import { MotionConfig } from "framer-motion";
import { AnalysisProvider } from "@/context/AnalysisContext";

export function Providers({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            retry: 1,
            refetchOnWindowFocus: false,
          },
        },
      })
  );

  return (
    <QueryClientProvider client={queryClient}>
      {/* "user" respects prefers-reduced-motion automatically for every
          Framer Motion component in the app — the CSS rule in globals.css
          only covers plain CSS transitions/animations, not these. */}
      <MotionConfig reducedMotion="user">
        <AnalysisProvider>{children}</AnalysisProvider>
      </MotionConfig>
    </QueryClientProvider>
  );
}
