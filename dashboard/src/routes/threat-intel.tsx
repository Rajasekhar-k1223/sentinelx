import { createFileRoute } from "@tanstack/react-router";
import { ModuleScaffold, HoloCard, StatusDot } from "@/components/soc/ModuleScaffold";

export const Route = createFileRoute("/threat-intel")({
  head: () => ({ meta: [{ title: "Threat Intelligence · SentinelX" }] }),
  component: ThreatIntelPage,
});

function ThreatIntelPage() {
  return (
    <ModuleScaffold
      eyebrow="THREAT INTELLIGENCE"
      title="Adversary Atlas"
      description="Curated by MI-AI from OSINT, ISAC, darknet, and federated SentinelX peers."
      accent={<StatusDot tone="purple" label="LIVE FEED"/>}
    >
      <div className="grid grid-cols-12 gap-4">
        <div className="col-span-12 lg:col-span-8">
          <HoloCard title="Active Adversary Clusters" glow="purple">
            <div className="grid sm:grid-cols-2 gap-3">
              {[
                {n:"APT-Volt", o:"State · CN-nexus", v:"Healthcare, energy", c:94, t:"red" as const},
                {n:"Scattered-Aurora", o:"Crime · EN-speaking", v:"SaaS, SSO", c:81, t:"orange" as const},
                {n:"BlackMatter-v3", o:"Crime · RU-nexus", v:"Manufacturing", c:72, t:"orange" as const},
                {n:"Storm-2891", o:"Hacktivist", v:"Public sector", c:55, t:"cyan" as const},
              ].map(a=>(
                <div key={a.n} className="rounded-md border border-border bg-surface/40 p-4">
                  <div className="flex items-center justify-between">
                    <div className="font-display tracking-widest text-neon-cyan">{a.n}</div>
                    <StatusDot tone={a.t}/>
                  </div>
                  <div className="text-[11px] font-mono text-muted-foreground mt-1">{a.o}</div>
                  <div className="text-xs mt-2">Targets: <span className="text-foreground">{a.v}</span></div>
                  <div className="mt-3 h-1.5 rounded-full bg-surface overflow-hidden">
                    <div className="h-full" style={{width:`${a.c}%`, background:"linear-gradient(90deg,var(--neon-cyan),var(--electric-purple))"}}/>
                  </div>
                  <div className="text-[10px] font-mono text-muted-foreground mt-1">confidence {a.c}%</div>
                </div>
              ))}
            </div>
          </HoloCard>
        </div>
        <div className="col-span-12 lg:col-span-4">
          <HoloCard title="Fresh IOCs · last 1h" glow="cyan">
            <ul className="font-mono text-xs space-y-1.5">
              {[
                "185.244.10.91",
                "hxxps://login-microsft-update[.]com",
                "SHA256: 9f2a…c108",
                "AS14061 / 45.77.0.0/16",
                "CVE-2026-3119",
                "credhound.exe (mz)",
              ].map(i=>(
                <li key={i} className="flex items-center justify-between border-b border-border/40 pb-1">
                  <span className="text-foreground truncate">{i}</span>
                  <button className="text-[10px] text-neon-cyan border border-neon-cyan/40 rounded px-1.5">BLOCK</button>
                </li>
              ))}
            </ul>
          </HoloCard>
        </div>
      </div>
    </ModuleScaffold>
  );
}
