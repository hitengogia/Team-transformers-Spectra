export default function NotFound() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-3 text-center">
      <p className="font-mono text-sm text-spectrum-hot">CASE_NOT_FOUND // 404</p>
      <h1 className="font-display text-2xl text-text-primary">No evidence at this path.</h1>
      <a href="/" className="rounded-sm font-mono text-sm text-spectrum-cold underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-spectrum-cold focus-visible:ring-offset-2 focus-visible:ring-offset-bg-base">
        Return to base
      </a>
    </main>
  );
}
