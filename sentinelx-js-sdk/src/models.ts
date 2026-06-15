export interface ProjectCredentials {
  project_id: string;
  api_key: string;
}

export interface AuthToken {
  token: string;
  expires_at: number;
}

export interface HealthStatus {
  project_id: string;
  status: string;
  timestamp: string;
  active_connections: number;
  metrics: Record<string, any>;
}

export interface SecurityEvent {
  event_id: string;
  project_id: string;
  event_type: string;
  severity: string;
  timestamp: string;
  details: Record<string, any>;
}

export interface AttackAlert {
  alert_id: string;
  project_id: string;
  attack_type: string;
  source_ip?: string | null;
  target_entity: string;
  timestamp: string;
  payload_sample: string;
  confidence_score: number;
}
