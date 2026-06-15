import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/soc/AppShell";
import { HoloCard } from "@/components/soc/HoloCard";
import { StatusDot } from "@/components/soc/StatusDot";
import { AttackMap } from "@/components/soc/AttackMap";
import { Sparkline } from "@/components/soc/Sparkline";
import { MeshGraph } from "@/components/soc/MeshGraph";
import { motion } from "motion/react";
import {
  AlertTriangle, Brain, ShieldCheck, Activity, Cloud, HeartPulse, Crosshair,
  Lock, ArrowUpRight, Zap, ChevronRight
} from "lucide-react";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Command Center · SentinelX" },
      { name: "description", content: "Unified AI command center for federated cybersecurity, cloud, and healthcare intelligence." },
    ],
  }),
  component: CommandCenter,
});

const kpis = [
  { label: "AI Threat Severity", value: "7.8", unit: "/10", tone: "red", spark: [3,4,4,5,6,7,6,8,7,8,9,8], color: "var(--alert-red)", icon: Zap, sub: "+2.1 last hour" },
  { label: "Active Incidents", value: "07", unit: "open", tone: "orange", spark: [2,3,3,4,4,5,5,6,7,7,6,7], color: "var(--warning-orange)", icon: AlertTriangle, sub: "2 escalated" },
  { label: "Endpoints Online", value: "38,402", unit: "/ 38,510", tone: "green", spark: [38400,38420,38410,38395,38402,38402,38400,38402,38402,38402,38402,38402], color: "var(--ai-green)", icon: Activity, sub: "108 quarantined" },
  { label: "AI Confidence", value: "98.4", unit: "%", tone: "cyan", spark: [95,96,96,97,97,98,98,98,98,99,98,98], color: "var(--neon-cyan)", icon: Brain, sub: "MI-AI v4.21" },
];

const incidents = [
  { id: "INC-90412", sev: "CRITICAL", title: "Lateral movement detected · domain controller", src: "Monitorix", t: "00:02:14", tone: "red" as const },
  { id: "INC-90411", sev: "HIGH", title: "Anomalous PHI bulk export · oncology-svc-12", src: "Healthcare", t: "00:08:47", tone: "orange" as const },
  { id: "INC-90410", sev: "HIGH", title: "IAM privilege escalation · aws-prod-eu", src: "UniCloudOps", t: "00:14:02", tone: "orange" as const },
  { id: "INC-90409", sev: "MEDIUM", title: "C2 beacon · obfuscated DNS tunneling", src: "MI-AI", t: "00:21:31", tone: "cyan" as const },
  { id: "INC-90408", sev: "MEDIUM", title: "Suspicious PowerShell · finance/laptop-204", src: "Monitorix", t: "00:33:09", tone: "cyan" as const },
];

const aiRecs = [
  { title: "Isolate endpoint laptop-204", reason: "94% match · TTPs align with APT-Volt cluster", action: "EXECUTE", tone: "red" as const },
  { title: "Rotate AWS IAM key AKIA…7Q9", reason: "Compromised credential probability 0.87", action: "AUTO-FIX", tone: "orange" as const },
  { title: "Block ASN 14061 outbound", reason: "12 endpoints beaconing in last 3m", action: "DEPLOY", tone: "cyan" as const },
];

const phi = [
  { dept: "Oncology", val: 412, anom: 7 },
  { dept: "Cardiology", val: 287, anom: 1 },
  { dept: "Radiology", val: 198, anom: 0 },
  { dept: "ER", val: 521, anom: 3 },
  { dept: "Pediatrics", val: 156, anom: 0 },
];

