import axios, { AxiosInstance } from 'axios';
import { ProjectCredentials, HealthStatus, SecurityEvent, AttackAlert } from './models';
import * as crypto from 'crypto';

export class SentinelXClient {
  private client: AxiosInstance;
  public projectId: string;
  private apiKey: string;
  private authToken?: string;

  constructor(baseUrl: string, projectId: string, apiKey: string, authToken?: string) {
    this.projectId = projectId;
    this.apiKey = apiKey;
    this.authToken = authToken;
    this.client = axios.create({
      baseURL: baseUrl.replace(/\/$/, ''),
    });
  }

  private generateHmacHeaders(method: string, path: string, payloadStr: string) {
    const timestamp = Math.floor(Date.now() / 1000).toString();
    const message = `${timestamp}:${method}:${path}:${payloadStr}`;
    
    const signature = crypto
      .createHmac('sha256', this.apiKey)
      .update(message)
      .digest('hex');

    console.log(`DEBUG HMAC JS Message: '${message}'`);
    console.log(`DEBUG HMAC JS Signature: '${signature}'`);

    return {
      'X-Project-ID': this.projectId,
      'X-Timestamp': timestamp,
      'X-Signature': signature,
      'Content-Type': 'application/json'
    };
  }

  private async signedRequest(method: string, fullPath: string, payload?: any) {
    const payloadStr = payload ? JSON.stringify(payload) : "";
    const pathOnly = fullPath.split('?')[0];
    let headers: any = this.generateHmacHeaders(method.toUpperCase(), pathOnly, payloadStr);
    if (this.authToken) {
      headers['Authorization'] = `Bearer ${this.authToken}`;
    }
    
    try {
      const response = await this.client.request({
        method,
        url: fullPath,
        data: payload ? payloadStr : undefined,
        headers
      });
      return response;
    } catch (error: any) {
      if (error.response && error.response.status === 401 && pathOnly !== '/api/register') {
        console.warn(`Signature unauthorized (401) for ${this.projectId}. Attempting key rotation recovery...`);
        if (await this.registerProject()) {
          headers = this.generateHmacHeaders(method.toUpperCase(), pathOnly, payloadStr);
          console.log(`Retrying request to ${fullPath} with rotated key...`);
          return this.client.request({
            method,
            url: fullPath,
            data: payload ? payloadStr : undefined,
            headers
          });
        }
      }
      throw error;
    }
  }

  async registerProject(): Promise<boolean> {
    try {
      const response = await this.signedRequest('post', '/api/register', {});
      if (response.status === 200 && response.data && response.data.api_key) {
        this.apiKey = response.data.api_key;
        console.log(`Dynamically retrieved API key for ${this.projectId}`);
      }
      return response.status === 200;
    } catch (error) {
      console.error('Failed to register project with SentinelX:', error);
      return false;
    }
  }

  async authenticate(): Promise<boolean> {
    try {
      const response = await this.signedRequest('post', '/api/authenticate', {});
      return response.status === 200;
    } catch (error) {
      console.error('Failed to authenticate with SentinelX:', error);
      return false;
    }
  }

  async sendHeartbeat(status: HealthStatus): Promise<boolean> {
    try {
      const response = await this.signedRequest('post', '/api/heartbeat', status);
      return response.status === 200;
    } catch (error) {
      console.error('Failed to send heartbeat:', error);
      return false;
    }
  }

  async sendSecurityEvent(event: Omit<SecurityEvent, 'event_id' | 'timestamp'>): Promise<boolean> {
    const fullEvent: SecurityEvent = {
      event_id: crypto.randomUUID(),
      timestamp: new Date().toISOString(),
      ...event,
    };
    try {
      const response = await this.signedRequest('post', '/api/events/security', fullEvent);
      return response.status === 200;
    } catch (error) {
      console.error('Failed to send security event:', error);
      return false;
    }
  }

  async sendAttackAlert(alert: Omit<AttackAlert, 'alert_id' | 'timestamp'>): Promise<boolean> {
    const fullAlert: AttackAlert = {
      alert_id: crypto.randomUUID(),
      timestamp: new Date().toISOString(),
      ...alert,
    };
    try {
      const response = await this.signedRequest('post', '/api/events/attack', fullAlert);
      return response.status === 200;
    } catch (error) {
      console.error('Failed to send attack alert:', error);
      return false;
    }
  }
  async getSecurityEvents(limit: number = 50): Promise<SecurityEvent[]> {
    try {
      const response = await this.signedRequest('get', `/api/events/security?limit=${limit}`);
      return response.data.events || [];
    } catch (error) {
      console.error('Failed to fetch security events:', error);
      return [];
    }
  }

  async getAttackAlerts(limit: number = 50): Promise<AttackAlert[]> {
    try {
      const response = await this.signedRequest('get', `/api/events/attack?limit=${limit}`);
      return response.data.alerts || [];
    } catch (error) {
      console.error('Failed to fetch attack alerts:', error);
      return [];
    }
  }

  async enableIsolation(): Promise<boolean> {
    try {
      const response = await this.signedRequest('post', '/api/isolation/enable', {});
      return response.status === 200;
    } catch (error) {
      console.error('Failed to enable isolation:', error);
      return false;
    }
  }

  async getProjects(): Promise<any[]> {
    try {
      const response = await this.signedRequest('get', '/api/projects');
      return response.data.projects || [];
    } catch (error) {
      console.error('Failed to fetch projects:', error);
      return [];
    }
  }

  async rotateProjectKey(projectId: string): Promise<any> {
    try {
      const response = await this.signedRequest('post', `/api/projects/${projectId}/rotate`, {});
      return response.data;
    } catch (error) {
      console.error(`Failed to rotate project key for ${projectId}:`, error);
      return null;
    }
  }

  async deleteProject(projectId: string): Promise<any> {
    try {
      const response = await this.signedRequest('delete', `/api/projects/${projectId}`);
      return response.data;
    } catch (error) {
      console.error(`Failed to delete project ${projectId}:`, error);
      return null;
    }
  }

  async addProject(projectId: string, saasApiKey?: string): Promise<any> {
    try {
      const response = await this.signedRequest('post', '/api/projects', {
        project_id: projectId,
        saas_api_key: saasApiKey
      });
      return response.data;
    } catch (error) {
      console.error(`Failed to add project ${projectId}:`, error);
      return null;
    }
  }

  async login(username: string, password: string): Promise<any> {
    try {
      const response = await this.signedRequest('post', '/api/auth/login', { username, password });
      return response.data;
    } catch (error) {
      console.error('Failed to log in:', error);
      return null;
    }
  }

  async signup(username: string, password: string, role?: string, projectId?: string): Promise<any> {
    try {
      const response = await this.signedRequest('post', '/api/auth/signup', {
        username,
        password,
        role: role || 'admin',
        project_id: projectId || null
      });
      return response.data;
    } catch (error) {
      console.error('Failed to sign up:', error);
      return null;
    }
  }

  async getCurrentUser(token: string): Promise<any> {
    try {
      const response = await this.client.get('/api/auth/me', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      return response.data;
    } catch (error) {
      console.error('Failed to fetch current user:', error);
      return null;
    }
  }

  async executeCommand(projectId: string, command: string): Promise<any> {
    try {
      const response = await this.signedRequest('post', '/api/commands/execute', {
        project_id: projectId,
        command
      });
      return response.data;
    } catch (error) {
      console.error(`Failed to execute command on ${projectId}:`, error);
      return null;
    }
  }
}

