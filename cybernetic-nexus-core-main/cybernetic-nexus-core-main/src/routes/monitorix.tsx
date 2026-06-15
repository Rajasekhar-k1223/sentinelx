import { createFileRoute } from "@tanstack/react-router";
import { ModuleScaffold, HoloCard, StatusDot } from "@/components/soc/ModuleScaffold";
import { Sparkline } from "@/components/soc/Sparkline";
import { Cpu, ShieldCheck, Lock } from "lucide-react";

export const Route = createFileRoute("/monitorix")({
  head: () => ({ meta: [{ title: "Monitorix · Endpoints" }] }),
  component: MonitorixPage,
});

const endpoints = [
  { id:"laptop-204", os:"win11", user:"l.chen", risk:92, tone:"red" as const, last:"now" },
  { id:"srv-db-07",  os:"linux", user:"system", risk:48, tone:"orange" as const, last:"3s" },
  { id:"phone-mr-31",os:"ios",   user:"m.reed", risk:14, tone:"green" as const, last:"5s" },
  { id:"mac-art-04", os:"macos", user:"a.rust", risk:71, tone:"orange" as const, last:"1s" },
  { id:"srv-fhir-02",os:"linux", user:"system", risk:33, tone:"cyan" as const, last:"now" },
];

function MonitorixPage() {
  return (
    <ModuleScaffold
      eyebrow="MONITORIX · ENDPOINT SECURITY"
      title="Agent Mesh"
      description="38,402 of 38,510 endpoint agents reporting. Live process, behavior, and integrity telemetry."
      accent={<><StatusDot tone="green" label="99.7% HEALTHY"/><StatusDot tone="red" label="108 QUARANTINED"/></>}
    >
      <div className="grid grid-cols-12 gap-4">
        {[
          { l:"CPU avg", v:"34%", c:"var(--neon-cyan)" },
          { l:"Memory avg", v:"61%", c:"var(--electric-purple)" },
          { l:"EDR events / s", v:"2.1k", c:"var(--ai-green)" },
          { l:"Suspicious procs", v:"47", c:"var(--alert-red)" },
        ].map(s=>(
          <div key={s.l} className="col-span-6 lg:col-span-3 holo-card glass p-4">
            <div className="relative z-10">
              <div className="text-[10px] font-mono uppercase tracking-widest text-muted-foreground">{s.l}</div>
              <div className="font-display text-2xl mt-1" style={{color:s.c,textShadow:`0 0 12px ${s.c}`}}>{s.v}</div>
              <Sparkline data={Array.from({length:18},()=>Math.random()*60+20)} color={s.c} height={36}/>
            </div>
          </div>
        ))}

        <div className="col-span-12 xl:col-span-8">
          <HoloCard title="Endpoint Inventory" subtitle="risk-ranked · realtime">
            <table className="w-full text-sm">
              <thead><tr className="text-[10px] uppercase tracking-wider text-muted-foreground border-b border-border">
                <th className="text-left py-2 font-mono font-normal">Endpoint</th>
                <th className="text-left py-2 font-mono font-normal">OS</th>
                <th className="text-left py-2 font-mono font-normal">User</th>
                <th className="text-left py-2 font-mono font-normal">Risk</th>
                <th className="text-left py-2 font-mono font-normal">Last seen</th>
                <th></th>
              </tr></thead>
              <tbody>
                {endpoints.map(e=>(
                  <tr key={e.id} className="border-b border-border/40 hover:bg-surface/40">
                    <td className="py-2.5 font-mono text-xs">{e.id}</td>
                    <td className="py-2.5 text-xs font-mono text-muted-foreground uppercase">{e.os}</td>
                    <td className="py-2.5 text-xs font-mono text-muted-foreground">{e.user}</td>
                    <td className="py-2.5">
                      <div className="flex items-center gap-2">
                        <div className="h-1.5 w-24 rounded-full bg-surface overflow-hidden">
                          <div className="h-full rounded-full" style={{
                            width:`${e.risk}%`,
                            background: e.risk>80?"var(--alert-red)":e.risk>50?"var(--warning-orange)":"var(--ai-green)",
                            boxShadow:`0 0 8px ${e.risk>80?"var(--alert-red)":e.risk>50?"var(--warning-orange)":"var(--ai-green)"}`
                          }}/>
                        </div>
                        <span className="text-xs font-mono">{e.risk}</span>
                      </div>
                    </td>
                    <td className="py-2.5 text-xs font-mono text-muted-foreground">{e.last}</td>
                    <td className="py-2.5">
                      <button className="text-[10px] font-mono uppercase tracking-widest text-alert-red border border-alert-red/40 rounded px-2 py-1 inline-flex items-center gap-1">
                        <Lock className="h-3 w-3"/> isolate
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </HoloCard>
        </div>

        <div className="col-span-12 xl:col-span-4 space-y-4">
          <HoloCard title="Suspicious Processes" glow="red">
            <ul className="text-xs font-mono space-y-2">
              {[
                {p:"powershell.exe -enc JABz…", h:"laptop-204", s:"red"},
                {p:"rundll32 advapi32,#5", h:"mac-art-04", s:"orange"},
                {p:"mimikatz.exe", h:"srv-db-07", s:"red"},
                {p:"ssh tun -R 4444", h:"laptop-204", s:"orange"},
              ].map((x,i)=>(
                <li key={i} className="flex items-start gap-2">
                  <StatusDot tone={x.s as any}/>
                  <div className="flex-1">
                    <div className="text-foreground truncate">{x.p}</div>
                    <div className="text-muted-foreground">{x.h}</div>
                  </div>
                </li>
              ))}
            </ul>
          </HoloCard>
          <HoloCard title="Agent Build" glow="green">
            <div className="flex items-center gap-3 text-sm">
              <Cpu className="h-5 w-5 text-ai-green"/>
              <div>
                <div>Monitorix Agent <span className="font-mono text-neon-cyan">v3.18.2</span></div>
                <div className="text-xs text-muted-foreground font-mono flex items-center gap-1"><ShieldCheck className="h-3 w-3"/> Signed · attested</div>
              </div>
            </div>
          </HoloCard>
        </div>
      </div>
    </ModuleScaffold>
  );
}
