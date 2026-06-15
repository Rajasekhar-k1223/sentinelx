import { createFileRoute } from "@tanstack/react-router";
import { ModuleScaffold, HoloCard, StatusDot } from "@/components/soc/ModuleScaffold";

export const Route = createFileRoute("/settings")({
  head: () => ({ meta: [{ title: "Settings · RBAC" }] }),
  component: SettingsPage,
});

function SettingsPage() {
  return (
    <ModuleScaffold
      eyebrow="SETTINGS · RBAC"
      title="Identity, Roles & Policy"
      description="Manage operators, clearance levels, and zero-trust policy bindings."
      accent={<StatusDot tone="cyan" label="ZERO-TRUST"/>}
    >
      <div className="grid lg:grid-cols-2 gap-4">
        <HoloCard title="Operators" glow="cyan">
          <table className="w-full text-sm">
            <tbody>
              {[
                {n:"V. Reyes",  r:"L3 Analyst", c:"CLR-7"},
                {n:"K. Tanaka", r:"Cloud Lead", c:"CLR-6"},
                {n:"S. Okafor", r:"IR Manager", c:"CLR-8"},
                {n:"auto-mi",   r:"AI Service Acct", c:"SYS"},
              ].map(o=>(
                <tr key={o.n} className="border-b border-border/40">
                  <td className="py-2.5">{o.n}</td>
                  <td className="py-2.5 text-xs text-muted-foreground">{o.r}</td>
                  <td className="py-2.5 font-mono text-xs text-neon-cyan">{o.c}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </HoloCard>
        <HoloCard title="Policies" glow="purple">
          <ul className="space-y-2 text-sm">
            {[
              {n:"Two-person rule · mesh lockdown", v:true},
              {n:"AI auto-isolate on conf > 0.92", v:true},
              {n:"PHI bulk export · break-glass", v:true},
              {n:"Cloud key rotation · 24h", v:true},
            ].map(p=>(
              <li key={p.n} className="flex items-center justify-between border border-border rounded-md px-3 py-2">
                <span>{p.n}</span>
                <span className="text-[10px] font-mono uppercase text-ai-green tracking-widest">ENFORCED</span>
              </li>
            ))}
          </ul>
        </HoloCard>
      </div>
    </ModuleScaffold>
  );
}
