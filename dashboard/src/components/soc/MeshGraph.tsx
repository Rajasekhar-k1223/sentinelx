import { motion } from "motion/react";

const CENTER = { x: 50, y: 50, label: "SENTINELX", sub: "CORE" };
const NODES = [
  { x: 50, y: 12, label: "MONITORIX", sub: "Endpoint Mesh", tone: "cyan" },
  { x: 88, y: 50, label: "MI-AI", sub: "Reasoning Engine", tone: "purple" },
  { x: 50, y: 88, label: "UNICLOUDOPS", sub: "Cloud Plane", tone: "green" },
  { x: 12, y: 50, label: "REDRAINBOW", sub: "Offensive Ops", tone: "red" },
  { x: 80, y: 18, label: "HEALTHCARE", sub: "PHI Guard", tone: "cyan" },
  { x: 20, y: 82, label: "FORENSICS", sub: "AI Replay", tone: "purple" },
];

const toneStop: Record<string, string> = {
  cyan: "var(--neon-cyan)",
  purple: "var(--electric-purple)",
  green: "var(--ai-green)",
  red: "var(--alert-red)",
};

export function MeshGraph() {
  return (
    <div className="relative aspect-square w-full max-w-[640px] mx-auto">
      <svg viewBox="0 0 100 100" className="absolute inset-0 w-full h-full">
        <defs>
          <radialGradient id="core" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="var(--neon-cyan)" stopOpacity="0.9" />
            <stop offset="60%" stopColor="var(--electric-purple)" stopOpacity="0.3" />
            <stop offset="100%" stopColor="transparent" />
          </radialGradient>
        </defs>

        {/* concentric rings */}
        {[18, 28, 38].map(r => (
          <circle key={r} cx="50" cy="50" r={r} fill="none" stroke="var(--neon-cyan)" strokeOpacity="0.12" strokeDasharray="0.6 1.2" />
        ))}

        {/* edges */}
        {NODES.map((n, i) => {
          const color = toneStop[n.tone];
          return (
            <g key={i}>
              <line x1={CENTER.x} y1={CENTER.y} x2={n.x} y2={n.y} stroke={color} strokeOpacity="0.25" strokeWidth="0.25" />
              <motion.line
                x1={CENTER.x} y1={CENTER.y} x2={n.x} y2={n.y}
                stroke={color} strokeWidth="0.4" strokeLinecap="round" strokeDasharray="2 6"
                initial={{ pathLength: 0 }} animate={{ pathLength: 1 }}
                transition={{ duration: 2.2, repeat: Infinity, delay: i * 0.3, ease: "easeInOut" }}
              />
              <motion.circle r="0.7" fill={color}>
                <animateMotion dur={`${2 + i * 0.2}s`} repeatCount="indefinite" path={`M ${CENTER.x} ${CENTER.y} L ${n.x} ${n.y}`} />
              </motion.circle>
            </g>
          );
        })}

        {/* core */}
        <circle cx="50" cy="50" r="14" fill="url(#core)" />
        <circle cx="50" cy="50" r="5" fill="var(--background)" stroke="var(--neon-cyan)" strokeWidth="0.4" />
        <motion.circle cx="50" cy="50" r="5" fill="none" stroke="var(--neon-cyan)" strokeWidth="0.3"
          animate={{ r: [5, 14, 5], opacity: [0.7, 0, 0.7] }} transition={{ duration: 3, repeat: Infinity }} />

        {/* nodes */}
        {NODES.map((n, i) => {
          const color = toneStop[n.tone];
          return (
            <g key={i}>
              <circle cx={n.x} cy={n.y} r="3.6" fill="var(--surface)" stroke={color} strokeWidth="0.4" />
              <circle cx={n.x} cy={n.y} r="1.2" fill={color}>
                <animate attributeName="opacity" values="1;0.4;1" dur="2.5s" repeatCount="indefinite" />
              </circle>
            </g>
          );
        })}
      </svg>

      {/* labels */}
      <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 text-center">
        <div className="font-display text-xs tracking-[0.3em] text-neon-cyan text-glow-cyan">SENTINELX</div>
        <div className="font-mono text-[9px] text-muted-foreground tracking-widest">FEDERATED CORE</div>
      </div>
      {NODES.map((n, i) => (
        <div key={i}
             className="absolute -translate-x-1/2 -translate-y-1/2 text-center"
             style={{ left: `${n.x}%`, top: `${n.y}%` }}>
          <div className="mt-6 font-display text-[10px] tracking-widest text-foreground">{n.label}</div>
          <div className="font-mono text-[9px] text-muted-foreground">{n.sub}</div>
        </div>
      ))}
    </div>
  );
}
