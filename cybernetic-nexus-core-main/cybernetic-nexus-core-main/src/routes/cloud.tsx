import { createFileRoute } from "@tanstack/react-router";
import { ModuleScaffold, HoloCard, StatusDot } from "@/components/soc/ModuleScaffold";
import { Cloud } from "lucide-react";

export const Route = createFileRoute("/cloud")({
  head: () => ({ meta: [{ title: "UniCloudOps · Cloud Security" }] }),
  component: CloudPage,
});

const clouds = [
  { name:"AWS", regions:14, score:82, alerts:7, tone:"orange" as const, color:"var(--warning-orange)" },
  { name:"Azure", regions:9, score:91, alerts:2, tone:"green" as const, color:"var(--ai-green)" },
  { name:"GCP", regions:6, score:88, alerts:4, tone:"cyan" as const, color:"var(--neon-cyan)" },
];

function CloudPage() {
  return (
    <ModuleScaffold
      eyebrow="UNICLOUDOPS · MULTI-CLOUD SECURITY"
      title="Cloud Plane Topology"
      description="IAM, network, posture and billing-anomaly intelligence across AWS, Azure, GCP."
      accent={<StatusDot tone="orange" label="DEGRADED · AWS eu-west-2"/>}
    >
      <div className="grid grid-cols-12 gap-4">
        {clouds.map(c=>(
          <div key={c.name} className="col-span-12 md:col-span-4 holo-card glass p-5">
            <div className="relative z-10">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2"><Cloud className="h-5 w-5" style={{color:c.color}}/><span className="font-display tracking-widest">{c.name}</span></div>
                <StatusDot tone={c.tone}/>
              </div>
              <div className="mt-4 grid grid-cols-3 text-center">
                <div><div className="font-display text-2xl" style={{color:c.color,textShadow:`0 0 10px ${c.color}`}}>{c.score}</div><div className="text-[10px] font-mono text-muted-foreground">POSTURE</div></div>
                <div><div className="font-display text-2xl">{c.regions}</div><div className="text-[10px] font-mono text-muted-foreground">REGIONS</div></div>
                <div><div className="font-display text-2xl text-alert-red">{c.alerts}</div><div className="text-[10px] font-mono text-muted-foreground">ALERTS</div></div>
              </div>
            </div>
          </div>
        ))}

        <div className="col-span-12 lg:col-span-7">
          <HoloCard title="IAM Risk Graph" subtitle="overprivileged identities" glow="purple">
            <div className="space-y-2 text-sm">
              {[
                {n:"svc-deployer", r:"AdministratorAccess", risk:"CRITICAL", t:"red" as const},
                {n:"ci-runner-prod", r:"PowerUser + s3:*", risk:"HIGH", t:"orange" as const},
                {n:"analyst-readonly", r:"Read + IAM list", risk:"MEDIUM", t:"cyan" as const},
              ].map(x=>(
                <div key={x.n} className="rounded-md border border-border bg-surface/40 p-3 flex items-center justify-between">
                  <div>
                    <div className="font-mono text-xs">{x.n}</div>
                    <div className="text-[11px] text-muted-foreground">{x.r}</div>
                  </div>
                  <StatusDot tone={x.t} label={x.risk}/>
                </div>
              ))}
            </div>
          </HoloCard>
        </div>
        <div className="col-span-12 lg:col-span-5">
          <HoloCard title="Billing Anomaly" subtitle="cost-as-signal" glow="red">
            <div className="font-display text-3xl text-alert-red text-glow-red">+ $4,812 / hr</div>
            <p className="text-xs text-muted-foreground mt-1">Unusual EC2 g5.48xlarge usage in eu-west-2 — potential cryptojacking. AI confidence 91%.</p>
            <button className="mt-3 rounded border border-alert-red/60 bg-alert-red/10 text-alert-red px-3 py-1.5 text-[10px] font-mono uppercase tracking-widest">Quarantine subnet</button>
          </HoloCard>
        </div>
      </div>
    </ModuleScaffold>
  );
}
