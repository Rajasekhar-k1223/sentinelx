import { useState, useEffect } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { ModuleScaffold, HoloCard, StatusDot } from "@/components/soc/ModuleScaffold";
import { MeshGraph } from "@/components/soc/MeshGraph";
import { getProjectsFn } from "@/lib/api/monitorix.functions";
import { Activity, Network, RefreshCw } from "lucide-react";

export const Route = createFileRoute("/mesh")({
  head: () => ({ meta: [{ title: "Federated Mesh · SentinelX" }] }),
  component: MeshPage,
});

function MeshPage() {
  const [projects, setProjects] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [userRole, setUserRole] = useState("admin");
  const [currentUser, setCurrentUser] = useState<any>(null);

  const fetchNodes = async (isBackground = false) => {
    if (!isBackground && projects.length === 0) setLoading(true);
    const backendUrl = localStorage.getItem("sentinelx_backend_url") || "http://localhost:8000";
    const apiKey = localStorage.getItem("sentinelx_sdk_key") || "";
    const token = document.cookie
      .split("; ")
      .find((row) => row.startsWith("sentinelx_auth_token="))
      ?.split("=")[1];
    const decodedToken = token ? decodeURIComponent(token) : "";
    try {
      const list = await getProjectsFn({ data: { backendUrl, apiKey, authToken: decodedToken } });
      setProjects(list);
    } catch (err) {
      console.error("Failed to load mesh nodes:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchNodes(false);
    const interval = setInterval(() => fetchNodes(true), 5000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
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

  const getStatusDetails = (project: any) => {
    if (!project.is_active) {
      return { tone: "red" as const, label: "INACTIVE" };
    }
    if (project.last_heartbeat) {
      const diffMs = Date.now() - new Date(project.last_heartbeat).getTime();
      const diffMins = diffMs / 1000 / 60;
      if (diffMins < 5) {
        return { tone: "green" as const, label: "ACTIVE" };
      }
    }
    return { tone: "orange" as const, label: "STALE" };
  };

  const filteredProjects = projects;

  return (
    <ModuleScaffold
      eyebrow="FEDERATED SECURITY MESH"
      title="Inter-Module Intelligence Fabric"
      description="Realtime, zero-trust signal exchange across all SentinelX modules and edge agents."
      accent={
        <div className="flex items-center gap-3">
          <button 
            onClick={fetchNodes} 
            className="p-1.5 rounded border border-border bg-surface/50 hover:border-neon-cyan/60 text-muted-foreground hover:text-neon-cyan transition"
            title="Refresh Registry"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin text-neon-cyan" : ""}`} />
          </button>
          <StatusDot tone="green" label={`${filteredProjects.length} REGISTERED NODES`} />
        </div>
      }
    >
      <div className="grid lg:grid-cols-3 gap-6 items-stretch">
        {/* Topology Map */}
        <div className="lg:col-span-2">
          <HoloCard glow="cyan" title="Topology" subtitle={userRole === "superadmin" ? "ed25519 attested · mTLS" : `Tenant scope · ${currentUser?.project_id}`} className="h-full">
            <MeshGraph />
          </HoloCard>
        </div>

        {/* Live Node List */}
        <div>
          <HoloCard glow="purple" title="Live Node Registry" subtitle={userRole === "superadmin" ? "Active mesh nodes in database" : `Your Tenant Registry`} className="h-full">
            {loading ? (
              <div className="py-8 text-center text-xs font-mono text-muted-foreground animate-pulse">
                SYNCING REGISTRY...
              </div>
            ) : filteredProjects.length === 0 ? (
              <div className="py-8 text-center text-xs font-mono text-muted-foreground">
                NO ACTIVE NODES FOUND
              </div>
            ) : (
              <div className="space-y-3">
                {filteredProjects.map((proj) => {
                  const status = getStatusDetails(proj);
                  return (
                    <div key={proj.project_id} className="rounded-md border border-border bg-surface/40 px-3 py-2.5 hover:border-neon-cyan/40 transition duration-300">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Network className="h-3.5 w-3.5 text-muted-foreground" />
                          <span className="font-mono text-sm font-semibold text-foreground">{proj.project_id}</span>
                        </div>
                        <StatusDot tone={status.tone} label={status.label} />
                      </div>
                      <div className="mt-2 flex items-center justify-between text-[10px] font-mono text-muted-foreground">
                        <span>Check-in:</span>
                        <span>
                          {proj.last_heartbeat 
                             ? new Date(proj.last_heartbeat).toLocaleTimeString() 
                             : "NEVER"}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </HoloCard>
        </div>
      </div>
    </ModuleScaffold>
  );
}

