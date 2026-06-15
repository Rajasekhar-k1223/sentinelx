import { createFileRoute } from "@tanstack/react-router";
import { ModuleScaffold, HoloCard, StatusDot } from "@/components/soc/ModuleScaffold";
import { MeshGraph } from "@/components/soc/MeshGraph";

export const Route = createFileRoute("/mesh")({
  head: () => ({ meta: [{ title: "Federated Mesh · SentinelX" }] }),
  component: MeshPage,
});

function MeshPage() {
  return (
    <ModuleScaffold
      eyebrow="FEDERATED SECURITY MESH"
      title="Inter-Module Intelligence Fabric"
      description="Realtime, zero-trust signal exchange across all SentinelX modules and edge agents."
      accent={<StatusDot tone="green" label="6 NODES · 14.2 GB/s"/>}
    >
      <HoloCard glow="cyan" title="Topology" subtitle="ed25519 attested · mTLS">
        <div className="grid lg:grid-cols-3 gap-6 items-center">
          <div className="lg:col-span-2"><MeshGraph/></div>
          <div className="space-y-2">
            {[
              {n:"Monitorix ↔ MI-AI", v:"2,147 ev/s", t:"cyan" as const},
              {n:"UniCloudOps ↔ SentinelX", v:"812 ev/s", t:"green" as const},
              {n:"Healthcare ↔ MI-AI", v:"521 ev/s", t:"purple" as const},
              {n:"RedRainbow ↔ Forensics", v:"98 ev/s", t:"orange" as const},
              {n:"MI-AI ↔ Isolation Net", v:"12 ev/s", t:"red" as const},
            ].map((s,i)=>(
              <div key={i} className="rounded-md border border-border bg-surface/40 px-3 py-2 flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs"><StatusDot tone={s.t}/><span className="font-mono">{s.n}</span></div>
                <span className="text-xs font-mono text-muted-foreground">{s.v}</span>
              </div>
            ))}
          </div>
        </div>
      </HoloCard>
    </ModuleScaffold>
  );
}
