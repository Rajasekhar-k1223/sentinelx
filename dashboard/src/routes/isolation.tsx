import { createFileRoute } from "@tanstack/react-router";
import { ModuleScaffold, HoloCard, StatusDot } from "@/components/soc/ModuleScaffold";
import { Lock } from "lucide-react";

export const Route = createFileRoute("/isolation")({
  head: () => ({ meta: [{ title: "Isolation Center · SentinelX" }] }),
  component: IsolationPage,
});

function IsolationPage() {
  return (
    <ModuleScaffold
      eyebrow="ISOLATION & CONTAINMENT"
      title="Quarantine Net"
      description="Air-gap compromised assets at the network and identity layer simultaneously."
      accent={<StatusDot tone="cyan" label="STANDBY"/>}
    >
      <div className="grid grid-cols-12 gap-4">
        <div className="col-span-12 lg:col-span-8">
          <HoloCard title="Isolated Assets" glow="red">
            <table className="w-full text-sm">
              <thead><tr className="text-[10px] uppercase tracking-wider text-muted-foreground border-b border-border">
                <th className="text-left py-2 font-mono font-normal">Asset</th>
                <th className="text-left py-2 font-mono font-normal">Layer</th>
                <th className="text-left py-2 font-mono font-normal">Since</th>
                <th className="text-left py-2 font-mono font-normal">Status</th>
              </tr></thead>
              <tbody>
                {[
                  {a:"laptop-204", l:"NET + IAM", t:"00:02:15", s:"red" as const, x:"ACTIVE"},
                  {a:"svc-deployer", l:"IAM", t:"00:14:30", s:"orange" as const, x:"PARTIAL"},
                  {a:"srv-db-07", l:"NET", t:"00:33:09", s:"red" as const, x:"ACTIVE"},
                ].map(r=>(
                  <tr key={r.a} className="border-b border-border/40">
                    <td className="py-2.5 font-mono text-xs">{r.a}</td>
                    <td className="py-2.5 text-xs">{r.l}</td>
                    <td className="py-2.5 font-mono text-xs text-muted-foreground">{r.t}</td>
                    <td><StatusDot tone={r.s} label={r.x}/></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </HoloCard>
        </div>
        <div className="col-span-12 lg:col-span-4">
          <HoloCard title="Emergency Switch" glow="red">
            <p className="text-xs text-muted-foreground">Triggers a fleet-wide adaptive lockdown — preserves clinical workflows, severs known C2.</p>
            <button className="mt-4 w-full rounded-md border border-alert-red/70 bg-alert-red/10 text-alert-red px-3 py-3 text-sm font-mono uppercase tracking-widest inline-flex items-center justify-center gap-2 hover:bg-alert-red/20 shadow-[var(--shadow-glow-red)]">
              <Lock className="h-4 w-4"/> Initiate Mesh Lockdown
            </button>
            <div className="mt-3 text-[10px] font-mono text-muted-foreground">Requires CLR-7 · two-person rule enforced</div>
          </HoloCard>
        </div>
      </div>
    </ModuleScaffold>
  );
}
