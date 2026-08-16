'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { getDeployment, formatDuration, formatTimestamp, shortId, shortCommit } from '@/lib/api';
import type { DeploymentDetail, DeploymentLog, Severity } from '@/lib/types';
import Header from '@/components/Header';

// ── Severity badge colours ──────────────────────────────────────────────────
const SEVERITY_STYLES: Record<Severity, { bg: string; color: string; label: string }> = {
  low:      { bg: '#1a2e1a', color: '#4caf50', label: 'LOW' },
  medium:   { bg: '#2e2a1a', color: '#ff9800', label: 'MEDIUM' },
  high:     { bg: '#2e1a1a', color: '#f44336', label: 'HIGH' },
  critical: { bg: '#3e0000', color: '#ff1744', label: 'CRITICAL' },
};

const STATUS_COLOURS: Record<string, string> = {
  success: '#4caf50',
  failed:  '#f44336',
  running: '#2196f3',
  pending: '#9e9e9e',
};

// ── Small reusable components ───────────────────────────────────────────────

function SectionCard({ title, icon, children }: {
  title: string; icon: string; children: React.ReactNode;
}) {
  return (
    <div style={{
      background: 'var(--color-surface-container-lowest)',
      border: '1px solid var(--color-outline-variant)',
      borderRadius: 12,
      overflow: 'hidden',
      marginBottom: 20,
    }}>
      <div style={{
        padding: '14px 20px',
        borderBottom: '1px solid var(--color-outline-variant)',
        display: 'flex', alignItems: 'center', gap: 10,
        background: 'var(--color-surface-container)',
      }}>
        <span className="material-symbols-outlined" style={{ fontSize: 18, color: 'var(--color-primary)' }}>
          {icon}
        </span>
        <span style={{ fontWeight: 600, fontSize: 14, letterSpacing: '0.02em', color: 'var(--color-on-surface)' }}>
          {title}
        </span>
      </div>
      <div style={{ padding: 20 }}>
        {children}
      </div>
    </div>
  );
}

/**
 * CodeDiffBlock — renders suggested_fix with "diff-style" colouring.
 *
 * Lines starting with "+" → green (addition)
 * Lines starting with "-" → red  (removal)
 * Lines starting with a digit + "." → numbered step (accent)
 * All other lines → normal monospace
 */
function CodeDiffBlock({ text }: { text: string }) {
  const lines = text.split('\n');

  return (
    <pre style={{
      fontFamily: "'JetBrains Mono', 'Fira Code', 'Cascadia Code', monospace",
      fontSize: 13,
      lineHeight: 1.7,
      margin: 0,
      padding: 0,
      overflowX: 'auto',
      whiteSpace: 'pre-wrap',
      wordBreak: 'break-word',
    }}>
      {lines.map((line, i) => {
        let color = 'var(--color-on-surface-variant)';
        let bg = 'transparent';
        let prefix = '';

        if (line.startsWith('+')) {
          color = '#4caf50'; bg = 'rgba(76,175,80,0.08)'; prefix = '+';
          line = line.slice(1);
        } else if (line.startsWith('-')) {
          color = '#f44336'; bg = 'rgba(244,67,54,0.08)'; prefix = '-';
          line = line.slice(1);
        } else if (/^\d+\./.test(line)) {
          color = 'var(--color-primary)';
        }

        return (
          <div key={i} style={{ display: 'flex', background: bg, borderRadius: 3, paddingLeft: 4 }}>
            {prefix && (
              <span style={{ color, width: 16, flexShrink: 0, userSelect: 'none', fontWeight: 700 }}>
                {prefix}
              </span>
            )}
            <span style={{ color }}>{line}</span>
          </div>
        );
      })}
    </pre>
  );
}

/** Log viewer — shows build / runtime / error log content */
function LogBlock({ logs, type }: { logs: DeploymentLog[]; type: string }) {
  const filtered = logs.filter(l => l.type === type);
  if (filtered.length === 0) return <p style={{ color: 'var(--color-on-surface-variant)', fontSize: 13 }}>No {type} logs.</p>;

  return (
    <pre style={{
      background: '#0d1117',
      color: '#c9d1d9',
      borderRadius: 8,
      padding: 16,
      fontSize: 12,
      lineHeight: 1.6,
      overflowX: 'auto',
      whiteSpace: 'pre-wrap',
      wordBreak: 'break-word',
      maxHeight: 360,
      overflowY: 'auto',
      margin: 0,
    }}>
      {filtered.map(l => l.content).join('\n')}
    </pre>
  );
}

