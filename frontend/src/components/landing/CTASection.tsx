import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { buttonVariants } from "@/components/ui/Button";

export function CTASection() {
  return (
    <section className="border-t border-border-hairline">
      <div className="mx-auto flex max-w-2xl flex-col items-center gap-4 px-6 py-24 text-center">
        <h2 className="font-display text-3xl text-text-primary">Run your own investigation.</h2>
        <p className="text-text-secondary">
          Upload an image and see each agent's evidence individually — not just a final score.
        </p>
        <Link href="/dashboard" className={buttonVariants({ variant: "primary", size: "lg" })}>
          Open the dashboard <ArrowRight size={16} />
        </Link>
      </div>
    </section>
  );
}
