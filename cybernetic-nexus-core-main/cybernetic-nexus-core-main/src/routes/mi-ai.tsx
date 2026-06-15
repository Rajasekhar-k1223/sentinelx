import { createFileRoute } from "@tanstack/react-router";
import { ModuleScaffold, HoloCard, StatusDot } from "@/components/soc/ModuleScaffold";
import { Brain, Sparkles } from "lucide-react";

export const Route = createFileRoute("/mi-ai")({
  head: () => ({ meta: [{ title: "MI-AI · Intelligence Engine" }] }),
  component: MIAIPage,
});

function MIAIPage() {
  return (
    <ModuleScaffold
      eyebrow="MI-AI · REASONING ENGINE"
      title="Autonomous Threat Cognition"
      description="Behavioral baselines, anomaly graphs, and AI-generated incident narratives — explainable end-to-end."
      accent={<><StatusDot tone="cyan" label="v4.21"/><StatusDot tone="green" label="98.4% CONF"/></>}
    >
      <div className="grid grid-cols-12 gap-4">
        <div className="col-span-12 lg:col-span-7">
          <HoloCard title="AI Incident Narrative" subtitle="INC-90412 · auto-generated" glow="purple">
            <div className="space-y-3 text-sm leading-relaxed">
              <p><span className="text-electric-purple font-mono text-xs">[00:00:02]</span> A spear-phishing email impersonating an internal HR notice was opened on <span className="text-neon-cyan font-mono">laptop-204</span>.</p>
              <p><span className="text-electric-purple font-mono text-xs">[00:00:47]</span> A signed-but-anomalous PowerShell child of Word.exe established an outbound TLS session to a newly-registered domain (registered 4 hours prior).</p>
              <p><span className="text-electric-purple font-mono text-xs">[00:02:12]</span> Credentials harvested via in-memory LSASS access. MI-AI matches behaviour to <span className="text-alert-red">APT-Volt</span> with 94% confidence.</p>
              <p><span className="text-electric-purple font-mono text-xs">[00:02:14]</span> Lateral SMB session attempt against <span className="text-neon-cyan font-mono">dc01.corp.internal</span> — blocked by Monitorix isolation policy.</p>
            </div>
            <div className="mt-4 flex gap-2">
              <button className="rounded border border-electric-purple/60 bg-electric-purple/10 text-electric-purple px-3 py-1.5 text-[10px] font-mono uppercase tracking-widest inline-flex items-center gap-2"><Sparkles className="h-3 w-3"/> Regenerate</button>
              <button className="rounded border border-border text-muted-foreground px-3 py-1.5 text-[10px] font-mono uppercase tracking-widest">Export PDF</button>
            </div>
          </HoloCard>
        </div>
        <div className="col-span-12 lg:col-span-5 space-y-4">
          <HoloCard title="Behavioral Anomaly Heatmap" glow="cyan">
            <div className="grid grid-cols-12 gap-0.5">
              {Array.from({length:84}).map((_,i)=>{
                const v=Math.random();
                const c = v>0.9?"var(--alert-red)":v>0.7?"var(--warning-orange)":v>0.4?"var(--neon-cyan)":"var(--surface-elevated)";
                return <div key={i} className="aspect-square rounded-sm" style={{background:c, boxShadow:v>0.7?`0 0 6px ${c}`:undefined}}/>;
              })}
            </div>
            <div className="mt-2 flex justify-between text-[10px] font-mono text-muted-foreground"><span>mon</span><span>tue</span><span>wed</span><span>thu</span><span>fri</span><span>sat</span><span>sun</span></div>
          </HoloCard>
          <HoloCard title="Reasoning Trace" glow="purple">
            <ul className="text-xs font-mono space-y-1.5 text-muted-foreground">
              <li><span className="text-neon-cyan">▸</span> embed(event=lsass.read) → cluster #44 (cred-theft)</li>
              <li><span className="text-neon-cyan">▸</span> graph(host→host) → unusual edge weight 3.8σ</li>
              <li><span className="text-neon-cyan">▸</span> ttp_match(APT-Volt) = 0.94</li>
              <li><span className="text-alert-red">▸</span> policy(isolate) → recommend</li>
            </ul>
          </HoloCard>
        </div>
        <div className="col-span-12">
          <HoloCard title="Behavioral Baselines" subtitle="MI-AI fleet profile">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                {l:"Models in production", v:"42"},
                {l:"Events / second", v:"2,147"},
                {l:"False positive rate", v:"0.31%"},
                {l:"Mean time to triage", v:"2.4s"},
              ].map(x=>(
                <div key={x.l} className="rounded-md border border-border bg-surface/40 p-3">
                  <div className="font-display text-2xl text-neon-cyan text-glow-cyan">{x.v}</div>
                  <div className="text-[10px] font-mono uppercase tracking-widest text-muted-foreground">{x.l}</div>
                </div>
              ))}
            </div>
          </HoloCard>
        </div>
      </div>
    </ModuleScaffold>
  );
}
