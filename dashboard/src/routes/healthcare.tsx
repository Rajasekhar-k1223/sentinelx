import { createFileRoute } from "@tanstack/react-router";
import { ModuleScaffold, HoloCard, StatusDot } from "@/components/soc/ModuleScaffold";
import { HeartPulse, FileLock2 } from "lucide-react";

export const Route = createFileRoute("/healthcare")({
  head: () => ({ meta: [{ title: "Healthcare Security · SentinelX" }] }),
  component: HealthcarePage,
});

function HealthcarePage() {
  return (
    <ModuleScaffold
      eyebrow="HEALTHCARE SECURITY · HIPAA · FHIR"
      title="Clinical Intelligence Shield"
      description="PHI access lineage, FHIR endpoint posture and clinical workflow risk — under continuous HIPAA audit."
      accent={<><StatusDot tone="orange" label="PHI ANOMALY"/><StatusDot tone="green" label="HIPAA OK"/></>}
    >
      <div className="grid grid-cols-12 gap-4">
        {[
          {l:"PHI reads / 5m", v:"2,113", c:"var(--healthcare)"},
          {l:"Anomalous reads", v:"11", c:"var(--alert-red)"},
          {l:"FHIR endpoints", v:"38", c:"var(--neon-cyan)"},
          {l:"Audit gaps", v:"0", c:"var(--ai-green)"},
        ].map(s=>(
          <div key={s.l} className="col-span-6 lg:col-span-3 holo-card glass p-4">
            <div className="relative z-10">
              <div className="text-[10px] font-mono uppercase tracking-widest text-muted-foreground">{s.l}</div>
              <div className="font-display text-3xl mt-1" style={{color:s.c, textShadow:`0 0 12px ${s.c}`}}>{s.v}</div>
            </div>
          </div>
        ))}

        <div className="col-span-12 lg:col-span-7">
          <HoloCard title="PHI Access Lineage" subtitle="patient_id → user → endpoint" glow="cyan">
            <table className="w-full text-sm">
              <thead><tr className="text-[10px] uppercase tracking-wider text-muted-foreground border-b border-border">
                <th className="text-left py-2 font-mono font-normal">Patient</th>
                <th className="text-left py-2 font-mono font-normal">User</th>
                <th className="text-left py-2 font-mono font-normal">Dept</th>
                <th className="text-left py-2 font-mono font-normal">Reason</th>
                <th className="text-left py-2 font-mono font-normal">Risk</th>
              </tr></thead>
              <tbody>
                {[
                  {p:"PT-441298", u:"dr.lee", d:"Oncology", r:"Treatment", t:"green" as const, x:"NORMAL"},
                  {p:"PT-228194", u:"svc.export", d:"—", r:"BULK QUERY", t:"red" as const, x:"ANOMALY"},
                  {p:"PT-119820", u:"n.harris", d:"ER", r:"Triage", t:"green" as const, x:"NORMAL"},
                  {p:"PT-554019", u:"dr.patel", d:"Cardiology", r:"Off-hours read", t:"orange" as const, x:"REVIEW"},
                ].map(r=>(
                  <tr key={r.p} className="border-b border-border/40">
                    <td className="py-2.5 font-mono text-xs">{r.p}</td>
                    <td className="py-2.5 font-mono text-xs">{r.u}</td>
                    <td className="py-2.5 text-xs">{r.d}</td>
                    <td className="py-2.5 text-xs">{r.r}</td>
                    <td><StatusDot tone={r.t} label={r.x}/></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </HoloCard>
        </div>
        <div className="col-span-12 lg:col-span-5 space-y-4">
          <HoloCard title="FHIR Posture" glow="green">
            <ul className="space-y-2 text-sm">
              {[
                {n:"oncology-svc-12", v:"R4 · TLS1.3", s:"green" as const},
                {n:"radiology-svc-04", v:"R4 · TLS1.3", s:"green" as const},
                {n:"legacy-stu3-01", v:"STU3 · TLS1.2", s:"orange" as const},
              ].map(x=>(
                <li key={x.n} className="flex items-center justify-between rounded-md border border-border bg-surface/40 px-3 py-2">
                  <div className="flex items-center gap-2"><FileLock2 className="h-4 w-4 text-healthcare"/><span className="font-mono text-xs">{x.n}</span></div>
                  <div className="flex items-center gap-3"><span className="text-[10px] font-mono text-muted-foreground">{x.v}</span><StatusDot tone={x.s}/></div>
                </li>
              ))}
            </ul>
          </HoloCard>
          <HoloCard title="HIPAA Audit" glow="cyan">
            <div className="flex items-center gap-3 text-sm">
              <HeartPulse className="h-6 w-6 text-healthcare"/>
              <div>
                <div>Continuous evidence collection</div>
                <div className="text-xs text-muted-foreground font-mono">Last attest: 4m ago · 0 gaps</div>
              </div>
            </div>
          </HoloCard>
        </div>
      </div>
    </ModuleScaffold>
  );
}
