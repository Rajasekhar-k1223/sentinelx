import { createFileRoute } from "@tanstack/react-router";
import { ModuleScaffold, HoloCard, StatusDot } from "@/components/soc/ModuleScaffold";

export const Route = createFileRoute("/forensics")({
  head: () => ({ meta: [{ title: "AI Forensics · SentinelX" }] }),
  component: ForensicsPage,
});

const events = [
  { t:"00:00:02", e:"Mail delivered", d:"HR_Onboarding_2026.docm", tone:"cyan" as const },
  { t:"00:00:18", e:"User opened document", d:"l.chen @ laptop-204", tone:"cyan" as const },
  { t:"00:00:47", e:"PowerShell child spawned", d:"WINWORD.EXE → powershell.exe -enc …", tone:"orange" as const },
  { t:"00:01:12", e:"TLS to newly-registered domain", d:"login-microsft-update[.]com", tone:"orange" as const },
  { t:"00:02:12", e:"LSASS memory read", d:"credential harvest", tone:"red" as const },
  { t:"00:02:14", e:"SMB lateral attempt", d:"laptop-204 → dc01.corp.internal — BLOCKED", tone:"red" as const },
  { t:"00:02:15", e:"Endpoint isolated", d:"Monitorix policy AUTO-ISO", tone:"green" as const },
];

function ForensicsPage() {
  return (
    <ModuleScaffold
      eyebrow="AI FORENSICS"
      title="Replay Timeline"
      description="Microsecond-resolution forensic reconstruction of incident INC-90412 — assembled by MI-AI."
      accent={<StatusDot tone="purple" label="REPLAY READY"/>}
    >
      <HoloCard title="Kill-chain Replay" subtitle="INC-90412 · laptop-204" glow="purple">
        <ol className="relative border-l border-border ml-2 space-y-4">
          {events.map((e,i)=>(
            <li key={i} className="pl-5 relative">
              <span className="absolute -left-[5px] top-1.5 h-2.5 w-2.5 rounded-full"
                    style={{
                      background: e.tone==="red"?"var(--alert-red)":e.tone==="orange"?"var(--warning-orange)":e.tone==="green"?"var(--ai-green)":"var(--neon-cyan)",
                      boxShadow: `0 0 8px currentColor`,
                    }}/>
              <div className="flex items-baseline gap-3">
                <span className="font-mono text-[11px] text-neon-cyan">{e.t}</span>
                <span className="text-sm">{e.e}</span>
              </div>
              <div className="text-xs font-mono text-muted-foreground">{e.d}</div>
            </li>
          ))}
        </ol>
      </HoloCard>
    </ModuleScaffold>
  );
}
