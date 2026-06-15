import { createFileRoute } from "@tanstack/react-router";
import { ModuleScaffold, HoloCard, StatusDot } from "@/components/soc/ModuleScaffold";
import { useState, useEffect } from "react";
import { toast } from "sonner";
import {
  getProjectsFn,
  rotateProjectKeyFn,
  deleteProjectFn,
  addProjectFn,
  updateProjectSaasKeyFn
} from "@/lib/api/monitorix.functions";
import { RefreshCw, Trash2, Eye, EyeOff, Copy, Check, Shield, Plus } from "lucide-react";

export const Route = createFileRoute("/settings")({
  head: () => ({ meta: [{ title: "Settings · RBAC" }] }),
  component: SettingsPage,
});

const getTenantName = (projectId: string) => {
  const map: Record<string, string> = {
    monitorix_node: "Monitorix Endpoint EDR",
    redrainbow_node: "RedRainbow SecOps Scanner",
    dashboard_node: "SentinelX Command Center",
    mi_ai_node: "MI-AI Behavior Analyzer",
    unicloudops_node: "UniCloudOps Platform"
  };
  return map[projectId] || "External Security Module";
};

function SettingsPage() {
  const [apiKey, setApiKey] = useState("");
  const [backendUrl, setBackendUrl] = useState("");
  const [userRole, setUserRole] = useState("admin");
  const [currentUser, setCurrentUser] = useState<any>(null);

  // Registry states
  const [projects, setProjects] = useState<any[]>([]);
  const [newProjectId, setNewProjectId] = useState("");
  const [newSaasKey, setNewSaasKey] = useState("");
  const [loading, setLoading] = useState(false);
  const [visibleKeys, setVisibleKeys] = useState<Record<string, boolean>>({});
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  useEffect(() => {
    setApiKey(localStorage.getItem("sentinelx_sdk_key") || "");
    setBackendUrl(localStorage.getItem("sentinelx_backend_url") || "http://localhost:8000");

    const userStr = localStorage.getItem("sentinelx_user");
    if (userStr) {
      try {
        const u = JSON.parse(userStr);
        setCurrentUser(u);
        if (u.role) {
          setUserRole(u.role);
        }
      } catch (e) {}
    }
  }, []);

  const fetchProjects = async (isBackground = false) => {
    if (!backendUrl) return;
    if (!isBackground && projects.length === 0) setLoading(true);
    try {
      const token = document.cookie
        .split("; ")
        .find((row) => row.startsWith("sentinelx_auth_token="))
        ?.split("=")[1];
      const decodedToken = token ? decodeURIComponent(token) : "";
      const list = await getProjectsFn({ data: { backendUrl, apiKey, authToken: decodedToken } });
      setProjects(list);
    } catch (err) {
      console.error("Failed to load projects:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (backendUrl) {
      fetchProjects(false);
      const interval = setInterval(() => fetchProjects(true), 5000);
      return () => clearInterval(interval);
    }
  }, [backendUrl, apiKey]);

  const handleRotateKey = async (projId: string) => {
    if (!confirm(`Are you sure you want to rotate the API key for ${projId}?`)) {
      return;
    }
    try {
      const res = await rotateProjectKeyFn({ data: { backendUrl, apiKey, projectId: projId } });
      if (res && res.status === "ok") {
        toast.success(`Rotated key for ${projId}`, { description: `New key: ${res.api_key}` });
        fetchProjects(true);
      } else {
        toast.error("Failed to rotate key", { description: res?.message });
      }
    } catch (err) {
      toast.error("Error rotating key");
    }
  };

  const handleDeleteProject = async (projId: string) => {
    if (!confirm(`Are you sure you want to delete ${projId}?`)) {
      return;
    }
    try {
      const res = await deleteProjectFn({ data: { backendUrl, apiKey, projectId: projId } });
      if (res && res.status === "ok") {
        toast.success(`Deleted node ${projId}`);
        fetchProjects(true);
      } else {
        toast.error("Failed to delete node", { description: res?.message });
      }
    } catch (err) {
      toast.error("Error deleting node");
    }
  };

  const handleAddProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProjectId.trim()) {
      toast.error("Node ID is required");
      return;
    }
    try {
      const token = document.cookie
        .split("; ")
        .find((row) => row.startsWith("sentinelx_auth_token="))
        ?.split("=")[1];
      const decodedToken = token ? decodeURIComponent(token) : "";
      
      const res = await addProjectFn({
        data: {
          backendUrl,
          apiKey,
          projectId: newProjectId.trim(),
          saasApiKey: newSaasKey.trim() || undefined,
          authToken: decodedToken
        }
      });
      if (res && res.status === "ok") {
        toast.success(`Successfully added node ${newProjectId}`);
        setNewProjectId("");
        setNewSaasKey("");
        fetchProjects(true);
      } else {
        toast.error("Failed to add node", { description: res?.message });
      }
    } catch (err) {
      toast.error("Error adding node");
    }
  };

  const getStatusIndicator = (project: any) => {
    if (!project.is_active) return <StatusDot tone="red" label="OFFLINE" />;
    if (project.last_heartbeat) {
      const diffMs = Date.now() - new Date(project.last_heartbeat).getTime();
      const diffMins = diffMs / 1000 / 60;
      if (diffMins < 5) {
        return <StatusDot tone="green" label="ACTIVE" />;
      }
    }
    return <StatusDot tone="orange" label="STALE" />;
  };

  const toggleKeyVisibility = (projId: string) => {
    setVisibleKeys(prev => ({ ...prev, [projId]: !prev[projId] }));
  };

  const handleCopyKey = (projId: string, keyVal: string) => {
    navigator.clipboard.writeText(keyVal);
    setCopiedKey(projId);
    toast.success("API key copied to clipboard");
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const filteredProjects = projects;

  return (
    <ModuleScaffold
      eyebrow="SETTINGS · RBAC"
      title="Identity, Roles & Policy"
      description="Manage operators, clearance levels, and zero-trust policy bindings."
      accent={<StatusDot tone="cyan" label="ZERO-TRUST"/>}
    >
      <div className="space-y-6">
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

        {/* Tenant Nodes & Keys Management Table */}
        <HoloCard 
          title="Tenant Node Configurations" 
          subtitle={userRole === "superadmin" ? "Superadmin View · All registered mesh nodes" : `Tenant Scope · ${currentUser?.project_id || "Unassigned"}`} 
          glow="cyan"
        >
          {userRole !== "superadmin" && !currentUser?.project_id && (
            <div className="mb-4 p-3 rounded border border-yellow-500/30 bg-yellow-500/10 text-yellow-500 text-xs font-mono">
              WARNING: Your operator account has no assigned Tenant ID scope. Contact a superadmin to bind your profile to a node registry.
            </div>
          )}
          {loading ? (
            <div className="py-12 text-center text-xs font-mono text-muted-foreground animate-pulse">
              SYNCING TENANT REGISTRY...
            </div>
          ) : filteredProjects.length === 0 ? (
            <div className="py-12 text-center text-xs font-mono text-muted-foreground">
              NO ACTIVE TENANT NODES FOUND
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs font-mono border-collapse">
                <thead>
                  <tr className="border-b border-border text-muted-foreground text-left">
                    <th className="py-3 px-4 font-normal uppercase">Status</th>
                    <th className="py-3 px-4 font-normal uppercase">Tenant / Project ID</th>
                    <th className="py-3 px-4 font-normal uppercase">SDK API Key (C2)</th>
                    <th className="py-3 px-4 font-normal uppercase">SaaS API Key (External)</th>
                    <th className="py-3 px-4 font-normal uppercase text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredProjects.map((proj) => {
                    const isOwnerOrSuper = true;
                    return (
                      <tr key={proj.project_id} className="border-b border-border/40 hover:bg-surface/30 transition-colors">
                        <td className="py-3.5 px-4">
                          {getStatusIndicator(proj)}
                        </td>
                        <td className="py-3.5 px-4 text-foreground text-sm">
                          <div className="font-semibold text-foreground/90">{getTenantName(proj.project_id)}</div>
                          <div className="text-[10px] text-muted-foreground font-mono">ID: {proj.project_id}</div>
                          <div className="text-[10px] text-neon-cyan/80 font-mono">Owner: {proj.tenant_user}</div>
                          {proj.saas_api_key && (
                            <span className="mt-1 inline-block px-1.5 py-0.5 rounded bg-neon-cyan/10 border border-neon-cyan/20 text-[9px] text-neon-cyan tracking-wider">
                              SaaS Key Active
                            </span>
                          )}
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-2">
                            <span className="text-muted-foreground">
                              {visibleKeys[proj.project_id] && isOwnerOrSuper ? proj.api_key_hash : "••••••••••••••••••••••••"}
                            </span>
                            {isOwnerOrSuper && (
                              <>
                                <button
                                  onClick={() => toggleKeyVisibility(proj.project_id)}
                                  className="text-muted-foreground hover:text-foreground transition-colors p-1"
                                  title="Toggle visibility"
                                >
                                  {visibleKeys[proj.project_id] ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                                </button>
                                <button
                                  onClick={() => handleCopyKey(proj.project_id, proj.api_key_hash)}
                                  className="text-muted-foreground hover:text-foreground transition-colors p-1"
                                  title="Copy SDK key"
                                >
                                  {copiedKey === proj.project_id ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
                                </button>
                              </>
                            )}
                          </div>
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-2">
                            <input
                              type={visibleKeys[`saas_${proj.project_id}`] && isOwnerOrSuper ? "text" : "password"}
                              defaultValue={proj.saas_api_key || ""}
                              placeholder="Not Configured"
                              disabled={!isOwnerOrSuper}
                              onBlur={async (event) => {
                                if (!isOwnerOrSuper) return;
                                const newVal = event.target.value.trim();
                                if (newVal === (proj.saas_api_key || "")) return;
                                try {
                                  const token = document.cookie
                                    .split("; ")
                                    .find((row) => row.startsWith("sentinelx_auth_token="))
                                    ?.split("=")[1];
                                  const decodedToken = token ? decodeURIComponent(token) : "";
                                  const res = await updateProjectSaasKeyFn({
                                    data: {
                                      backendUrl,
                                      apiKey,
                                      projectId: proj.project_id,
                                      saasApiKey: newVal,
                                      authToken: decodedToken
                                    }
                                  });
                                  if (res && res.status === "ok") {
                                    toast.success(`Updated SaaS key for ${proj.project_id}`);
                                    fetchProjects();
                                  } else {
                                    toast.error("Failed to update SaaS key");
                                  }
                                } catch (err) {
                                  toast.error("Error updating SaaS key");
                                }
                              }}
                              className={`bg-surface/30 border border-border/50 rounded px-2.5 py-1.5 text-xs font-mono outline-none focus:border-neon-cyan text-foreground w-64 ${!isOwnerOrSuper ? "opacity-60 cursor-not-allowed" : ""}`}
                            />
                            {isOwnerOrSuper && (
                              <button
                                type="button"
                                onClick={() => toggleKeyVisibility(`saas_${proj.project_id}`)}
                                className="text-muted-foreground hover:text-foreground transition-colors p-1"
                                title="Toggle visibility"
                              >
                                {visibleKeys[`saas_${proj.project_id}`] ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                              </button>
                            )}
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          <div className="flex justify-end gap-1.5">
                            {isOwnerOrSuper && (
                              <button
                                onClick={() => handleRotateKey(proj.project_id)}
                                className="p-1.5 rounded hover:bg-neon-cyan/10 border border-transparent hover:border-neon-cyan/20 text-neon-cyan transition-all"
                                title="Rotate Key"
                              >
                                <RefreshCw className="h-3.5 w-3.5" />
                              </button>
                            )}
                            {isOwnerOrSuper && proj.project_id !== "dashboard_node" && (
                              <button
                                onClick={() => handleDeleteProject(proj.project_id)}
                                className="p-1.5 rounded hover:bg-red-500/10 border border-transparent hover:border-red-500/20 text-red-500 transition-all"
                                title="Delete Node"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </HoloCard>


      </div>
    </ModuleScaffold>
  );
}

