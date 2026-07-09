"use client";

import { motion } from "framer-motion";
import Link from "next/link";
import { ScanEye, ArrowRight } from "lucide-react";
import { buttonVariants } from "@/components/ui/Button";
import { ConfidenceBar } from "@/components/results/ConfidenceBar";

const stagger = {
  hidden: {},
  show: { transition: { staggerChildren: 0.12, delayChildren: 0.1 } },
};
const rise = {
  hidden: { opacity: 0, y: 16 },
  show: { opacity: 1, y: 0, transition: { duration: 0.6, ease: [0.16, 1, 0.3, 1] as const } },
};

export function Hero() {
  return (
    <section className="relative overflow-hidden border-b border-border-hairline">
      {/* Ambient spectrum glow — quiet, not a second signature element, just
          a wash of the same gradient used everywhere else. */}
      <div
        className="pointer-events-none absolute -top-40 left-1/2 h-96 w-[60rem] -translate-x-1/2 rounded-full bg-spectrum-gradient opacity-[0.07] blur-3xl"
        aria-hidden
      />

      <motion.div
        initial="hidden"
        animate="show"
        variants={stagger}
        className="relative mx-auto flex max-w-4xl flex-col items-center gap-6 px-6 py-28 text-center"
      >
        <motion.div
          variants={rise}
          className="flex items-center gap-2 rounded-full border border-border-hairline bg-bg-panel px-3 py-1 font-mono text-[11px] uppercase tracking-widest text-text-tertiary"
        >
          <ScanEye size={12} className="text-spectrum-cold" />
          Multi-agent forensic investigation
        </motion.div>

        <motion.h1
          variants={rise}
          className="font-display text-5xl leading-[1.05] text-text-primary sm:text-6xl"
        >
          A verdict is not evidence.
          <br />
          <span className="text-text-secondary">Spectra shows its work.</span>
        </motion.h1>

        <motion.p variants={rise} className="max-w-xl text-balance text-text-secondary">
          Instead of one classifier guessing real or fake, five independent forensic agents
          examine an image for their own kind of artifact — diffusion, GAN, latent-space,
          compression — and each shows its reasoning. Nothing is a black box.
        </motion.p>

        <motion.div variants={rise} className="flex flex-wrap items-center justify-center gap-3">
          <Link href="/dashboard" className={buttonVariants({ variant: "primary", size: "lg" })}>
            Start an investigation <ArrowRight size={16} />
          </Link>
          <Link href="/about" className={buttonVariants({ variant: "secondary", size: "lg" })}>
            See how it works
          </Link>
        </motion.div>

        {/* The signature element, present from the first screen: a live
            example of what an agent's evidence actually looks like. */}
        <motion.div
          variants={rise}
          className="mt-8 w-full max-w-sm rounded-sm border border-border-hairline bg-bg-panel p-4 text-left"
        >
          <p className="mb-2 font-mono text-[11px] uppercase tracking-widest text-text-tertiary">
            diffusion_agent_dire // sample evidence
          </p>
          <ConfidenceBar confidence={1.0} label="confidence: fake" />
          <p className="mt-2 font-mono text-[11px] text-text-tertiary">
            celebahq_sdv2.pth scored 1.0000 — highest of 6 checkpoints
          </p>
        </motion.div>
      </motion.div>
    </section>
  );
}
