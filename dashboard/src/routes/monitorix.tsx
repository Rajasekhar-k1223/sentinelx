import { createFileRoute } from "@tanstack/react-router";
import { ModuleScaffold, HoloCard, StatusDot } from "@/components/soc/ModuleScaffold";
import { Sparkline } from "@/components/soc/Sparkline";
import { Cpu, ShieldCheck, Lock, Terminal, Loader2 } from "lucide-react";

export const Route = createFileRoute("/monitorix")({
  head: () => ({ meta: [{ title: "Monitorix · Endpoints" }] }),
  component: MonitorixPage,
});

import { getSecurityEventsFn, isolateEndpointFn, executeCommandFn } from "@/lib/api/monitorix.functions";
import { useQuery, useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import { useState, useEffect, Fragment } from "react";

function MonitorixPage() {
  const [apiKey, setApiKey] = useState("");
  const [backendUrl, setBackendUrl] = useState("");

  const [expandedTerminal, setExpandedTerminal] = useState<string | null>(null);
  const [terminalLogs, setTerminalLogs] = useState<Record<string, string[]>>({});
  const [cmdInputs, setCmdInputs] = useState<Record<string, string>>({});
  const [executingMap, setExecutingMap] = useState<Record<string, boolean>>({});

  const [userOrg, setUserOrg] = useState("monitorix");

  useEffect(() => {
    setApiKey(localStorage.getItem("sentinelx_sdk_key") || "");
    setBackendUrl(localStorage.getItem("sentinelx_backend_url") || "");
    const userStr = localStorage.getItem("sentinelx_user");
    if (userStr) {
      try {
        const u = JSON.parse(userStr);
        if (u.project_id) {
          setUserOrg(u.project_id.split("_")[0]);
        }
      } catch (e) {}
    }
  }, []);

  const [liveEvents, setLiveEvents] = useState<any[]>([]);

  const getAuthToken = () => {
    if (typeof document === "undefined") return "";
    const token = document.cookie
      .split("; ")
      .find((row) => row.startsWith("sentinelx_auth_token="))
      ?.split("=")[1];
    return token ? decodeURIComponent(token) : "";
  };
  const tokenVal = getAuthToken();

  const { data: events, isLoading, refetch } = useQuery({
    queryKey: ["security_events", backendUrl, apiKey, tokenVal],
    queryFn: () => {
      return getSecurityEventsFn({ data: { backendUrl, apiKey, limit: 50, authToken: tokenVal } });
    },
    enabled: !!backendUrl && (!!apiKey || !!tokenVal),
    refetchInterval: 5000,
  });

  useEffect(() => {
    if (events) {
      setLiveEvents(events);
    }
  }, [events]);

  useEffect(() => {
    if (!backendUrl) return;
    const wsUrl = backendUrl.replace("http://", "ws://").replace("https://", "wss://") + "/ws/events";
    const ws = new WebSocket(wsUrl);

    ws.onmessage = (event) => {
      try {
        const rawData = JSON.parse(event.data);
        if (rawData.type === "security_event") {
          setLiveEvents((prev) => {
            if (prev.some((e) => e.event_id === rawData.event_id)) {
              return prev;
            }
            return [rawData, ...prev].slice(0, 100);
          });
        }
      } catch (err) {
        console.error("Error parsing WS event:", err);
      }
    };

    return () => {
      ws.close();
    };
  }, [backendUrl]);

  const isolateMutation = useMutation({
    mutationFn: (endpointId: string) => isolateEndpointFn({ data: { backendUrl, apiKey, endpointId } }),
    onSuccess: (success) => {
      if (success) toast.success("Endpoint Isolated", { description: "Isolation command dispatched to the mesh." });
      else toast.error("Isolation Failed", { description: "Backend rejected the request." });
    }
  });

  const monitorixEvents = liveEvents.filter((e: any) => e.project_id && (e.project_id === "monitorix_node" || e.project_id.endsWith("_monitorix_node")));

  // Map real events to unique endpoints showing their latest status
  const liveEndpoints: any[] = [];
  const seenEndpoints = new Set<string>();
  for (const e of monitorixEvents) {
    const endpointId = e.details?.endpoint || `agent-${e.event_id.substring(0,6)}`;
    if (!seenEndpoints.has(endpointId)) {
      seenEndpoints.add(endpointId);
      liveEndpoints.push({
        id: endpointId,
        agentId: e.details?.agent_id || "unknown",
        os: e.details?.os || "linux",
        user: e.details?.user || "system",
        status: e.details?.status || "Online",
        risk: e.severity === "CRITICAL" ? 95 : e.severity === "HIGH" ? 75 : e.severity === "MEDIUM" ? 45 : 15,
        last: e.timestamp ? new Date(e.timestamp).toLocaleTimeString() : "now",
        projectId: e.project_id || "monitorix_node"
      });
    }
  }

  const suspiciousProcs = monitorixEvents.filter(e => e.severity === "CRITICAL" || e.severity === "HIGH").map(e => ({
    p: e.details?.process || e.event_type,
    h: e.details?.endpoint || `agent-${e.event_id.substring(0,6)}`,
    s: e.severity === "CRITICAL" ? "red" : "orange"
  }));

  const toggleTerminal = (endpointId: string) => {
    if (expandedTerminal === endpointId) {
      setExpandedTerminal(null);
    } else {
      setExpandedTerminal(endpointId);
      if (!terminalLogs[endpointId]) {
        setTerminalLogs(prev => ({
          ...prev,
          [endpointId]: [
            `SentinelX Dynamic Command Dispatcher v1.0.0`,
            `Connection established to remote node [${endpointId}]`,
            `Type shell commands to execute via C2 secure dispatcher channel...`,
            ``
          ]
        }));
      }
    }
  };

  const handleCommandSubmit = async (endpointId: string, projectId: string, ev: React.FormEvent) => {
    ev.preventDefault();
    const cmd = cmdInputs[endpointId]?.trim();
    if (!cmd) return;

    setCmdInputs(prev => ({ ...prev, [endpointId]: "" }));
    setTerminalLogs(prev => ({
      ...prev,
      [endpointId]: [...(prev[endpointId] || []), `${projectId}@shell:~$ ${cmd}`]
    }));
    setExecutingMap(prev => ({ ...prev, [endpointId]: true }));

    try {
      const res = await executeCommandFn({ data: { backendUrl, projectId, command: cmd } });
      let outputStr = "";
      if (res && res.status === "ok") {
        outputStr = res.output;
      } else if (res && res.message) {
        outputStr = `Error: ${res.message}`;
      } else {
        outputStr = `Error: Failed to execute command.`;
      }

      setTerminalLogs(prev => ({
        ...prev,
        [endpointId]: [...(prev[endpointId] || []), ...outputStr.split("\n")]
      }));
    } catch (err: any) {
      setTerminalLogs(prev => ({
        ...prev,
        [endpointId]: [...(prev[endpointId] || []), `Error: ${err?.message || err}`]
      }));
    } finally {
      setExecutingMap(prev => ({ ...prev, [endpointId]: false }));
    }
  };

  const onlineCount = liveEndpoints.filter(e => e.status.toLowerCase() === "online" || e.status.toLowerCase() === "active").length;

  return (
    <ModuleScaffold
      eyebrow="MONITORIX · ENDPOINT SECURITY"
      title="Agent Mesh"
      description={`${onlineCount} active endpoint agent(s) reporting. Live process, behavior, and integrity telemetry.`}
      accent={<><StatusDot tone="green" label={`${onlineCount} ONLINE`}/><StatusDot tone="gray" label={`${liveEndpoints.length - onlineCount} OFFLINE`}/><StatusDot tone="red" label={`${suspiciousProcs.length} SUSPICIOUS`}/></>}
    >
      <div className="grid grid-cols-12 gap-4">
        {[
          { l:"CPU avg", v: liveEndpoints.length > 0 ? "14%" : "0%", c:"var(--neon-cyan)" },
          { l:"Memory avg", v: liveEndpoints.length > 0 ? "38%" : "0%", c:"var(--electric-purple)" },
          { l:"EDR events count", v: monitorixEvents.length.toString(), c:"var(--ai-green)" },
          { l:"Suspicious procs", v: suspiciousProcs.length.toString(), c:"var(--alert-red)" },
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
                {liveEndpoints.length > 0 ? liveEndpoints.map((e: any)=>(
                  <Fragment key={e.id}>
                    <tr className="border-b border-border/40 hover:bg-surface/40">
                      <td className="py-2.5 font-mono text-xs">
                        <div className="flex items-center gap-2">
                          <span className={`inline-block w-2 h-2 rounded-full ${e.status.toLowerCase() === "online" || e.status.toLowerCase() === "active" ? "bg-emerald-500 shadow-[0_0_8px_var(--ai-green)]" : "bg-neutral-500"}`} />
                          <div className="font-semibold text-foreground">{e.id}</div>
                        </div>
                        <div className="text-[10px] text-muted-foreground/80">{e.agentId}</div>
                      </td>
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
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => toggleTerminal(e.id)}
                            className={`text-[10px] font-mono uppercase tracking-widest border rounded px-2 py-1 inline-flex items-center gap-1 transition-colors ${
                              expandedTerminal === e.id
                                ? "text-neon-cyan border-neon-cyan/80 bg-neon-cyan/10"
                                : "text-muted-foreground border-border hover:border-neon-cyan/40 hover:text-neon-cyan hover:bg-neon-cyan/5"
                            }`}
                          >
                            <Terminal className="h-3 w-3" /> shell
                          </button>
                          <button 
                            onClick={() => isolateMutation.mutate(e.id)}
                            disabled={isolateMutation.isPending}
                            className="text-[10px] font-mono uppercase tracking-widest text-alert-red border border-alert-red/40 rounded px-2 py-1 inline-flex items-center gap-1 hover:bg-alert-red/10 transition-colors disabled:opacity-50">
                            <Lock className="h-3 w-3"/> isolate
                          </button>
                        </div>
                      </td>
                    </tr>
                    {expandedTerminal === e.id && (
                      <tr className="border-b border-border/40 bg-black/40">
                        <td colSpan={6} className="p-3">
                          <div className="border border-neon-cyan/30 rounded overflow-hidden shadow-[0_0_15px_rgba(0,255,204,0.05)]">
                            <div className="bg-surface/80 px-3 py-1.5 border-b border-neon-cyan/30 flex items-center justify-between">
                              <span className="text-[10px] font-mono uppercase tracking-wider text-neon-cyan flex items-center gap-2">
                                <span className="inline-block w-2 h-2 rounded-full bg-neon-cyan animate-pulse" />
                                Interactive Console Session &mdash; {e.id}
                              </span>
                              <span className="text-[9px] font-mono text-muted-foreground">C2 Websocket Connected</span>
                            </div>
                            <div className="p-3 bg-black/90 max-h-60 overflow-y-auto font-mono text-xs text-ai-green space-y-1">
                              {(terminalLogs[e.id] || []).map((line, idx) => (
                                <div key={idx} className="whitespace-pre-wrap leading-relaxed">
                                  {line}
                                </div>
                              ))}
                              {executingMap[e.id] && (
                                <div className="flex items-center gap-2 text-neon-cyan mt-1">
                                  <Loader2 className="h-3 w-3 animate-spin" />
                                  <span>Executing remote dispatcher command...</span>
                                </div>
                              )}
                            </div>
                            <form onSubmit={(ev) => handleCommandSubmit(e.id, e.projectId, ev)} className="flex border-t border-neon-cyan/30 bg-surface/50">
                              <span className="bg-black/40 px-3 py-2 text-xs font-mono text-neon-cyan border-r border-neon-cyan/20 flex items-center">
                                {e.projectId}@shell:~$
                              </span>
                              <input
                                type="text"
                                value={cmdInputs[e.id] || ""}
                                onChange={(ev) => setCmdInputs(prev => ({ ...prev, [e.id]: ev.target.value }))}
                                disabled={executingMap[e.id]}
                                placeholder="whoami, ps, ls, cat /etc/hosts..."
                                className="flex-1 bg-transparent border-0 outline-none px-3 py-2 text-xs font-mono text-foreground placeholder:text-muted-foreground/40 focus:ring-0"
                              />
                              <button
                                type="submit"
                                disabled={executingMap[e.id]}
                                className="px-4 bg-neon-cyan/10 border-l border-neon-cyan/20 text-neon-cyan text-xs font-mono uppercase tracking-widest hover:bg-neon-cyan/20 transition-colors disabled:opacity-50"
                              >
                                Dispatch
                              </button>
                            </form>
                          </div>
                        </td>
                      </tr>
                    )}
                  </Fragment>
                )) : (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-muted-foreground font-mono text-xs">
                      {(!apiKey && !tokenVal) ? "Configure SDK Key in Settings to view endpoints." : isLoading ? "Loading endpoints..." : "No active endpoints found."}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </HoloCard>
        </div>

        <div className="col-span-12 xl:col-span-4 space-y-4">
          <HoloCard title="Suspicious Processes" glow="red">
            <ul className="text-xs font-mono space-y-2">
              {suspiciousProcs.length > 0 ? suspiciousProcs.map((x,i)=>(
                <li key={i} className="flex items-start gap-2">
                  <StatusDot tone={x.s as any}/>
                  <div className="flex-1">
                    <div className="text-foreground truncate">{x.p}</div>
                    <div className="text-muted-foreground">{x.h}</div>
                  </div>
                </li>
              )) : (
                <div className="text-muted-foreground text-center py-4 opacity-60">No suspicious processes detected.</div>
              )}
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
