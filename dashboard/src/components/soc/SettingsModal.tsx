import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Settings, RefreshCw, Trash2, Plus, Eye, EyeOff, Copy, Check } from "lucide-react";
import { toast } from "sonner";
import {
  getProjectsFn,
  rotateProjectKeyFn,
  deleteProjectFn,
  addProjectFn,
  updateProjectSaasKeyFn
} from "@/lib/api/monitorix.functions";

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

export function SettingsModal() {
  const [open, setOpen] = useState(false);
  const [apiKey, setApiKey] = useState("");
  const [backendUrl, setBackendUrl] = useState("http://localhost:8000");
  const [activeTab, setActiveTab] = useState<"connection" | "nodes">("connection");
  const [userRole, setUserRole] = useState("admin");
  const [currentUser, setCurrentUser] = useState<any>(null);

  // Node Management States
  const [projects, setProjects] = useState<any[]>([]);
  const [newProjectId, setNewProjectId] = useState("");
  const [newSaasKey, setNewSaasKey] = useState("");
  const [loading, setLoading] = useState(false);
  const [visibleKeys, setVisibleKeys] = useState<Record<string, boolean>>({});
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  useEffect(() => {
    const savedKey = localStorage.getItem("sentinelx_sdk_key");
    const savedUrl = localStorage.getItem("sentinelx_backend_url");
    if (savedKey) setApiKey(savedKey);
    if (savedUrl) setBackendUrl(savedUrl);

    // Read user role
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
  }, [open]);


  const handleSave = () => {
    localStorage.setItem("sentinelx_sdk_key", apiKey);
    localStorage.setItem("sentinelx_backend_url", backendUrl);
    
    // Also set it in a cookie so server functions can read it
    document.cookie = `sentinelx_sdk_key=${encodeURIComponent(apiKey)}; path=/; max-age=31536000`;
    document.cookie = `sentinelx_backend_url=${encodeURIComponent(backendUrl)}; path=/; max-age=31536000`;
    
    toast.success("Settings saved successfully", {
      description: "Monitorix SDK connection updated.",
    });
    if (activeTab === "connection") {
      setOpen(false);
    }
  };

  const fetchProjects = async (isBackground = false) => {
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
      toast.error("Failed to load nodes/projects list");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (open && activeTab === "nodes" && backendUrl && apiKey) {
      fetchProjects(false);
      const interval = setInterval(() => fetchProjects(true), 5000);
      return () => clearInterval(interval);
    }
  }, [open, activeTab, backendUrl, apiKey]);

  const handleRotateKey = async (projId: string) => {
    if (!confirm(`Are you sure you want to rotate the API key for ${projId}? The node will automatically refresh its credentials on its next query.`)) {
      return;
    }
    try {
      const res = await rotateProjectKeyFn({ data: { backendUrl, apiKey, projectId: projId } });
      if (res && res.status === "ok") {
        toast.success(`Rotated key for ${projId}`, {
          description: `New key: ${res.api_key}`
        });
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

  const toggleKeyVisibility = (projId: string) => {
    setVisibleKeys(prev => ({ ...prev, [projId]: !prev[projId] }));
  };

  const handleCopyKey = (projId: string, keyVal: string) => {
    navigator.clipboard.writeText(keyVal);
    setCopiedKey(projId);
    toast.success("API key copied to clipboard");
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const getStatusIndicator = (project: any) => {
    if (!project.is_active) return <span className="h-2.5 w-2.5 rounded-full bg-red-500 shadow-glow-red animate-pulse" title="Inactive" />;
    
    // Heartbeat check: if within last 5 minutes
    if (project.last_heartbeat) {
      const diffMs = Date.now() - new Date(project.last_heartbeat).getTime();
      const diffMins = diffMs / 1000 / 60;
      if (diffMins < 5) {
        return <span className="h-2.5 w-2.5 rounded-full bg-emerald-500 shadow-glow-green" title="Active & Reporting" />;
      }
    }
    return <span className="h-2.5 w-2.5 rounded-full bg-amber-500 shadow-glow-yellow" title="Stale Heartbeat" />;
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <button className="flex items-center gap-2 rounded-md border border-border bg-surface/50 px-3 py-1.5 hover:border-neon-cyan/60 transition">
          <Settings className="h-4 w-4" />
          <span className="text-xs font-mono">SETTINGS</span>
        </button>
      </DialogTrigger>
      <DialogContent className="max-w-2xl bg-background border-border text-foreground overflow-hidden">
        <DialogHeader>
          <DialogTitle className="font-display tracking-widest text-glow-cyan text-neon-cyan">
            SYSTEM CONTROL CENTER
          </DialogTitle>
        </DialogHeader>

        {/* Tab Navigation */}
        <div className="flex border-b border-border mt-2 mb-4">
          <button
            onClick={() => setActiveTab("connection")}
            className={`px-4 py-2 border-b-2 text-xs font-mono uppercase transition-all duration-300 ${
              activeTab === "connection"
                ? "border-neon-cyan text-neon-cyan font-bold drop-shadow-[0_0_8px_rgba(6,182,212,0.5)]"
                : "border-transparent text-muted-foreground hover:text-foreground"
            }`}
          >
            Connection Settings
          </button>
          {(userRole === "superadmin" || userRole === "admin") && (
            <button
              onClick={() => setActiveTab("nodes")}
              className={`px-4 py-2 border-b-2 text-xs font-mono uppercase transition-all duration-300 ${
                activeTab === "nodes"
                  ? "border-neon-cyan text-neon-cyan font-bold drop-shadow-[0_0_8px_rgba(6,182,212,0.5)]"
                  : "border-transparent text-muted-foreground hover:text-foreground"
              }`}
            >
              Node Management
            </button>
          )}
        </div>

        {activeTab === "connection" ? (
          <>
            <div className="grid gap-4 py-4">
              <div className="grid gap-2">
                <label className="text-xs font-mono text-muted-foreground uppercase">Backend URL</label>
                <input
                  value={backendUrl}
                  onChange={(e) => setBackendUrl(e.target.value)}
                  className="bg-surface/50 border border-border rounded px-3 py-2 text-sm font-mono outline-none focus:border-neon-cyan"
                  placeholder="http://backend:8000"
                />
              </div>
              <div className="grid gap-2">
                <label className="text-xs font-mono text-muted-foreground uppercase">Monitorix Secret Key</label>
                <input
                  type="password"
                  value={apiKey}
                  onChange={(e) => setApiKey(e.target.value)}
                  className="bg-surface/50 border border-border rounded px-3 py-2 text-sm font-mono outline-none focus:border-neon-cyan"
                  placeholder="Enter SDK API Key"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 mt-4">
              <button
                onClick={() => setOpen(false)}
                className="px-4 py-2 rounded border border-border text-xs font-mono hover:bg-surface"
              >
                CANCEL
              </button>
              <button
                onClick={handleSave}
                className="px-4 py-2 rounded bg-neon-cyan/10 border border-neon-cyan text-neon-cyan text-xs font-mono hover:bg-neon-cyan/20 transition-colors"
              >
                SAVE CHANGES
              </button>
            </div>
          </>
        ) : (
          <div className="flex flex-col gap-6 max-h-[60vh] overflow-y-auto pr-1">
            {/* Registered Nodes Table */}
            <div className="rounded border border-border bg-surface/20">
              <div className="px-4 py-3 border-b border-border bg-surface/30 flex items-center justify-between">
                <h3 className="text-xs font-mono uppercase text-muted-foreground tracking-wider">Registered SentinelX Mesh Nodes</h3>
                <span className="text-[10px] font-mono text-neon-cyan uppercase tracking-wider">
                  {userRole === "superadmin" ? "Scope: All Tenants" : `Scope: ${currentUser?.project_id || "Unassigned"}`}
                </span>
              </div>
              {userRole !== "superadmin" && !currentUser?.project_id && (
                <div className="p-3 m-3 rounded border border-yellow-500/30 bg-yellow-500/10 text-yellow-500 text-xs font-mono">
                  WARNING: No Tenant ID scope assigned to your profile.
                </div>
              )}
              {loading ? (
                <div className="p-8 text-center text-xs font-mono text-muted-foreground">
                  <RefreshCw className="h-5 w-5 animate-spin mx-auto mb-2 text-neon-cyan" />
                  LOADING NODES...
                </div>
              ) : projects.length === 0 ? (
                <div className="p-8 text-center text-xs font-mono text-muted-foreground">
                  NO ACTIVE NODES FOUND
                </div>
              ) : (
                <table className="w-full text-left text-xs font-mono border-collapse">
                  <thead>
                    <tr className="border-b border-border bg-surface/10 text-muted-foreground">
                      <th className="px-4 py-2 font-normal uppercase">Status</th>
                      <th className="px-4 py-2 font-normal uppercase">Node/Project ID</th>
                      <th className="px-4 py-2 font-normal uppercase">SDK API Key</th>
                      <th className="px-4 py-2 font-normal uppercase">SaaS API Key</th>
                      <th className="px-4 py-2 font-normal uppercase text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {projects
                      .map((proj) => {
                        const isOwnerOrSuper = true;
                        return (
                          <tr key={proj.project_id} className="border-b border-border/50 hover:bg-surface/10 transition-colors">
                            <td className="px-4 py-3">
                              <div className="flex items-center justify-center w-5">
                                {getStatusIndicator(proj)}
                              </div>
                            </td>
                            <td className="px-4 py-3 text-foreground text-sm">
                              <div className="font-semibold text-foreground/90">{getTenantName(proj.project_id)}</div>
                              <div className="text-[10px] text-muted-foreground font-mono">ID: {proj.project_id}</div>
                              <div className="text-[10px] text-neon-cyan/80 font-mono">Owner: {proj.tenant_user}</div>
                              {proj.saas_api_key && (
                                <span className="mt-1 inline-block px-1.5 py-0.5 rounded bg-neon-cyan/10 border border-neon-cyan/20 text-[9px] text-neon-cyan tracking-wider">
                                  SaaS Key Active
                                </span>
                              )}
                            </td>
                            <td className="px-4 py-3">
                              <div className="flex items-center gap-1.5">
                                <span className="font-mono text-muted-foreground">
                                  {visibleKeys[proj.project_id] && isOwnerOrSuper ? proj.api_key_hash : "••••••••••••••••"}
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
                                      title="Copy API key"
                                    >
                                      {copiedKey === proj.project_id ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
                                    </button>
                                  </>
                                )}
                              </div>
                            </td>
                            <td className="px-4 py-3">
                              <div className="flex items-center gap-1.5">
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
                                  className={`bg-surface/30 border border-border/40 rounded px-2 py-1 text-xs font-mono outline-none focus:border-neon-cyan text-foreground w-40 ${!isOwnerOrSuper ? "opacity-60 cursor-not-allowed" : ""}`}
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
                            <td className="px-4 py-3 text-right">
                              <div className="flex justify-end gap-1">
                                {isOwnerOrSuper && (
                                  <button
                                    onClick={() => handleRotateKey(proj.project_id)}
                                    className="p-1.5 rounded hover:bg-neon-cyan/10 border border-transparent hover:border-neon-cyan/30 text-neon-cyan transition-all"
                                    title="Rotate Key"
                                  >
                                    <RefreshCw className="h-3.5 w-3.5" />
                                  </button>
                                )}
                                {isOwnerOrSuper && proj.project_id !== "dashboard_node" && (
                                  <button
                                    onClick={() => handleDeleteProject(proj.project_id)}
                                    className="p-1.5 rounded hover:bg-red-500/10 border border-transparent hover:border-red-500/30 text-red-500 transition-all"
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
              )}
            </div>


          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

