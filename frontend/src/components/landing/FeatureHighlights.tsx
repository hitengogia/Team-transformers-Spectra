"use client";

import { motion } from "framer-motion";
import { Layers, ShieldQuestion, Scale, Plug } from "lucide-react";

/** Copy paraphrased from docs/ARCHITECTURE_DECISIONS.md — real engineering
 * decisions, not marketing bullets invented for the landing page. */
const FEATURES = [
  {
    icon: Layers,
    title: "Specialized, not generalized",
    body: "Diffusion, GAN, and VAE models each leave different artifacts. One classifier trained across all of them overfits to whichever generator dominated training — separate agents targeting one artifact family each generalize better.",
  },
  {
    icon: ShieldQuestion,
    title: "A safety net for the unknown",
    body: "Specialized agents miss generators outside their category, including ones that don't exist yet. A general-purpose agent acts as one more vote in fusion, not the final word, specifically to catch what the specialists can't.",
  },
  {
    icon: Scale,
    title: "Evidence fusion, not a vote count",
    body: "A GAN agent's 'real' vote on a diffusion image isn't meaningful evidence either way. Fusion weighs per-agent confidence so agents can abstain via low confidence instead of casting a misleading vote.",
  },
  {
    icon: Plug,
    title: "Modular by contract",
    body: "Every agent — built or planned — returns the same shape: prediction, confidence, heatmap, features, reasoning. New detectors slot in without touching the pipeline, fusion module, or this UI.",
  },
];

export function FeatureHighlights() {
  return (
    <div className="grid grid-cols-1 gap-8 sm:grid-cols-2">
      {FEATURES.map((f, i) => (
        <motion.div
          key={f.title}
          initial={{ opacity: 0, y: 12 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-60px" }}
          transition={{ duration: 0.5, delay: i * 0.06 }}
          className="flex gap-4"
        >
          <f.icon size={20} className="mt-0.5 shrink-0 text-spectrum-cold" />
          <div>
            <h3 className="font-display text-base text-text-primary">{f.title}</h3>
            <p className="mt-1.5 text-sm leading-relaxed text-text-secondary">{f.body}</p>
          </div>
        </motion.div>
      ))}
    </div>
  );
}
