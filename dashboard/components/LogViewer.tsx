'use client';

import { useState } from 'react';
import type { DeploymentLog } from '@/lib/types';

interface LogViewerProps {
  logs: DeploymentLog[];
}

function formatLogLine(line: string): React.ReactNode {
  // Colorize log prefixes
  if (/\bERROR\b|\bFATAL\b/i.test(line)) {
    return <span className="log-error">{line}</span>;
  }
  if (/\bSUCCESS\b|\bDONE\b/i.test(line)) {
    return <span className="log-success">{line}</span>;
  }
  if (/\bWARN\b|\bWARNING\b/i.test(line)) {
    return <span className="log-warn">{line}</span>;
  }
  if (/\bINFO\b|\bStep\b/i.test(line)) {
    return <span style={{ color: '#94a3b8' }}>{line}</span>;
  }
  return <span>{line}</span>;
}

export default function LogViewer({ logs }: LogViewerProps) {
  const [activeTab, setActiveTab] = useState<'build' | 'runtime'>('build');

  const buildLogs  = logs.filter(l => l.type === 'build');
  const runtimeLogs = logs.filter(l => l.type === 'runtime');
  const errorLogs  = logs.filter(l => l.type === 'error');

  const activeLogs = activeTab === 'build'
    ? [...buildLogs, ...errorLogs]
    : runtimeLogs;

  const content = activeLogs.map(l => l.content).join('\n') || '(no logs)';
  const lines = content.split('\n');

  return (
    <div>
      {/* Tab bar */}
      <div style={{
        display: 'flex',
        gap: 16,
        borderBottom: '1px solid var(--color-outline-variant)',
        marginBottom: 12,
      }}>
        {(['build', 'runtime'] as const).map(tab => (
          <button
            key={tab}
            id={`log-tab-${tab}`}
            onClick={() => setActiveTab(tab)}
            style={{
              paddingBottom: 8,
              paddingTop: 4,
              fontSize: 13,
              fontWeight: 600,
              letterSpacing: '0.01em',
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              borderBottom: activeTab === tab
                ? '2px solid var(--color-primary)'
                : '2px solid transparent',
              color: activeTab === tab
                ? 'var(--color-primary)'
                : 'var(--color-on-surface-variant)',
              transition: 'color 0.15s',
              textTransform: 'capitalize',
            }}
          >
            {tab === 'build' ? 'Build Logs' : 'Runtime Logs'}
          </button>
        ))}
      </div>

      {/* Terminal */}
      <div className="log-terminal">
        {lines.length === 0 || content === '(no logs)' ? (
          <p className="log-muted">No {activeTab} logs captured for this deployment.</p>
        ) : (
          lines.map((line, i) => (
            <p key={i}>{formatLogLine(line)}</p>
          ))
        )}
      </div>
    </div>
  );
}
