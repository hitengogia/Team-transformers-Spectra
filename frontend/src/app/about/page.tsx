import { ArchitectureDiagram } from "@/components/landing/ArchitectureDiagram";
import { FeatureHighlights } from "@/components/landing/FeatureHighlights";

export default function AboutPage() {
  return (
    <main className="mx-auto max-w-4xl px-6 py-24">
      <p className="font-mono text-xs uppercase tracking-widest text-text-tertiary">About</p>
      <h1 className="mt-2 font-display text-4xl text-text-primary">Why Spectra doesn't use one model</h1>
      <p className="mt-4 max-w-2xl text-text-secondary">
        Most deepfake detectors are a single classifier producing a real/fake score. Spectra
        runs several independent forensic agents in parallel, each analyzing the image from a
        different angle, and reports every agent's evidence — not just a combined number.
      </p>

      <div className="mt-16">
        <ArchitectureDiagram />
      </div>

      <div className="mt-20">
        <FeatureHighlights />
      </div>
    </main>
  );
}