function CommandCenter() {
  return (
    <AppShell>
      <div className="px-4 lg:px-8 py-6 space-y-6">
        {/* Hero header */}
        <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4">
          <div>
            <div className="font-mono text-[11px] tracking-[0.3em] text-neon-cyan text-glow-cyan">// SENTINELX // COMMAND CENTER</div>
            <h1 className="mt-1 text-3xl lg:text-4xl font-display tracking-wide">
              Federated AI <span className="text-neon-cyan text-glow-cyan">Security Mesh</span>
            </h1>
            <p className="mt-1 text-sm text-muted-foreground max-w-2xl">
              Unified telemetry across endpoints, cloud planes, healthcare PHI, and offensive operations.
              MI-AI is autonomously triaging <span className="text-foreground">2,147</span> events per second.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <StatusDot tone="green" label="MESH ONLINE" />
            <StatusDot tone="cyan" label="MI-AI ACTIVE" />
            <button className="rounded-md border border-alert-red/60 bg-alert-red/10 text-alert-red px-3 py-1.5 text-xs font-mono uppercase tracking-widest hover:bg-alert-red/20 transition shadow-[var(--shadow-glow-red)]">
              Initiate Lockdown
            </button>
          </div>
        </div>

        {/* KPI strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {kpis.map(k => {
            const Icon = k.icon;
            return (
              <motion.div key={k.label}
                initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
                className="holo-card glass p-4 relative">
                <div className="relative z-10">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-mono uppercase tracking-[0.2em] text-muted-foreground">{k.label}</span>
                    <Icon className="h-4 w-4 text-muted-foreground" />
                  </div>
                  <div className="mt-2 flex items-baseline gap-1">
                    <span className="font-display text-3xl" style={{ color: k.color, textShadow: `0 0 14px ${k.color}` }}>{k.value}</span>
                    <span className="text-xs text-muted-foreground font-mono">{k.unit}</span>
                  </div>
                  <div className="mt-1 text-[10px] text-muted-foreground font-mono">{k.sub}</div>
                  <div className="mt-2 -mx-1">
                    <Sparkline data={k.spark} color={k.color} height={42} />
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>

        {/* Main grid */}
        <div className="grid grid-cols-12 gap-4">
          {/* Attack map */}
          <div className="col-span-12 xl:col-span-8">
            <HoloCard
              title="Live Global Attack Map"
              subtitle="Realtime telemetry · federated edge agents"
              glow="cyan"
              badge={<StatusDot tone="red" label="3 CRITICAL" />}
            >
              <AttackMap />
            </HoloCard>
          </div>

          {/* AI recommendations */}
          <div className="col-span-12 xl:col-span-4">
            <HoloCard
              title="MI-AI Recommendations"
              subtitle="Autonomous response · human-in-the-loop"
              glow="purple"
              badge={<span className="font-mono text-[10px] text-electric-purple">v4.21</span>}
              className="h-full"
            >
              <ul className="space-y-3">
                {aiRecs.map((r, i) => (
                  <li key={i} className="rounded-md border border-border bg-surface/40 p-3 hover:border-electric-purple/60 transition group">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="text-sm">{r.title}</div>
                        <div className="text-[11px] text-muted-foreground mt-0.5 font-mono">{r.reason}</div>
                      </div>
                      <StatusDot tone={r.tone} />
                    </div>
                    <div className="mt-3 flex items-center justify-between">
                      <div className="flex gap-2">
                        <button className="rounded border border-neon-cyan/50 bg-neon-cyan/10 text-neon-cyan px-2 py-1 text-[10px] font-mono uppercase tracking-widest">{r.action}</button>
                        <button className="rounded border border-border bg-surface/60 text-muted-foreground px-2 py-1 text-[10px] font-mono uppercase tracking-widest">Review</button>
                      </div>
                      <ArrowUpRight className="h-4 w-4 text-muted-foreground group-hover:text-electric-purple transition" />
                    </div>
                  </li>
                ))}
              </ul>
            </HoloCard>
          </div>

          {/* Incident feed */}
          <div className="col-span-12 xl:col-span-8">
            <HoloCard
              title="Incident Stream"
              subtitle="Triaged · last 60 minutes"
              badge={<StatusDot tone="orange" label="LIVE" />}
            >
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-[10px] uppercase tracking-wider text-muted-foreground border-b border-border">
                      <th className="text-left py-2 font-mono font-normal">ID</th>
                      <th className="text-left py-2 font-mono font-normal">Severity</th>
                      <th className="text-left py-2 font-mono font-normal">Event</th>
                      <th className="text-left py-2 font-mono font-normal">Source</th>
                      <th className="text-left py-2 font-mono font-normal">Age</th>
                      <th></th>
                    </tr>
                  </thead>
                  <tbody>
                    {incidents.map(inc => (
                      <tr key={inc.id} className="border-b border-border/40 hover:bg-surface/40 transition">
                        <td className="py-2.5 font-mono text-xs text-muted-foreground">{inc.id}</td>
                        <td><StatusDot tone={inc.tone} label={inc.sev} /></td>
                        <td className="py-2.5">{inc.title}</td>
                        <td className="py-2.5 text-xs text-muted-foreground font-mono">{inc.src}</td>
                        <td className="py-2.5 text-xs font-mono text-muted-foreground">{inc.t}</td>
                        <td className="py-2.5"><ChevronRight className="h-4 w-4 text-muted-foreground" /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </HoloCard>
          </div>

          {/* Module health */}
          <div className="col-span-12 xl:col-span-4">
            <HoloCard title="Module Health" subtitle="Federated services" glow="green">
              <div className="space-y-3">
                {[
                  { icon: Activity, name: "Monitorix", val: "OPERATIONAL", tone: "green" as const, m: "38,402 endpoints" },
                  { icon: Crosshair, name: "RedRainbow", val: "OPERATIONAL", tone: "green" as const, m: "12 scans running" },
                  { icon: Cloud, name: "UniCloudOps", val: "DEGRADED", tone: "orange" as const, m: "AWS eu-west-2 latency" },
                  { icon: Brain, name: "MI-AI Engine", val: "OPERATIONAL", tone: "green" as const, m: "98.4% confidence" },
                  { icon: HeartPulse, name: "Healthcare", val: "ELEVATED", tone: "orange" as const, m: "PHI anomalies +12%" },
                  { icon: Lock, name: "Isolation Net", val: "STANDBY", tone: "cyan" as const, m: "Ready" },
                ].map(m => {
                  const I = m.icon;
                  return (
                    <div key={m.name} className="flex items-center gap-3">
                      <I className="h-4 w-4 text-muted-foreground" />
                      <div className="flex-1">
                        <div className="flex items-center justify-between text-sm">
                          <span>{m.name}</span>
                          <StatusDot tone={m.tone} label={m.val} />
                        </div>
                        <div className="text-[10px] font-mono text-muted-foreground">{m.m}</div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </HoloCard>
          </div>

          {/* PHI heatmap */}
          <div className="col-span-12 lg:col-span-6">
            <HoloCard title="Healthcare · PHI Access Pulse" subtitle="HIPAA audit · last 5 minutes" badge={<StatusDot tone="orange" label="ANOMALY" />}>
              <div className="space-y-3">
                {phi.map(p => (
                  <div key={p.dept}>
                    <div className="flex justify-between text-xs mb-1">
                      <span>{p.dept}</span>
                      <span className="font-mono text-muted-foreground">
                        {p.val} reads · <span className={p.anom > 0 ? "text-alert-red" : "text-ai-green"}>{p.anom} anom</span>
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-surface overflow-hidden">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${Math.min(100, p.val / 6)}%` }}
                        transition={{ duration: 1.2 }}
                        className="h-full rounded-full"
                        style={{
                          background: p.anom > 0
                            ? "linear-gradient(90deg, var(--healthcare), var(--alert-red))"
                            : "linear-gradient(90deg, var(--healthcare), var(--ai-green))",
                          boxShadow: p.anom > 0 ? "0 0 12px var(--alert-red)" : "0 0 8px var(--healthcare)",
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </HoloCard>
          </div>

          {/* Threat intel feed */}
          <div className="col-span-12 lg:col-span-6">
            <HoloCard title="Threat Intelligence Feed" subtitle="Curated by MI-AI · external + dark-web" glow="purple">
              <ul className="space-y-3 text-sm">
                {[
                  { t: "CVE-2026-3119", d: "Critical RCE in OpenFHIR 4.2 — exploited in the wild", tone: "red" as const },
                  { t: "APT-Volt cluster", d: "New TTPs targeting US healthcare providers", tone: "orange" as const },
                  { t: "Cobalt Strike beacon", d: "Variant detected on 4 customer environments", tone: "orange" as const },
                  { t: "Leaked credentials", d: "812 corporate emails surfaced on darknet forum", tone: "cyan" as const },
                ].map((x, i) => (
                  <li key={i} className="flex gap-3 border-l-2 pl-3" style={{ borderColor: `var(--${x.tone === "red" ? "alert-red" : x.tone === "orange" ? "warning-orange" : "neon-cyan"})` }}>
                    <div className="flex-1">
                      <div className="font-mono text-xs text-neon-cyan">{x.t}</div>
                      <div className="text-sm">{x.d}</div>
                    </div>
                    <StatusDot tone={x.tone} />
                  </li>
                ))}
              </ul>
            </HoloCard>
          </div>

          {/* Federated mesh visualization */}
          <div className="col-span-12">
            <HoloCard
              title="Federated Security Mesh"
              subtitle="Realtime intelligence sharing between SentinelX modules"
              glow="cyan"
              badge={<div className="flex gap-3"><StatusDot tone="green" label="6 NODES" /><StatusDot tone="cyan" label="14.2 GB/s" /></div>}
            >
              <div className="grid lg:grid-cols-3 gap-6 items-center">
                <div className="lg:col-span-2">
                  <MeshGraph />
                </div>
                <div className="space-y-3">
                  <h4 className="font-display text-sm tracking-widest text-neon-cyan">ACTIVE STREAMS</h4>
                  {[
                    { from: "Monitorix → MI-AI", count: "2,147 ev/s", tone: "cyan" as const },
                    { from: "UniCloudOps → SentinelX", count: "812 ev/s", tone: "green" as const },
                    { from: "Healthcare → MI-AI", count: "521 ev/s", tone: "purple" as const },
                    { from: "RedRainbow → Forensics", count: "98 ev/s", tone: "orange" as const },
                    { from: "MI-AI → Isolation Net", count: "12 ev/s", tone: "red" as const },
                  ].map((s, i) => (
                    <div key={i} className="flex items-center justify-between rounded-md border border-border bg-surface/40 px-3 py-2">
                      <div className="flex items-center gap-2 text-xs"><StatusDot tone={s.tone} /><span className="font-mono">{s.from}</span></div>
                      <span className="text-xs text-muted-foreground font-mono">{s.count}</span>
                    </div>
                  ))}
                  <div className="rounded-md border border-electric-purple/40 bg-electric-purple/5 p-3">
                    <div className="flex items-center gap-2 text-xs text-electric-purple font-mono uppercase tracking-widest">
                      <ShieldCheck className="h-3.5 w-3.5" /> Zero-Trust Verified
                    </div>
                    <p className="text-xs text-muted-foreground mt-1">
                      All inter-module traffic mTLS · ed25519 attestation · 0 anomalies in last 24h
                    </p>
                  </div>
                </div>
              </div>
            </HoloCard>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
