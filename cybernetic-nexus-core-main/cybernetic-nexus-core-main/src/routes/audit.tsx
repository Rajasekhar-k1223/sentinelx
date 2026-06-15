import { createFileRoute } from "@tanstack/react-router";
import { ModuleScaffold, HoloCard, StatusDot } from "@/components/soc/ModuleScaffold";

export const Route = createFileRoute("/audit")({
  head: () => ({ meta: [{ title: "Audit Logs · SentinelX" }] }),
  component: AuditPage,
});

const rows = Array.from({length:14}).map((_,i)=>({
  t: `2026-05-29 13:${String(45-i).padStart(2,"0")}:${String((i*7)%60).padStart(2,"0")}`,
  u: ["v.reyes","k.tanaka","auto-mi","s.okafor","auto-policy"][i%5],
  a: ["incident.ack","endpoint.isolate","rule.update","login","key.rotate","incident.close"][i%6],
  o: ["INC-9041"+(2-(i%3)), "laptop-204", "rule:lateral-mv", "sso/okta", "akia…7q9"][i%5],
}));

function AuditPage() {
  return (
    <ModuleScaffold
      eyebrow="AUDIT LOGS"
      title="Immutable Activity Stream"
      description="Tamper-evident, signed audit trail of every analyst, agent and AI action."
      accent={<StatusDot tone="green" label="HASH CHAIN OK"/>}
    >
      <HoloCard title="Recent Events" glow="cyan">
        <table className="w-full text-sm">
          <thead><tr className="text-[10px] uppercase tracking-wider text-muted-foreground border-b border-border">
            <th className="text-left py-2 font-mono font-normal">Timestamp</th>
            <th className="text-left py-2 font-mono font-normal">Actor</th>
            <th className="text-left py-2 font-mono font-normal">Action</th>
            <th className="text-left py-2 font-mono font-normal">Object</th>
          </tr></thead>
          <tbody>
            {rows.map((r,i)=>(
              <tr key={i} className="border-b border-border/40 font-mono text-xs">
                <td className="py-2 text-muted-foreground">{r.t}</td>
                <td className="py-2 text-neon-cyan">{r.u}</td>
                <td className="py-2">{r.a}</td>
                <td className="py-2 text-muted-foreground">{r.o}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </HoloCard>
    </ModuleScaffold>
  );
}
