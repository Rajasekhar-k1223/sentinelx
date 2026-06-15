import { AppShell } from "./AppShell";
import { HoloCard } from "./HoloCard";
import { StatusDot } from "./StatusDot";
import type { ReactNode } from "react";

export function ModuleScaffold({
  eyebrow, title, description, accent, children,
}: { eyebrow: string; title: string; description: string; accent?: ReactNode; children: ReactNode }) {
  return (
    <AppShell>
      <div className="px-4 lg:px-8 py-6 space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4">
          <div>
            <div className="font-mono text-[11px] tracking-[0.3em] text-neon-cyan text-glow-cyan">// {eyebrow}</div>
            <h1 className="mt-1 text-3xl font-display tracking-wide">{title}</h1>
            <p className="mt-1 text-sm text-muted-foreground max-w-2xl">{description}</p>
          </div>
          <div className="flex items-center gap-3">{accent}</div>
        </div>
        {children}
      </div>
    </AppShell>
  );
}

export { HoloCard, StatusDot };
