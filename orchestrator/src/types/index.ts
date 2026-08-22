// ─── Deployment ───────────────────────────────────────────────────────────────

export type DeploymentStatus = 'pending' | 'running' | 'success' | 'failed';

export interface Deployment {
  id: string;
  commit_hash: string | null;
  status: DeploymentStatus;
  started_at: string;
  finished_at: string | null;
  duration_ms: number | null;
  created_at: string;
}

// ─── Logs ─────────────────────────────────────────────────────────────────────

export type LogType = 'build' | 'runtime' | 'error';

export interface DeploymentLog {
  id: string;
  deployment_id: string;
  type: LogType;
  content: string;
  created_at: string;
}

// ─── Analysis ─────────────────────────────────────────────────────────────────

export type Severity = 'low' | 'medium' | 'high' | 'critical';

export interface Analysis {
  id: string;
  deployment_id: string;
  root_cause: string | null;
  severity: Severity | null;
  suggested_fix: string | null;
  raw_response: Record<string, any> | null;
  created_at: string;
}

// ─── API Request / Response ───────────────────────────────────────────────────

export interface TriggerDeployRequest {
  commit_hash?: string;
  repo_url?: string;
}

export interface ProjectConfig {
  repo_url: string | null;
  branch: string;
  updated_at: string;
}

export interface DeploymentDetail extends Deployment {
  logs: DeploymentLog[];
  analysis: Analysis | null;
}

// ─── AI Service ───────────────────────────────────────────────────────────────

export interface AnalyzeRequest {
  deployment_id: string;
  logs: string;
  log_type: LogType;
}

export interface AnalyzeResponse {
  root_cause: string;
  severity: Severity;
  suggested_fix: string;
}
