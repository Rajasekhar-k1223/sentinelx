import { cn } from "@/lib/utils";

const colors = {
  green: "text-ai-green",
  cyan: "text-neon-cyan",
  red: "text-alert-red",
  orange: "text-warning-orange",
  purple: "text-electric-purple",
  muted: "text-muted-foreground",
} as const;

export function StatusDot({ tone = "green", label, className }: { tone?: keyof typeof colors; label?: string; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2 text-xs font-mono uppercase tracking-wider", colors[tone], className)}>
      <span className={cn("status-dot", colors[tone])} />
      {label}
    </span>
  );
}
