import { checkApiHealth } from "@/lib/api";

export default async function ApiStatusPage() {
  const health = await checkApiHealth();

  return (
    <main className="mx-auto max-w-2xl px-6 py-24">
      <p className="font-mono text-xs uppercase tracking-widest text-text-tertiary">
        PHASE_01 // SCAFFOLD
      </p>
      <h1 className="mt-2 font-display text-3xl text-text-primary">API Status</h1>
      <div className="mt-6 flex items-center gap-3 rounded border border-border-hairline bg-bg-panel p-4">
        <span
          className={`h-2 w-2 rounded-full ${health.ok ? "bg-signal-real" : "bg-signal-fake"}`}
        />
        <p className="font-mono text-sm text-text-secondary">{health.message}</p>
      </div>
    </main>
  );
}
