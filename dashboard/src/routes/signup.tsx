import { useState, useEffect } from "react";
import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { Shield, Eye, EyeOff, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { signupFn, getProjectsFn } from "@/lib/api/monitorix.functions";

export const Route = createFileRoute("/signup")({
  head: () => ({ meta: [{ title: "Signup · SentinelX" }] }),
  component: SignupPage,
});

function SignupPage() {
  const navigate = useNavigate();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("admin");
  const [projectId, setProjectId] = useState("");
  const [projects, setProjects] = useState<any[]>([]);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const fetchProjectsList = async () => {
      const backendUrl = localStorage.getItem("sentinelx_backend_url") || "http://localhost:8000";
      const apiKey = localStorage.getItem("sentinelx_sdk_key") || "";
      try {
        const list = await getProjectsFn({ data: { backendUrl, apiKey } });
        setProjects(list);
        if (list.length > 0) {
          setProjectId(list[0].project_id);
        }
      } catch (err) {
        console.error("Failed to load projects list for signup.");
      }
    };
    fetchProjectsList();
  }, []);

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim() || !password.trim()) {
      toast.error("Please fill in all fields.");
      return;
    }
    if (role === "admin" && !projectId) {
      toast.error("Please select a tenant ID.");
      return;
    }
    setLoading(true);
    const backendUrl = localStorage.getItem("sentinelx_backend_url") || "http://localhost:8000";
    try {
      const res = await signupFn({
        data: {
          backendUrl,
          username: username.trim(),
          password: password.trim(),
          role,
          projectId: role === "superadmin" ? undefined : projectId
        }
      });
      if (res && res.status === "ok") {
        toast.success("Registration Successful", {
          description: `User ${username} registered successfully as ${res.role}. Redirecting to login...`
        });
        setTimeout(() => navigate({ to: "/login" }), 1500);
      } else {
        toast.error("Registration Failed", {
          description: res?.message || "Check fields and try again."
        });
      }
    } catch (err) {
      toast.error("Registration Error", {
        description: "An unexpected error occurred. Please try again."
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4 relative overflow-hidden font-mono">
      {/* Background elements */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(6,182,212,0.07),transparent_50%)] pointer-events-none" />
      <div className="absolute -top-[40%] -left-[40%] w-[80%] h-[80%] rounded-full bg-neon-cyan/5 blur-[120px] pointer-events-none" />
      <div className="absolute -bottom-[40%] -right-[40%] w-[80%] h-[80%] rounded-full bg-electric-purple/5 blur-[120px] pointer-events-none" />

      {/* Signup Card */}
      <div className="w-full max-w-md rounded-xl border border-border/80 bg-surface/30 backdrop-blur-xl p-8 relative shadow-[0_0_50px_rgba(6,182,212,0.05)]">
        {/* Glow corner accents */}
        <div className="absolute -top-px -left-px w-8 h-8 border-t border-l border-neon-cyan/50 rounded-tl-xl pointer-events-none" />
        <div className="absolute -bottom-px -right-px w-8 h-8 border-b border-r border-electric-purple/50 rounded-br-xl pointer-events-none" />

        <div className="flex flex-col items-center mb-8">
          <div className="relative mb-4">
            <div className="h-12 w-12 rounded-lg bg-gradient-to-br from-neon-cyan to-electric-purple grid place-items-center shadow-[var(--shadow-glow-cyan)]">
              <Shield className="h-6 w-6 text-background" />
            </div>
            <span className="absolute -inset-1.5 rounded-lg ring-2 ring-neon-cyan/30 animate-ping opacity-70" />
          </div>
          <h1 className="text-xl font-display tracking-widest text-glow-cyan text-neon-cyan">
            REGISTER OPERATOR
          </h1>
          <p className="text-[10px] uppercase text-muted-foreground tracking-[0.25em] mt-1">
            SentinelX Cybersecurity Mesh
          </p>
        </div>

        <form onSubmit={handleSignup} className="space-y-5">
          <div className="flex flex-col gap-1.5">
            <label className="text-[10px] uppercase text-muted-foreground tracking-wider">
              Operator Username
            </label>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="bg-surface/50 border border-border rounded-lg px-4 py-2.5 text-sm outline-none focus:border-neon-cyan text-foreground transition-all duration-300 font-mono"
              placeholder="e.g. jdoe"
              required
            />
          </div>

          <div className="flex flex-col gap-1.5 relative">
            <label className="text-[10px] uppercase text-muted-foreground tracking-wider">
              Access Password
            </label>
            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-surface/50 border border-border rounded-lg pl-4 pr-10 py-2.5 text-sm outline-none focus:border-neon-cyan text-foreground transition-all duration-300 font-mono"
                placeholder="••••••••••••"
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors p-1"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-[10px] uppercase text-muted-foreground tracking-wider">
              Assigned Security Role
            </label>
            <select
              value={role}
              onChange={(e) => setRole(e.target.value)}
              className="bg-surface/50 border border-border rounded-lg px-3 py-2.5 text-sm outline-none focus:border-neon-cyan text-foreground transition-all duration-300 font-mono"
            >
              <option value="admin">Admin (Tenant Level)</option>
              <option value="superadmin">Superadmin (Global Level)</option>
            </select>
          </div>

          {role === "admin" && (
            <div className="flex flex-col gap-1.5">
              <label className="text-[10px] uppercase text-muted-foreground tracking-wider">
                Assign Node / Tenant ID
              </label>
              {projects.length === 0 ? (
                <div className="text-xs text-amber-500 font-mono italic">
                  No active projects found. You must register projects/tenants first.
                </div>
              ) : (
                <select
                  value={projectId}
                  onChange={(e) => setProjectId(e.target.value)}
                  className="bg-surface/50 border border-border rounded-lg px-3 py-2.5 text-sm outline-none focus:border-neon-cyan text-foreground transition-all duration-300 font-mono"
                  required
                >
                  {projects.map((p) => (
                    <option key={p.project_id} value={p.project_id}>
                      {p.project_id}
                    </option>
                  ))}
                </select>
              )}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full flex items-center justify-center gap-2 rounded-lg bg-neon-cyan/10 border border-neon-cyan text-neon-cyan py-3 text-xs font-mono uppercase tracking-widest hover:bg-neon-cyan/20 transition-all duration-300 shadow-[0_0_15px_rgba(6,182,212,0.15)] disabled:opacity-50"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                COMMITTING CREDENTIALS...
              </>
            ) : (
              "REGISTER OPERATOR"
            )}
          </button>
        </form>

        <div className="mt-6 pt-4 border-t border-border/30 text-center">
          <p className="text-xs text-muted-foreground">
            Already have an account?{" "}
            <Link
              to="/login"
              className="text-neon-cyan hover:underline transition-all"
            >
              Access Gateway
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