// ── Main page ───────────────────────────────────────────────────────────────
export default function DeploymentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();

  const [detail, setDetail]   = useState<DeploymentDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError]     = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    getDeployment(id)
      .then(setDetail)
      .catch(err => setError(err.message))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <Header />
      <main style={{ flex: 1, maxWidth: 1000, margin: '0 auto', padding: '32px 24px', width: '100%' }}>
        <div style={{ color: 'var(--color-on-surface-variant)', fontSize: 15 }}>Loading deployment…</div>
      </main>
    </div>
  );

  if (error || !detail) return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <Header />
      <main style={{ flex: 1, maxWidth: 1000, margin: '0 auto', padding: '32px 24px', width: '100%' }}>
        <div style={{ color: 'var(--color-error)', fontSize: 15 }}>{error ?? 'Deployment not found.'}</div>
      </main>
    </div>
  );

  const statusColor  = STATUS_COLOURS[detail.status] ?? '#9e9e9e';
  const severity     = detail.analysis?.severity;
  const severityStyle = severity ? SEVERITY_STYLES[severity] : null;
  const hasAnalysis  = !!detail.analysis;

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <Header />

      <main style={{ flex: 1, maxWidth: 1000, margin: '0 auto', padding: '32px 24px', width: '100%' }}>

        {/* ── Back button ── */}
        <button
          id="btn-back"
          onClick={() => router.push('/')}
          style={{
            display: 'flex', alignItems: 'center', gap: 6,
            background: 'none', border: 'none', cursor: 'pointer',
            color: 'var(--color-on-surface-variant)', fontSize: 14, marginBottom: 24, padding: 0,
          }}
        >
          <span className="material-symbols-outlined" style={{ fontSize: 18 }}>arrow_back</span>
          Back to dashboard
        </button>

        {/* ── Header row ── */}
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 28, flexWrap: 'wrap', gap: 12 }}>
          <div>
            <h1 style={{ fontSize: 24, fontWeight: 700, color: 'var(--color-on-surface)', marginBottom: 6 }}>
              Deployment {shortId(detail.id)}
            </h1>
            <div style={{ display: 'flex', gap: 16, fontSize: 13, color: 'var(--color-on-surface-variant)', flexWrap: 'wrap' }}>
              <span>Commit: <code style={{ color: 'var(--color-primary)' }}>{shortCommit(detail.commit_hash)}</code></span>
              <span>Started: {formatTimestamp(detail.started_at)}</span>
              <span>Duration: {formatDuration(detail.duration_ms)}</span>
            </div>
          </div>

          {/* Status pill */}
          <div style={{
            padding: '6px 18px', borderRadius: 20,
            background: `${statusColor}22`,
            border: `1px solid ${statusColor}66`,
            color: statusColor,
            fontWeight: 700, fontSize: 13, letterSpacing: '0.05em',
            textTransform: 'uppercase',
          }}>
            {detail.status}
          </div>
        </div>

        {/* ── AI Analysis (only shown on failure) ── */}
        {hasAnalysis && (
          <SectionCard title="AI Root Cause Analysis" icon="psychology">
            {/* Severity badge */}
            {severityStyle && (
              <div style={{
                display: 'inline-flex', alignItems: 'center', gap: 8,
                background: severityStyle.bg,
                border: `1px solid ${severityStyle.color}55`,
                color: severityStyle.color,
                borderRadius: 8, padding: '6px 14px', marginBottom: 20,
                fontWeight: 700, fontSize: 12, letterSpacing: '0.08em',
              }}>
                <span className="material-symbols-outlined" style={{ fontSize: 16 }}>warning</span>
                SEVERITY: {severityStyle.label}
              </div>
            )}

            {/* Root cause */}
            <div style={{ marginBottom: 20 }}>
              <p style={{ fontSize: 12, fontWeight: 600, color: 'var(--color-on-surface-variant)', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 8 }}>
                Root Cause
              </p>
              <p style={{ fontSize: 14, color: 'var(--color-on-surface)', lineHeight: 1.7 }}>
                {detail.analysis!.root_cause}
              </p>
            </div>

            {/* Suggested fix — rendered as code diff */}
            <div>
              <p style={{ fontSize: 12, fontWeight: 600, color: 'var(--color-on-surface-variant)', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 8 }}>
                Suggested Fix
              </p>
              <div style={{
                background: '#0d1117',
                border: '1px solid var(--color-outline-variant)',
                borderRadius: 8,
                padding: '14px 16px',
              }}>
                <CodeDiffBlock text={detail.analysis!.suggested_fix ?? ''} />
              </div>
            </div>
          </SectionCard>
        )}

        {/* ── Build Logs ── */}
        <SectionCard title="Build Logs" icon="build">
          <LogBlock logs={detail.logs} type="build" />
        </SectionCard>

        {/* ── Runtime Logs ── */}
        <SectionCard title="Runtime Logs" icon="terminal">
          <LogBlock logs={detail.logs} type="runtime" />
        </SectionCard>

      </main>
    </div>
  );
}
