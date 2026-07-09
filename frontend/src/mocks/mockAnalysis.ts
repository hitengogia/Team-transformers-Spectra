import { AnalysisResponse } from "@/types/agent";

/**
 * diffusion_agent_dire block is copied verbatim from the backend handoff
 * report's actual verified run (Section 2) — not invented. The other four
 * are plausible stand-ins for agents that are IN_DEVELOPMENT / NOT_STARTED
 * per the progress summary, included so Phases 2–7 can build and test
 * dynamic multi-agent rendering (including an "abstain"-style low-confidence
 * case) before those agents are real.
 */
export const mockFakeImageAnalysis: AnalysisResponse = {
  diffusion_agent_dire: {
    agent_name: "diffusion_agent_dire",
    prediction: "fake",
    confidence: 1.0,
    heatmap: null,
    features: {
      per_checkpoint_scores: {
        "celebahq_sdv2.pth": 1.0,
        "lsun_adm.pth": 0.006,
        "imagenet_adm.pth": 0.0,
        "lsun_iddpm.pth": 0.0,
        "lsun_pndm.pth": 0.9994,
        "lsun_stylegan.pth": 0.0,
      },
    },
    reasoning:
      "Aggregated (max) synthetic-probability across 6/6 checkpoints. Highest-scoring checkpoint: celebahq_sdv2.pth (1.0000).",
  },
  universal_agent: {
    agent_name: "universal_agent",
    prediction: "fake",
    confidence: 0.87,
    heatmap: null,
    features: {
      backbone: "CLIP ViT-L/14",
    },
    reasoning:
      "Cross-generator generalization signal agrees with the diffusion-specific detector; moderate-high confidence.",
  },
  gan_agent: {
    agent_name: "gan_agent",
    prediction: "real",
    confidence: 0.12,
    heatmap: null,
    features: {
      note: "Low confidence — image shows no GAN-family fingerprint, as expected for a diffusion-generated source.",
    },
    reasoning:
      "No GAN-specific fingerprint detected. Low confidence in either direction — this agent is effectively abstaining, which is expected since the source generator is diffusion-based, not GAN-based.",
  },
  vae_agent: {
    agent_name: "vae_agent",
    prediction: "real",
    confidence: 0.34,
    heatmap: null,
    features: {},
    reasoning: "Weak latent-space traces detected; below this agent's confidence threshold for a fake call.",
  },
  compression_agent: {
    agent_name: "compression_agent",
    prediction: "fake",
    confidence: 0.61,
    heatmap: null,
    features: {
      jpeg_ghost_score: 0.58,
    },
    reasoning: "Resampling artifacts consistent with generative upscaling detected in compression analysis.",
  },
};

export const mockRealImageAnalysis: AnalysisResponse = {
  diffusion_agent_dire: {
    agent_name: "diffusion_agent_dire",
    prediction: "real",
    confidence: 0.03,
    heatmap: null,
    features: {
      per_checkpoint_scores: {
        "celebahq_sdv2.pth": 0.02,
        "lsun_adm.pth": 0.01,
        "imagenet_adm.pth": 0.04,
        "lsun_iddpm.pth": 0.0,
        "lsun_pndm.pth": 0.03,
        "lsun_stylegan.pth": 0.01,
      },
    },
    reasoning:
      "Aggregated (max) synthetic-probability across 6/6 checkpoints. All checkpoints scored low — consistent with a camera-original image.",
  },
  universal_agent: {
    agent_name: "universal_agent",
    prediction: "real",
    confidence: 0.06,
    heatmap: null,
    features: { backbone: "CLIP ViT-L/14" },
    reasoning: "No cross-generator synthetic signal detected.",
  },
};

export const mockAnalysisById: Record<string, AnalysisResponse> = {
  "demo-fake-000611": mockFakeImageAnalysis,
  "demo-real-sample": mockRealImageAnalysis,
};
