"use client";

import { Component, ReactNode } from "react";
import { AlertTriangle } from "lucide-react";

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
}
interface State {
  hasError: boolean;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error: unknown) {
    // eslint-disable-next-line no-console
    console.error("[spectra] caught render error:", error);
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback ?? <ErrorState message="Something went wrong rendering this view." />;
    }
    return this.props.children;
  }
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-sm border border-signal-fake/30 bg-signal-fake/5 p-6 text-center">
      <AlertTriangle size={20} className="text-signal-fake" />
      <p className="text-sm text-text-secondary">{message}</p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="rounded-sm font-mono text-xs uppercase tracking-wide text-spectrum-cold hover:text-spectrum-mid focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-spectrum-cold focus-visible:ring-offset-2 focus-visible:ring-offset-bg-base"
        >
          Retry
        </button>
      )}
    </div>
  );
}
