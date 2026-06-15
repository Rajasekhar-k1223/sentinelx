import { createFileRoute } from "@tanstack/react-router";
import { ModuleScaffold, HoloCard, StatusDot } from "@/components/soc/ModuleScaffold";
import { AttackMap } from "@/components/soc/AttackMap";
import { Sparkline } from "@/components/soc/Sparkline";

export const Route = createFileRoute("/attack-map")({
  head: () => ({ meta: [{ title: "Live Attack Map · SentinelX" }] }),
  component: AttackMapPage,
});

function AttackMapPage() {
  return (
    <ModuleScaffold
      eyebrow="LIVE THREAT TELEMETRY"
      title="Global Attack Map"
      description="Realtime kill-chain visualization across all federated SentinelX edge agents."
      accent={<><StatusDot tone="red" label="3 CRITICAL" /><StatusDot tone="orange" label="12 HIGH" /></>}
    >
      <HoloCard glow="cyan" title="World" subtitle="Edge agent telemetry">
        <AttackMap />
      </HoloCard>
      <div className="grid lg:grid-cols-3 gap-4">
        {["Inbound Volume","Outbound Beacons","Blocked Sessions"].map((l,i)=>(
          <HoloCard key={l} title={l} subtitle="last 60 minutes">
            <Sparkline data={Array.from({length:24},()=>Math.random()*100)} color={["var(--neon-cyan)","var(--alert-red)","var(--ai-green)"][i]} height={90}/>
          </HoloCard>
        ))}
      </div>
    </ModuleScaffold>
  );
}
