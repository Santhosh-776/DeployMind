import type { Deployment, DeploymentDetail, DeploymentStatus, ProjectConfig } from './types';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

async function apiFetch<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: { 'Content-Type': 'application/json', ...options?.headers },
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`API error ${res.status}: ${text}`);
  }
  return res.json() as Promise<T>;
}

export async function getProjectConfig(): Promise<ProjectConfig> {
  return apiFetch<ProjectConfig>('/config');
}

export async function setProjectConfig(repoUrl: string | null, branch: string = 'main'): Promise<{ message: string; config: ProjectConfig }> {
  return apiFetch('/config', {
    method: 'POST',
    body: JSON.stringify({ repo_url: repoUrl, branch }),
  });
}

export async function getDeployments(): Promise<Deployment[]> {
  const data = await apiFetch<{ deployments: Deployment[] }>('/deployments');
  return data.deployments;
}

export async function getDeployment(id: string): Promise<DeploymentDetail> {
  return apiFetch<DeploymentDetail>(`/deployments/${id}`);
}

export async function triggerDeploy(repoUrl?: string): Promise<{ message: string }> {
  return apiFetch('/deploy', {
    method: 'POST',
    body: JSON.stringify(repoUrl ? { repo_url: repoUrl } : {}),
  });
}

/** Format duration_ms into human-readable "3m 45s" */
export function formatDuration(ms: number | null): string {
  if (!ms) return '—';
  const totalSec = Math.floor(ms / 1000);
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  if (m === 0) return `${s}s`;
  return `${m}m ${s}s`;
}

/** Format ISO timestamp to "2024-01-15 14:22:10" */
export function formatTimestamp(iso: string | null): string {
  if (!iso) return '—';
  return new Date(iso).toLocaleString('en-CA', {
    year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit',
    hour12: false,
  }).replace(',', '');
}

/** Shorten UUID to "#DEP-XXXX" display format */
export function shortId(id: string): string {
  return `#${id.slice(0, 8).toUpperCase()}`;
}

/** Shorten commit hash to 7 chars */
export function shortCommit(hash: string | null): string {
  if (!hash) return '—';
  return hash.slice(0, 7);
}
