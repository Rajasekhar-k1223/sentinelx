import { Link, useRouterState } from "@tanstack/react-router";
import { motion } from "motion/react";
import {
  Activity, Shield, Radar, Cloud, Brain, HeartPulse, AlertTriangle,
  Network, Lock, ScrollText, Settings, Search, Bell, Command, Crosshair, Workflow, FileSearch, LogOut
} from "lucide-react";
import { ReactNode, useState, useEffect } from "react";
import { StatusDot } from "./StatusDot";
import { cn } from "@/lib/utils";
import { SettingsModal } from "./SettingsModal";

const nav = [
  { group: "COMMAND", items: [
    { to: "/", label: "Command Center", icon: Command },
    { to: "/attack-map", label: "Live Attack Map", icon: Radar },
    { to: "/incidents", label: "Incident Response", icon: AlertTriangle },
  ]},
  { group: "MODULES", items: [
    { to: "/monitorix", label: "Monitorix · Endpoints", icon: Activity },
    { to: "/redrainbow", label: "RedRainbow · SecOps", icon: Crosshair },
    { to: "/cloud", label: "UniCloudOps", icon: Cloud },
    { to: "/mi-ai", label: "MI-AI Engine", icon: Brain },
    { to: "/healthcare", label: "Healthcare Security", icon: HeartPulse },
  ]},
  { group: "INTELLIGENCE", items: [
    { to: "/threat-intel", label: "Threat Intelligence", icon: Shield },
    { to: "/forensics", label: "AI Forensics", icon: FileSearch },
    { to: "/isolation", label: "Isolation Center", icon: Lock },
    { to: "/mesh", label: "Federated Mesh", icon: Network },
  ]},
  { group: "SYSTEM", items: [
    { to: "/audit", label: "Audit Logs", icon: ScrollText },
    { to: "/settings", label: "Settings · RBAC", icon: Settings },
  ]},
] as const;

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = useRouterState({ select: s => s.location.pathname });
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const userStr = localStorage.getItem("sentinelx_user");
    const cookies = document.cookie.split(";").reduce((acc, c) => {
      const [k, v] = c.trim().split("=");
      acc[k] = v;
      return acc;
    }, {} as Record<string, string>);
    
    const token = cookies["sentinelx_auth_token"];
    if (!token || !userStr) {
      window.location.href = "/login";
      return;
    }
    try {
      setCurrentUser(JSON.parse(userStr));
      setReady(true);
    } catch (e) {
      window.location.href = "/login";
    }
  }, []);

  const handleLogout = () => {
    document.cookie = "sentinelx_auth_token=; path=/; expires=Thu, 01 Jan 1970 00:00:00 UTC;";
    localStorage.removeItem("sentinelx_user");
    window.location.href = "/login";
  };

  if (!ready) {
    return (
      <div className="flex min-h-screen w-full items-center justify-center bg-background text-foreground font-mono">
        <div className="text-center">
          <Shield className="h-10 w-10 text-neon-cyan animate-pulse mx-auto mb-4" />
          <p className="text-xs uppercase tracking-widest text-muted-foreground animate-pulse">AUTHENTICATING SECURE CONNECTION...</p>
        </div>
      </div>
    );
  }

  // Filter navigation group and items based on role (e.g. only superadmin has access to audits and settings, or let admin see but restrict actions)
  // Let's keep it visible but warn or hide node management inside the pages where appropriate, as requested.

  return (
    <div className="flex min-h-screen w-full text-foreground">
      {/* SIDEBAR */}
      <aside className="hidden lg:flex w-64 shrink-0 flex-col border-r border-sidebar-border bg-sidebar/80 backdrop-blur-xl">
        <div className="flex items-center gap-3 px-5 py-5 border-b border-sidebar-border">
          <div className="relative">
            <div className="h-9 w-9 rounded-md bg-gradient-to-br from-neon-cyan to-electric-purple grid place-items-center shadow-[var(--shadow-glow-cyan)]">
              <Shield className="h-5 w-5 text-background" />
            </div>
            <span className="absolute -inset-1 rounded-md ring-1 ring-neon-cyan/40 animate-pulse" />
          </div>
          <div className="leading-tight">
            <div className="font-display text-sm tracking-widest text-glow-cyan">SENTINEL<span className="text-electric-purple">X</span></div>
            <div className="text-[10px] uppercase tracking-[0.2em] text-muted-foreground">Federated AI Mesh</div>
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
          {nav.map(group => (
            <div key={group.group}>
              <div className="px-2 mb-2 text-[10px] font-mono tracking-[0.25em] text-muted-foreground/70">{group.group}</div>
              <ul className="space-y-0.5">
                {group.items.map(item => {
                  const active = pathname === item.to;
                  const Icon = item.icon;
                  return (
                    <li key={item.to}>
                      <Link
                        to={item.to}
                        className={cn(
                          "group relative flex items-center gap-3 rounded-md px-3 py-2 text-sm transition-all",
                          active
                            ? "bg-sidebar-accent text-neon-cyan text-glow-cyan"
                            : "text-sidebar-foreground/80 hover:bg-sidebar-accent/60 hover:text-neon-cyan"
                        )}
                      >
                        {active && <motion.span layoutId="nav-pill" className="absolute left-0 top-1 bottom-1 w-0.5 rounded-r bg-neon-cyan shadow-[0_0_8px_var(--neon-cyan)]" />}
                        <Icon className="h-4 w-4 shrink-0" />
                        <span className="truncate">{item.label}</span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>

        <div className="m-3 rounded-lg border border-sidebar-border bg-surface-elevated/60 p-3">
          <div className="flex items-center justify-between text-[10px] uppercase tracking-widest text-muted-foreground mb-2">
            <span>Mesh Health</span>
            <StatusDot tone="green" />
          </div>
          <div className="space-y-1 text-xs font-mono">
            <Row label="Nodes" value="248 / 250" />
            <Row label="Latency" value="11ms" />
            <Row label="Throughput" value="14.2 GB/s" />
          </div>
        </div>
      </aside>

      {/* MAIN */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* TOP BAR */}
        <header className="sticky top-0 z-30 border-b border-border/60 bg-background/70 backdrop-blur-xl">
          <div className="flex items-center gap-4 px-4 lg:px-8 h-14">
            <div className="flex items-center gap-2 font-mono text-[11px] text-muted-foreground">
              <span className="hidden md:inline text-neon-cyan text-glow-cyan">SOC // TIER-1</span>
              <span className="hidden md:inline opacity-40">/</span>
              <span className="hidden md:inline">{pathname}</span>
            </div>
            <div className="ml-auto flex items-center gap-3">
              <div className="hidden md:flex items-center gap-2 rounded-md border border-border bg-surface/50 px-3 py-1.5 w-80">
                <Search className="h-3.5 w-3.5 text-muted-foreground" />
                <input
                  placeholder="Hunt threats, IOCs, CVEs, endpoints…"
                  className="bg-transparent text-sm outline-none flex-1 placeholder:text-muted-foreground/60"
                />
                <kbd className="text-[10px] font-mono text-muted-foreground border border-border rounded px-1.5">⌘K</kbd>
              </div>
              <button className="relative grid place-items-center h-9 w-9 rounded-md border border-border bg-surface/50 hover:border-neon-cyan/60 transition">
                <Bell className="h-4 w-4" />
                <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-alert-red shadow-[0_0_8px_var(--alert-red)] animate-pulse" />
              </button>
              <SettingsModal />
              <div className="flex items-center gap-2 rounded-md border border-border bg-surface/50 pl-2 pr-3 h-9">
                <div className="h-6 w-6 rounded-full bg-gradient-to-br from-electric-purple to-neon-cyan grid place-items-center text-[10px] font-bold text-background uppercase">
                  {currentUser?.username?.substring(0, 2) || "OP"}
                </div>
                <div className="hidden md:block leading-tight">
                  <div className="text-xs">{currentUser?.username}</div>
                  <div className="text-[9px] text-neon-cyan font-mono uppercase">
                    {currentUser?.role === "superadmin" ? "Superadmin" : `Admin (${currentUser?.project_id})`}
                  </div>
                </div>
              </div>
              <button
                onClick={handleLogout}
                className="flex items-center gap-1.5 h-9 px-3 rounded-md border border-red-500/30 hover:border-red-500 bg-red-500/10 hover:bg-red-500/20 text-red-500 text-xs font-mono transition"
                title="Log Out"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span className="hidden md:inline">LOGOUT</span>
              </button>
            </div>
          </div>

          {/* Ticker */}
          <div className="flex items-center gap-6 px-4 lg:px-8 h-8 border-t border-border/40 text-[11px] font-mono overflow-hidden">
            <Tick tone="green" label="MESH" value="OPERATIONAL" />
            <Tick tone="red" label="ACTIVE INCIDENTS" value="07" />
            <Tick tone="orange" label="MED RISK" value="142" />
            <Tick tone="cyan" label="AI CONF" value="98.4%" />
            <Tick tone="purple" label="PHI ACCESS / 5m" value="2,113" />
            <Tick tone="green" label="ENDPOINTS" value="38,402 / 38,510" />
          </div>
        </header>

        <main className="flex-1 overflow-x-hidden">{children}</main>
      </div>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between">
      <span className="text-muted-foreground">{label}</span>
      <span className="text-foreground">{value}</span>
    </div>
  );
}

function Tick({ tone, label, value }: { tone: "green" | "red" | "orange" | "cyan" | "purple"; label: string; value: string }) {
  const map = { green: "text-ai-green", red: "text-alert-red", orange: "text-warning-orange", cyan: "text-neon-cyan", purple: "text-electric-purple" };
  return (
    <div className="flex items-center gap-2 shrink-0">
      <StatusDot tone={tone} />
      <span className="text-muted-foreground">{label}</span>
      <span className={cn("font-semibold", map[tone])}>{value}</span>
    </div>
  );
}
