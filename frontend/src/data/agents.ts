export type AgentBuildStatus = "working" | "in_development" | "not_started" | "installed_not_wired";

export interface AgentProfile {
  id: string;
  name: string;
  method: string;
  purpose: string;
  status: AgentBuildStatus;
}

/**
 * Source: Spectra Progress Summary, Section 3 ("Forensic Agent Status").
 * This is project status, not a marketing claim — keep it in sync with the
 * real handoff docs rather than rounding up "in development" to "working".
 */
export const AGENT_ROSTER: AgentProfile[] = [
  {
    id: "diffusion_agent_dire",
    name: "Diffusion Agent",
    method: "DIRE (Diffusion Reconstruction Error)",
    purpose: "Detects diffusion-generated images via reconstruction error across 6 checkpoints.",
    status: "working",
  },
  {
    id: "universal_agent",
    name: "Universal Agent",
    method: "UniversalFakeDetect",
    purpose: "General-purpose detector that generalizes across unseen generator families.",
    status: "working",
  },
  {
    id: "gan_agent",
    name: "GAN Agent",
    method: "Fingerprint-based (model TBD)",
    purpose: "Specializes in GAN-specific fingerprint artifacts.",
    status: "in_development",
  },
  {
    id: "vae_agent",
    name: "VAE Agent",
    method: "Latent-space + DCT hybrid (candidate)",
    purpose: "Detects VAE / latent-space generation traces.",
    status: "in_development",
  },
  {
    id: "compression_agent",
    name: "Compression Agent",
    method: "TBD",
    purpose: "Surfaces JPEG artifacts, resampling, and compression/editing traces.",
    status: "in_development",
  },
];

export const STATUS_LABEL: Record<AgentBuildStatus, string> = {
  working: "Working",
  in_development: "In development",
  not_started: "Not started",
  installed_not_wired: "Installed, not wired",
};
