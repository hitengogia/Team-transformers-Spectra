import { ShieldCheck, ShieldAlert } from "lucide-react";
import { Prediction } from "@/types/agent";
import { Badge } from "@/components/ui/Badge";

export function VerdictBadge({ prediction, size = "md" }: { prediction: Prediction; size?: "sm" | "md" }) {
  const isFake = prediction === "fake";
  const Icon = isFake ? ShieldAlert : ShieldCheck;

  return (
    <Badge variant={isFake ? "fake" : "real"} className={size === "md" ? "px-2.5 py-1 text-xs" : undefined}>
      <Icon size={size === "md" ? 14 : 12} />
      {isFake ? "Fake" : "Real"}
    </Badge>
  );
}
