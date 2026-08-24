'use client';

import { useEffect, useState, useCallback } from 'react';
import { getDeployments, getProjectConfig, formatDuration } from '@/lib/api';
import type { Deployment, ProjectConfig } from '@/lib/types';
import Header from '@/components/Header';
import StatCard from '@/components/StatCard';
import DeploymentsTable from '@/components/DeploymentsTable';

function formatRepoName(url: string | null): string {
  if (!url) return '';
  const match = url.match(/github\.com\/([^\/]+\/[^\/\.]+)/i);
  if (match) return match[1];
  return url.replace(/^https?:\/\//, '').replace(/\.git$/, '');
}

function computeStats(deployments: Deployment[]) {
  const total = deployments.length;
  const successes = deployments.filter(d => d.status === 'success').length;
  const healthScore = total === 0 ? 100 : Math.round((successes / total) * 1000) / 10;

  const withDuration = deployments.filter(d => d.duration_ms != null);
  const avgDurationMs = withDuration.length === 0
    ? null
    : Math.round(withDuration.reduce((sum, d) => sum + (d.duration_ms ?? 0), 0) / withDuration.length);

  return { total, healthScore, avgDurationMs };
}

function SkeletonTable() {
  return (
    <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
      {[...Array(4)].map((_, i) => (
        <div key={i} className="px-6 py-4 flex gap-6 border-b border-slate-100">
          {[120, 80, 100, 140, 60, 40].map((w, j) => (
            <div key={j} className="h-5 bg-slate-200 animate-pulse rounded-md" style={{ width: w }} />
          ))}
        </div>
      ))}
    </div>
  );
}

export default function DashboardPage() {
  const [deployments, setDeployments] = useState<Deployment[]>([]);
  const [config, setConfig] = useState<ProjectConfig | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [sseConnected, setSseConnected] = useState(false);

  const fetchDeployments = useCallback(async () => {
    try {
      const [deployData, configData] = await Promise.all([
        getDeployments(),
        getProjectConfig().catch(() => null),
      ]);
      setDeployments(deployData);
      if (configData) setConfig(configData);
      setLastUpdated(new Date());
      setError(null);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  // Initial fetch on mount
  useEffect(() => {
    fetchDeployments();
  }, [fetchDeployments]);

  // Server-Sent Events (SSE) Real-Time Stream
  useEffect(() => {
    let eventSource: EventSource | null = null;
    let reconnectTimeout: NodeJS.Timeout;

    function connectSSE() {
      // Connect to the orchestrator SSE endpoint via Nginx (/api/events)
      eventSource = new EventSource('/api/events');

      eventSource.onopen = () => {
        setSseConnected(true);
      };

      eventSource.addEventListener('connected', () => {
        setSseConnected(true);
      });

      // New deployment triggered
      eventSource.addEventListener('deployment:created', (e: MessageEvent) => {
        try {
          const newDep: Deployment = JSON.parse(e.data);
          setDeployments((prev) => [newDep, ...prev.filter((d) => d.id !== newDep.id)]);
          setLastUpdated(new Date());
        } catch (err) {
          console.error('[SSE] Failed to parse deployment:created payload', err);
        }
      });

      // Deployment progress update (e.g. commit hash assigned)
      eventSource.addEventListener('deployment:updated', (e: MessageEvent) => {
        try {
          const updated: Partial<Deployment> & { id: string } = JSON.parse(e.data);
          setDeployments((prev) =>
            prev.map((d) => (d.id === updated.id ? { ...d, ...updated } : d))
          );
          setLastUpdated(new Date());
        } catch (err) {
          console.error('[SSE] Failed to parse deployment:updated payload', err);
        }
      });

      // Deployment finished (success or failed)
      eventSource.addEventListener('deployment:completed', (e: MessageEvent) => {
        try {
          const finishedDep: Deployment = JSON.parse(e.data);
          setDeployments((prev) =>
            prev.map((d) => (d.id === finishedDep.id ? finishedDep : d))
          );
          setLastUpdated(new Date());
        } catch (err) {
          console.error('[SSE] Failed to parse deployment:completed payload', err);
        }
      });

      // Active repository configuration changed
      eventSource.addEventListener('config:updated', (e: MessageEvent) => {
        try {
          const newConfig: ProjectConfig = JSON.parse(e.data);
          setConfig(newConfig);
          setLastUpdated(new Date());
        } catch (err) {
          console.error('[SSE] Failed to parse config:updated payload', err);
        }
      });

      eventSource.onerror = () => {
        setSseConnected(false);
        eventSource?.close();
        // Auto-reconnect after 3s
        reconnectTimeout = setTimeout(connectSSE, 3000);
      };
    }

    connectSSE();

    return () => {
      if (eventSource) eventSource.close();
      clearTimeout(reconnectTimeout);
    };
  }, []);

  const { total, healthScore, avgDurationMs } = computeStats(deployments);
  const hasRunning = deployments.some(d => d.status === 'running');
  const activeRepo = config?.repo_url ? formatRepoName(config.repo_url) : 'Target Microservice';

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <Header />

      <main className="flex-1 max-w-7xl mx-auto px-6 py-8 w-full">
        {/* Page title */}
        <div className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 mb-1">
              Cluster Activity
            </h1>
            <p className="text-sm text-slate-500 font-medium">
              Monitoring production deployments for{' '}
              <strong className="text-emerald-700 font-mono font-bold">{activeRepo}</strong>
            </p>
          </div>

          {/* SSE Live Status Indicator */}
          <div className="flex items-center gap-2">
            <span className={`inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-bold border transition-all ${
              sseConnected
                ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                : 'bg-amber-50 text-amber-800 border-amber-200'
            }`}>
              <span className={`w-2 h-2 rounded-full ${sseConnected ? 'bg-emerald-600 animate-ping' : 'bg-amber-500'}`} />
              {sseConnected ? 'Real-Time Connected' : 'Connecting Stream…'}
            </span>
          </div>
        </div>

        {/* Stats bar */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          <StatCard
            label="Health Score"
            value={loading ? '—' : `${healthScore}%`}
            trend={!loading && healthScore >= 90 ? '↑ Good' : undefined}
          />
          <StatCard
            label="Total Deployments"
            value={loading ? '—' : total.toLocaleString()}
          />
          <StatCard
            label="Avg. Duration"
            value={loading ? '—' : formatDuration(avgDurationMs)}
          />
          <StatCard
            label="AI Optimization"
            value={hasRunning ? 'Active' : 'Standby'}
            accent
            aiLabel
          />
        </div>

        {/* Error state */}
        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-5 py-3.5 rounded-xl mb-4 flex items-center gap-2.5 text-xs font-medium">
            <span className="material-symbols-outlined text-lg text-red-600">warning</span>
            Cannot reach orchestrator API: {error}. Make sure the orchestrator service is running on port 4000.
          </div>
        )}

        {/* Deployments table */}
        {loading ? <SkeletonTable /> : (
          <DeploymentsTable deployments={deployments} />
        )}
      </main>

      {/* Footer */}
      <footer className="max-w-7xl mx-auto px-6 py-6 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500 font-medium w-full">
        <div className="flex items-center gap-6">
          <span className="font-bold text-slate-800">DeployMind</span>
          <div className="flex gap-4">
            {['Docs', 'Status', 'Security'].map(link => (
              <a key={link} href="#" className="hover:text-emerald-700 transition-colors">
                {link}
              </a>
            ))}
          </div>
        </div>
        <span>© 2024 DeployMind Operations Platform. All systems operational.</span>
      </footer>
    </div>
  );
}
