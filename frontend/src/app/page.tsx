import { Hero } from "@/components/landing/Hero";
import { ArchitectureDiagram } from "@/components/landing/ArchitectureDiagram";
import { AgentGrid } from "@/components/landing/AgentGrid";
import { FeatureHighlights } from "@/components/landing/FeatureHighlights";
import { CTASection } from "@/components/landing/CTASection";

function SectionHeading({ eyebrow, title }: { eyebrow: string; title: string }) {
  return (
    <div className="mb-10 text-center">
      <p className="font-mono text-[11px] uppercase tracking-widest text-text-tertiary">{eyebrow}</p>
      <h2 className="mt-2 font-display text-3xl text-text-primary">{title}</h2>
    </div>
  );
}

export default function LandingPage() {
  return (
    <main>
      <Hero />

      <section className="mx-auto max-w-5xl px-6 py-24">
        <SectionHeading eyebrow="How it works" title="One image, five independent opinions" />
        <ArchitectureDiagram />
      </section>

      <section className="border-t border-border-hairline bg-bg-panel/30">
        <div className="mx-auto max-w-5xl px-6 py-24">
          <SectionHeading eyebrow="Forensic agents" title="Each agent targets one kind of artifact" />
          <AgentGrid />
        </div>
      </section>

      <section className="mx-auto max-w-4xl px-6 py-24">
        <SectionHeading eyebrow="Why this architecture" title="Design decisions, not defaults" />
        <FeatureHighlights />
      </section>

      <CTASection />
    </main>
  );
}
