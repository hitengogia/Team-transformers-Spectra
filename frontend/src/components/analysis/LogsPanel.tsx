"use client";

import { useEffect, useRef } from "react";
import { LogLine } from "@/hooks/usePipelineSimulation";

export function LogsPanel({ logs }: { logs: LogLine[] }) {
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [logs.length]);

  return (
    <div className="h-40 overflow-y-auto rounded-sm border border-border-hairline bg-bg-base p-3 font-mono text-[11px]">
      {logs.map((log) => (
        <div key={log.id} className="flex gap-2 text-text-secondary">
          <span className="shrink-0 text-text-tertiary">{new Date(log.ts).toLocaleTimeString()}</span>
          <span>{log.text}</span>
        </div>
      ))}
      <div ref={bottomRef} />
    </div>
  );
}
