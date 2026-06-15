import { cn } from "@/lib/utils";
import type { ReactNode } from "react";

interface Props {
  title?: string;
  subtitle?: string;
  badge?: ReactNode;
  glow?: "cyan" | "purple" | "green" | "red" | "none";
  className?: string;
  children: ReactNode;
}

const glowMap = {
  cyan: "shadow-[var(--shadow-glow-cyan)]",
  purple: "shadow-[var(--shadow-glow-purple)]",
  green: "shadow-[var(--shadow-glow-green)]",
  red: "shadow-[var(--shadow-glow-red)]",
  none: "",
};

export function HoloCard({ title, subtitle, badge, glow = "none", className, children }: Props) {
  return (
    <div className={cn("holo-card glass", glowMap[glow], className)}>
      {(title || badge) && (
        <div className="relative z-10 flex items-start justify-between gap-4 border-b border-border/60 px-5 py-3">
          <div>
            {title && (
              <h3 className="font-display text-[11px] uppercase tracking-[0.22em] text-neon-cyan text-glow-cyan">
                {title}
              </h3>
            )}
            {subtitle && <p className="mt-0.5 text-xs text-muted-foreground">{subtitle}</p>}
          </div>
          {badge}
        </div>
      )}
      <div className="relative z-10 p-5">{children}</div>
    </div>
  );
}
