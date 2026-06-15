import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { SentinelXClient } from "sentinelx-js-sdk";

function getUrl(url: string) {
  // If the browser passes localhost or 127.0.0.1, map it to the container hostname "backend"
  return url.replace(/localhost|127\.0\.0\.1/, "backend");
}

export const getSecurityEventsFn = createServerFn({ method: "POST" })
  .inputValidator(z.object({ backendUrl: z.string(), apiKey: z.string().optional(), limit: z.number().default(50), authToken: z.string().optional() }))
  .handler(async ({ data }) => {
    if (!data.backendUrl) return [];
    try {
      const client = new SentinelXClient(getUrl(data.backendUrl), "dashboard_node", data.apiKey || "", data.authToken);
      if (!client.projectId) client.projectId = "dashboard_node";
      // Dynamically bootstrap API key if empty
      const isRegistered = await client.registerProject();
      if (!isRegistered) {
        console.error("Dashboard failed to register project for dynamic key retrieval.");
      }
      return await client.getSecurityEvents(data.limit);
    } catch (e) {
      console.error("Error in getSecurityEventsFn:", e);
      return [];
    }
  });

export const getAttackAlertsFn = createServerFn({ method: "POST" })
  .inputValidator(z.object({ backendUrl: z.string(), apiKey: z.string().optional(), limit: z.number().default(50), authToken: z.string().optional() }))
  .handler(async ({ data }) => {
    if (!data.backendUrl) return [];
    try {
      const client = new SentinelXClient(getUrl(data.backendUrl), "dashboard_node", data.apiKey || "", data.authToken);
      await client.registerProject();
      return await client.getAttackAlerts(data.limit);
    } catch (e) {
      console.error("Error in getAttackAlertsFn:", e);
      return [];
    }
  });

export const isolateEndpointFn = createServerFn({ method: "POST" })
  .inputValidator(z.object({ backendUrl: z.string(), apiKey: z.string().optional(), endpointId: z.string() }))
  .handler(async ({ data }) => {
    if (!data.backendUrl) return false;
    try {
      const client = new SentinelXClient(getUrl(data.backendUrl), "dashboard_node", data.apiKey || "");
      await client.registerProject();
      return await client.enableIsolation();
    } catch (e) {
      console.error("Error in isolateEndpointFn:", e);
      return false;
    }
  });

export const getProjectsFn = createServerFn({ method: "POST" })
  .inputValidator(z.object({ backendUrl: z.string(), apiKey: z.string().optional(), authToken: z.string().optional() }))
  .handler(async ({ data }) => {
    if (!data.backendUrl) return [];
    try {
      const client = new SentinelXClient(getUrl(data.backendUrl), "dashboard_node", data.apiKey || "", data.authToken);
      await client.registerProject();
      return await client.getProjects();
    } catch (e) {
      console.error("Error in getProjectsFn:", e);
      return [];
    }
  });

export const rotateProjectKeyFn = createServerFn({ method: "POST" })
  .inputValidator(z.object({ backendUrl: z.string(), apiKey: z.string().optional(), projectId: z.string() }))
  .handler(async ({ data }) => {
    if (!data.backendUrl) return null;
    try {
      const client = new SentinelXClient(getUrl(data.backendUrl), "dashboard_node", data.apiKey || "");
      await client.registerProject();
      return await client.rotateProjectKey(data.projectId);
    } catch (e) {
      console.error("Error in rotateProjectKeyFn:", e);
      return null;
    }
  });

export const deleteProjectFn = createServerFn({ method: "POST" })
  .inputValidator(z.object({ backendUrl: z.string(), apiKey: z.string().optional(), projectId: z.string() }))
  .handler(async ({ data }) => {
    if (!data.backendUrl) return null;
    try {
      const client = new SentinelXClient(getUrl(data.backendUrl), "dashboard_node", data.apiKey || "");
      await client.registerProject();
      return await client.deleteProject(data.projectId);
    } catch (e) {
      console.error("Error in deleteProjectFn:", e);
      return null;
    }
  });

export const addProjectFn = createServerFn({ method: "POST" })
  .inputValidator(z.object({ backendUrl: z.string(), apiKey: z.string().optional(), projectId: z.string(), saasApiKey: z.string().optional(), authToken: z.string().optional() }))
  .handler(async ({ data }) => {
    if (!data.backendUrl) return null;
    try {
      const client = new SentinelXClient(getUrl(data.backendUrl), "dashboard_node", data.apiKey || "", data.authToken);
      await client.registerProject();
      return await client.addProject(data.projectId, data.saasApiKey);
    } catch (e) {
      console.error("Error in addProjectFn:", e);
      return null;
    }
  });

export const loginFn = createServerFn({ method: "POST" })
  .inputValidator(z.object({ backendUrl: z.string(), username: z.string(), password: z.string() }))
  .handler(async ({ data }) => {
    try {
      const client = new SentinelXClient(getUrl(data.backendUrl), "dashboard_node", "");
      await client.registerProject();
      return await client.login(data.username, data.password);
    } catch (e) {
      console.error("Error in loginFn:", e);
      return null;
    }
  });

export const signupFn = createServerFn({ method: "POST" })
  .inputValidator(z.object({
    backendUrl: z.string(),
    username: z.string(),
    password: z.string(),
    role: z.string().optional(),
    projectId: z.string().optional()
  }))
  .handler(async ({ data }) => {
    try {
      const client = new SentinelXClient(getUrl(data.backendUrl), "dashboard_node", "");
      await client.registerProject();
      return await client.signup(data.username, data.password, data.role, data.projectId);
    } catch (e) {
      console.error("Error in signupFn:", e);
      return null;
    }
  });

export const getCurrentUserFn = createServerFn({ method: "POST" })
  .inputValidator(z.object({ backendUrl: z.string(), token: z.string() }))
  .handler(async ({ data }) => {
    try {
      const client = new SentinelXClient(getUrl(data.backendUrl), "dashboard_node", "");
      await client.registerProject();
      return await client.getCurrentUser(data.token);
    } catch (e) {
      console.error("Error in getCurrentUserFn:", e);
      return null;
    }
  });

export const executeCommandFn = createServerFn({ method: "POST" })
  .inputValidator(z.object({ backendUrl: z.string(), projectId: z.string(), command: z.string() }))
  .handler(async ({ data }) => {
    try {
      const client = new SentinelXClient(getUrl(data.backendUrl), "dashboard_node", "");
      await client.registerProject();
      return await client.executeCommand(data.projectId, data.command);
    } catch (e) {
      console.error("Error in executeCommandFn:", e);
      return null;
    }
  });

export const updateProjectSaasKeyFn = createServerFn({ method: "POST" })
  .inputValidator(z.object({
    backendUrl: z.string(),
    apiKey: z.string().optional(),
    projectId: z.string(),
    saasApiKey: z.string(),
    authToken: z.string().optional()
  }))
  .handler(async ({ data }) => {
    if (!data.backendUrl) return null;
    try {
      const client = new SentinelXClient(getUrl(data.backendUrl), "dashboard_node", data.apiKey || "", data.authToken);
      await client.registerProject();
      const res = await client.signedRequest('post', `/api/projects/${data.projectId}/saas-key`, {
        saas_api_key: data.saasApiKey
      });
      return res.data;
    } catch (e) {
      console.error("Error in updateProjectSaasKeyFn:", e);
      return null;
    }
  });




