export type DeploymentStatus = 'pending' | 'running' | 'success' | 'failed';
export type LogType = 'build' | 'runtime' | 'error';
export type Severity = 'low' | 'medium' | 'high' | 'critical';

export interface Deployment {
  id: string;
  commit_hash: string | null;
  status: DeploymentStatus;
  started_at: string;
  finished_at: string | null;
  duration_ms: number | null;
  created_at: string;
}

export interface DeploymentLog {
  id: string;
  deployment_id: string;
  type: LogType;
  content: string;
  created_at: string;
}

export interface Analysis {
  id: string;
  deployment_id: string;
  root_cause: string | null;
  severity: Severity | null;
  suggested_fix: string | null;
  raw_response: Record<string, unknown> | null;
  created_at: string;
}

export interface DeploymentDetail extends Deployment {
  logs: DeploymentLog[];
  analysis: Analysis | null;
}

export interface ProjectConfig {
  repo_url: string | null;
  branch: string;
  updated_at: string;
}
