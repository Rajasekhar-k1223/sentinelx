import { motion } from "motion/react";
import { useMemo } from "react";

// Simplified world dot grid + animated attack arcs.
const NODES = [
  { id: "us", x: 22, y: 38, label: "US-EAST" },
  { id: "uk", x: 47, y: 33, label: "LON" },
  { id: "de", x: 52, y: 34, label: "FRA" },
  { id: "br", x: 32, y: 60, label: "SAO" },
  { id: "in", x: 68, y: 47, label: "MUM" },
  { id: "sg", x: 76, y: 56, label: "SIN" },
  { id: "jp", x: 84, y: 40, label: "TKY" },
  { id: "au", x: 84, y: 70, label: "SYD" },
  { id: "za", x: 55, y: 65, label: "JNB" },
];

const ATTACKS = [
  { from: "in", to: "us", severity: "critical", delay: 0 },
  { from: "jp", to: "de", severity: "high", delay: 0.8 },
  { from: "br", to: "uk", severity: "medium", delay: 1.6 },
  { from: "za", to: "us", severity: "high", delay: 2.2 },
  { from: "sg", to: "au", severity: "critical", delay: 0.4 },
];

const sevColor = (s: string) =>
  s === "critical" ? "var(--alert-red)" : s === "high" ? "var(--warning-orange)" : "var(--neon-cyan)";

export function AttackMap() {
  const dots = useMemo(() => {
    const out: { x: number; y: number }[] = [];
    for (let y = 0; y < 100; y += 4) {
      for (let x = 0; x < 100; x += 2.5) {
        // crude landmass mask
        const land =
          (x > 18 && x < 35 && y > 25 && y < 65) ||
          (x > 42 && x < 60 && y > 22 && y < 55) ||
          (x > 60 && x < 90 && y > 28 && y < 70) ||
          (x > 45 && x < 60 && y > 55 && y < 78);
        if (land && Math.random() > 0.35) out.push({ x, y });
      }
    }
    return out;
  }, []);

  return (
    <div className="relative w-full h-[420px] overflow-hidden rounded-lg cyber-grid">
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 w-full h-full">
        <defs>
          <radialGradient id="glow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="var(--neon-cyan)" stopOpacity="0.5" />
            <stop offset="100%" stopColor="var(--neon-cyan)" stopOpacity="0" />
          </radialGradient>
        </defs>

        {dots.map((d, i) => (
          <circle key={i} cx={d.x} cy={d.y} r="0.25" fill="currentColor" className="text-neon-cyan/40" />
        ))}

        {/* arcs */}
        {ATTACKS.map((a, i) => {
          const from = NODES.find(n => n.id === a.from)!;
          const to = NODES.find(n => n.id === a.to)!;
          const mx = (from.x + to.x) / 2;
          const my = (from.y + to.y) / 2 - 18;
          const path = `M ${from.x} ${from.y} Q ${mx} ${my} ${to.x} ${to.y}`;
          const color = sevColor(a.severity);
          return (
            <g key={i}>
              <path d={path} fill="none" stroke={color} strokeWidth="0.25" opacity="0.35" />
              <motion.path
                d={path}
                fill="none"
                stroke={color}
                strokeWidth="0.45"
                strokeLinecap="round"
                strokeDasharray="2 6"
                initial={{ pathLength: 0, opacity: 0 }}
                animate={{ pathLength: 1, opacity: [0, 1, 0] }}
                transition={{ duration: 2.4, repeat: Infinity, delay: a.delay, ease: "easeInOut" }}
              />
              <motion.circle
                r="0.6"
                fill={color}
                initial={{ opacity: 0 }}
                animate={{ opacity: [0, 1, 0] }}
                transition={{ duration: 2.4, repeat: Infinity, delay: a.delay }}
              >
                <animateMotion dur="2.4s" repeatCount="indefinite" begin={`${a.delay}s`} path={path} />
              </motion.circle>
            </g>
          );
        })}

        {NODES.map(n => (
          <g key={n.id}>
            <circle cx={n.x} cy={n.y} r="2.5" fill="url(#glow)" />
            <circle cx={n.x} cy={n.y} r="0.6" fill="var(--neon-cyan)">
              <animate attributeName="r" values="0.6;1;0.6" dur="2s" repeatCount="indefinite" />
            </circle>
          </g>
        ))}
      </svg>

      {NODES.map(n => (
        <div key={n.id} className="absolute -translate-x-1/2 -translate-y-1/2 font-mono text-[9px] tracking-wider text-neon-cyan/80"
             style={{ left: `${n.x}%`, top: `${n.y + 3}%` }}>
          {n.label}
        </div>
      ))}

      <div className="absolute top-3 left-3 font-mono text-[10px] text-muted-foreground space-y-1">
        <div className="flex items-center gap-2"><span className="status-dot text-alert-red" /> CRITICAL · 3</div>
        <div className="flex items-center gap-2"><span className="status-dot text-warning-orange" /> HIGH · 12</div>
        <div className="flex items-center gap-2"><span className="status-dot text-neon-cyan" /> MEDIUM · 47</div>
      </div>
      <div className="absolute bottom-3 right-3 font-mono text-[10px] text-muted-foreground">
        LIVE · GLOBAL THREAT TELEMETRY
      </div>
    </div>
  );
}
