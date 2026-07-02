'use client';

import { useEffect, useState, useCallback } from 'react';
import type { Deployment } from '@/lib/types';
import { getDeployments, formatDuration } from '@/lib/api';
import Header from '@/components/Header';
import StatCard from '@/components/StatCard';
import DeploymentsTable from '@/components/DeploymentsTable';

const REFRESH_INTERVAL_MS = 10_000;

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
    <div style={{
      background: 'var(--color-surface-container-lowest)',
      border: '1px solid var(--color-outline-variant)',
      borderRadius: 12,
      overflow: 'hidden',
    }}>
      {[...Array(4)].map((_, i) => (
        <div key={i} style={{
          padding: '16px 24px',
          display: 'flex',
          gap: 24,
          borderBottom: '1px solid var(--color-outline-variant)',
        }}>
          {[120, 80, 100, 140, 60, 40].map((w, j) => (
            <div key={j} className="skeleton" style={{ height: 20, width: w, borderRadius: 6 }} />
          ))}
        </div>
      ))}
    </div>
  );
}

export default function DashboardPage() {
  const [deployments, setDeployments] = useState<Deployment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  const fetchDeployments = useCallback(async () => {
    try {
      const data = await getDeployments();
      setDeployments(data);
      setLastUpdated(new Date());
      setError(null);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  // Initial fetch
  useEffect(() => { fetchDeployments(); }, [fetchDeployments]);

  // Auto-refresh every 10s
  useEffect(() => {
    const interval = setInterval(fetchDeployments, REFRESH_INTERVAL_MS);
    return () => clearInterval(interval);
  }, [fetchDeployments]);

  const { total, healthScore, avgDurationMs } = computeStats(deployments);
  const hasRunning = deployments.some(d => d.status === 'running');

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <Header />

      <main style={{
        flex: 1,
        maxWidth: 1440,
        margin: '0 auto',
        padding: '32px 24px',
        width: '100%',
      }}>
        {/* Page title */}
        <div style={{ marginBottom: 24 }}>
          <h1 style={{
            fontSize: 28,
            fontWeight: 700,
            letterSpacing: '-0.01em',
            color: 'var(--color-on-surface)',
            marginBottom: 4,
          }}>
            Cluster Activity
          </h1>
          <p style={{ fontSize: 15, color: 'var(--color-on-surface-variant)' }}>
            Monitoring production deployments for{' '}
            <strong style={{ color: 'var(--color-primary)' }}>Main-Cluster-V2</strong>
            {lastUpdated && (
              <span style={{ marginLeft: 16, fontSize: 12, opacity: 0.7 }}>
                Last updated: {lastUpdated.toLocaleTimeString()}
              </span>
            )}
          </p>
        </div>

        {/* Stats bar */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(4, 1fr)',
          gap: 16,
          marginBottom: 24,
        }}>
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
          <div style={{
            background: 'var(--color-error-container)',
            color: 'var(--color-on-error-container)',
            padding: '12px 20px',
            borderRadius: 8,
            marginBottom: 16,
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            fontSize: 14,
          }}>
            <span className="material-symbols-outlined" style={{ fontSize: 20 }}>warning</span>
            Cannot reach orchestrator API: {error}. Make sure the orchestrator service is running on port 4000.
          </div>
        )}

        {/* Deployments table */}
        {loading ? <SkeletonTable /> : (
          <DeploymentsTable deployments={deployments} />
        )}
      </main>

      {/* Footer */}
      <footer style={{
        maxWidth: 1440,
        margin: '0 auto',
        padding: '24px',
        borderTop: '1px solid var(--color-outline-variant)',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        color: 'var(--color-on-surface-variant)',
        fontSize: 13,
        width: '100%',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 24 }}>
          <span style={{ fontWeight: 700, color: 'var(--color-on-surface)' }}>DeployMind</span>
          <div style={{ display: 'flex', gap: 16 }}>
            {['Docs', 'Status', 'Security'].map(link => (
              <a key={link} href="#" style={{ color: 'inherit', textDecoration: 'none' }}
                onMouseEnter={e => (e.target as HTMLElement).style.color = 'var(--color-primary)'}
                onMouseLeave={e => (e.target as HTMLElement).style.color = 'var(--color-on-surface-variant)'}
              >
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
