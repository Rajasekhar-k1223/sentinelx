import { createFileRoute } from "@tanstack/react-router";
import { ModuleScaffold, HoloCard, StatusDot } from "@/components/soc/ModuleScaffold";
import { Crosshair, Play, GitBranch } from "lucide-react";

export const Route = createFileRoute("/redrainbow")({
  head: () => ({ meta: [{ title: "RedRainbow · SecOps" }] }),
  component: RedRainbowPage,
});

function RedRainbowPage() {
  return (
    <ModuleScaffold
      eyebrow="REDRAINBOW · OFFENSIVE SECURITY"
      title="Adversarial Operations Lab"
      description="Continuous attack simulation, pentest orchestration, and purple-team exercises."
      accent={<><StatusDot tone="orange" label="12 SCANS RUNNING"/><StatusDot tone="purple" label="3 CAMPAIGNS"/></>}
    >
      <div className="grid grid-cols-12 gap-4">
        <div className="col-span-12 lg:col-span-8">
          <HoloCard title="Active Attack Paths" subtitle="MITRE ATT&CK mapped" glow="red">
            <div className="space-y-2">
              {[
                {p:"Initial Access → Phishing → C2 Beacon → Lateral → DC Compromise", s:"FOUND", t:"red" as const},
                {p:"Exposed S3 → IAM token theft → Cross-account assume → Data exfil", s:"FOUND", t:"orange" as const},
                {p:"FHIR endpoint enum → JWT replay → PHI dump", s:"BLOCKED", t:"green" as const},
                {p:"VPN brute → MFA bypass → Internal recon", s:"BLOCKED", t:"green" as const},
              ].map((x,i)=>(
                <div key={i} className="rounded-md border border-border bg-surface/40 p-3 flex items-center gap-3">
                  <GitBranch className="h-4 w-4 text-muted-foreground"/>
                  <div className="flex-1 font-mono text-xs">{x.p}</div>
                  <StatusDot tone={x.t} label={x.s}/>
                </div>
              ))}
            </div>
          </HoloCard>
        </div>
        <div className="col-span-12 lg:col-span-4">
          <HoloCard title="Simulation Console" subtitle="purple-team playbooks" glow="purple">
            {["BEC + ransomware chain","Insider PHI exfil","Cloud token theft","Supply chain dep poison"].map(s=>(
              <button key={s} className="w-full mb-2 rounded-md border border-border bg-surface/40 hover:border-electric-purple/60 px-3 py-2 text-left text-sm flex items-center justify-between">
                <span className="flex items-center gap-2"><Crosshair className="h-4 w-4 text-electric-purple"/>{s}</span>
                <Play className="h-3.5 w-3.5 text-electric-purple"/>
              </button>
            ))}
          </HoloCard>
        </div>
      </div>
    </ModuleScaffold>
  );
}
