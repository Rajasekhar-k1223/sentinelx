import { createFileRoute } from "@tanstack/react-router";
import { ModuleScaffold, HoloCard, StatusDot } from "@/components/soc/ModuleScaffold";
import { ChevronRight, Filter, Play, Lock } from "lucide-react";

export const Route = createFileRoute("/incidents")({
  head: () => ({ meta: [{ title: "Incident Response · SentinelX" }] }),
  component: IncidentsPage,
});

const list = [
  { id:"INC-90412", sev:"CRITICAL", tone:"red" as const, title:"Lateral movement on DC01.corp", asset:"dc01.corp.internal", owner:"V. Reyes", t:"2m" },
  { id:"INC-90411", sev:"HIGH", tone:"orange" as const, title:"Bulk PHI export · oncology-svc", asset:"oncology-svc-12", owner:"AUTO-MI", t:"8m" },
  { id:"INC-90410", sev:"HIGH", tone:"orange" as const, title:"IAM privilege escalation", asset:"aws/prod-eu", owner:"K. Tanaka", t:"14m" },
  { id:"INC-90409", sev:"MEDIUM", tone:"cyan" as const, title:"DNS tunneling C2", asset:"laptop-204", owner:"AUTO-MI", t:"21m" },
  { id:"INC-90402", sev:"LOW", tone:"green" as const, title:"Failed login burst (resolved)", asset:"vpn-gw-01", owner:"closed", t:"1h" },
];

function IncidentsPage() {
  return (
    <ModuleScaffold
      eyebrow="INCIDENT RESPONSE"
      title="Active Incident Queue"
      description="Coordinate triage, containment and forensic handoff. Click an incident to enter the war-room view."
      accent={<><button className="rounded-md border border-border bg-surface/60 text-xs font-mono uppercase tracking-widest px-3 py-1.5 inline-flex items-center gap-2"><Filter className="h-3.5 w-3.5"/> Filter</button></>}
    >
      <div className="grid grid-cols-12 gap-4">
        <div className="col-span-12 xl:col-span-8 space-y-3">
          {list.map(i=>(
            <div key={i.id} className="holo-card glass p-4 flex items-center gap-4 hover:border-neon-cyan/60 transition cursor-pointer">
              <div className="relative z-10 flex-1 grid grid-cols-6 gap-3 items-center">
                <div className="col-span-1"><StatusDot tone={i.tone} label={i.sev}/></div>
                <div className="col-span-3">
                  <div className="text-sm">{i.title}</div>
                  <div className="text-[11px] font-mono text-muted-foreground">{i.id} · {i.asset}</div>
                </div>
                <div className="text-xs font-mono text-muted-foreground">{i.owner}</div>
                <div className="text-xs font-mono text-muted-foreground">{i.t} ago</div>
                <ChevronRight className="h-4 w-4 text-muted-foreground justify-self-end"/>
              </div>
            </div>
          ))}
        </div>
        <div className="col-span-12 xl:col-span-4 space-y-4">
          <HoloCard title="Playbook · Lateral Movement" subtitle="AI-orchestrated · 6 steps" glow="purple">
            <ol className="space-y-2 text-sm">
              {["Snapshot DC01 memory","Isolate DC01 from VLAN","Rotate krbtgt twice","Hunt for golden ticket","Reset privileged sessions","Forensic handoff"].map((s,n)=>(
                <li key={s} className="flex items-center gap-3">
                  <span className="h-6 w-6 rounded-full border border-electric-purple/50 text-electric-purple grid place-items-center text-xs font-mono">{n+1}</span>
                  <span className="flex-1">{s}</span>
                  {n<2 && <span className="text-[10px] font-mono text-ai-green">DONE</span>}
                </li>
              ))}
            </ol>
            <button className="mt-4 w-full rounded-md border border-electric-purple/60 bg-electric-purple/10 text-electric-purple px-3 py-2 text-xs font-mono uppercase tracking-widest inline-flex items-center justify-center gap-2">
              <Play className="h-3.5 w-3.5"/> Execute Next Step
            </button>
          </HoloCard>
          <HoloCard title="Containment" glow="red">
            <button className="w-full rounded-md border border-alert-red/60 bg-alert-red/10 text-alert-red px-3 py-2 text-xs font-mono uppercase tracking-widest inline-flex items-center justify-center gap-2">
              <Lock className="h-3.5 w-3.5"/> Quarantine Selected
            </button>
          </HoloCard>
        </div>
      </div>
    </ModuleScaffold>
  );
}
