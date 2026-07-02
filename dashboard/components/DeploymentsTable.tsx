'use client';

import { useState } from 'react';
import type { Deployment, DeploymentDetail, DeploymentStatus } from '@/lib/types';
import { getDeployment, shortId, shortCommit, formatTimestamp, formatDuration } from '@/lib/api';
import LogViewer from './LogViewer';
import AIAnalysisCard from './AIAnalysisCard';

interface DeploymentsTableProps {
  deployments: Deployment[];
}

function StatusBadge({ status }: { status: DeploymentStatus }) {
  const configs: Record<DeploymentStatus, { label: string; dot?: boolean; spin?: boolean; icon?: string }> = {
    success: { label: 'Success', dot: true },
    failed:  { label: 'Failed',  icon: 'error' },
    running: { label: 'In Progress', spin: true },
    pending: { label: 'Pending', icon: 'schedule' },
  };
  const cfg = configs[status];

  return (
    <span className={`badge badge-${status}`}>
      {cfg.dot && (
        <span style={{
          width: 6, height: 6, borderRadius: '50%',
          background: 'var(--color-on-primary-container)',
          display: 'inline-block',
        }} />
      )}
      {cfg.icon && (
        <span className="material-symbols-outlined" style={{ fontSize: 14 }}>
          {cfg.icon}
        </span>
      )}
      {cfg.spin && (
        <span className="material-symbols-outlined animate-spin" style={{ fontSize: 14 }}>
          progress_activity
        </span>
      )}
      {cfg.label}
    </span>
  );
}

function CommitPill({ hash, status }: { hash: string | null; status: DeploymentStatus }) {
  return (
    <span className={`commit-pill commit-${status}`}>
      {shortCommit(hash)}
    </span>
  );
}

function ExpandedRow({ deploymentId, onClose }: { deploymentId: string; onClose: () => void }) {
  const [detail, setDetail] = useState<DeploymentDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useState(() => {
    getDeployment(deploymentId)
      .then(setDetail)
      .catch(e => setError(e.message))
      .finally(() => setLoading(false));
  });

  return (
    <tr className="animate-slide-down">
      <td colSpan={6} style={{
        padding: '24px 32px',
        background: 'rgba(238, 246, 238, 0.4)',
        borderBottom: '1px solid var(--color-outline-variant)',
      }}>
        {loading && (
          <div style={{ display: 'flex', gap: 24 }}>
            <div style={{ flex: 2 }}>
              <div className="skeleton" style={{ height: 20, width: '40%', marginBottom: 16 }} />
              <div className="skeleton" style={{ height: 320 }} />
            </div>
            <div style={{ flex: 1 }}>
              <div className="skeleton" style={{ height: 260 }} />
            </div>
          </div>
        )}
        {error && (
          <p style={{ color: 'var(--color-error)', fontSize: 14 }}>
            Failed to load details: {error}
          </p>
        )}
        {detail && !loading && (
          <div style={{
            display: 'grid',
            gridTemplateColumns: detail.analysis ? '2fr 1fr' : '1fr',
            gap: 32,
          }}>
            {/* Logs */}
            <div>
              <LogViewer logs={detail.logs} />
            </div>
            {/* AI Analysis */}
            {detail.analysis && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <AIAnalysisCard analysis={detail.analysis} />
              </div>
            )}
            {/* No analysis for success deployments */}
            {!detail.analysis && detail.status === 'success' && (
              <div style={{
                background: 'var(--color-primary-container)',
                borderRadius: 12,
                padding: 20,
                display: 'flex',
                alignItems: 'center',
                gap: 12,
                color: 'var(--color-on-primary-container)',
              }}>
                <span className="material-symbols-outlined" style={{ fontSize: 24 }}>
                  check_circle
                </span>
                <div>
                  <p style={{ fontWeight: 600, marginBottom: 2 }}>Deployment Successful</p>
                  <p style={{ fontSize: 13, opacity: 0.8 }}>No failures detected. AI analysis is only triggered on failures.</p>
                </div>
              </div>
            )}
          </div>
        )}
      </td>
    </tr>
  );
}

export default function DeploymentsTable({ deployments }: DeploymentsTableProps) {
  const [expandedId, setExpandedId] = useState<string | null>(null);

  function toggleRow(id: string) {
    setExpandedId(prev => prev === id ? null : id);
  }

  if (deployments.length === 0) {
    return (
      <div style={{
        background: 'var(--color-surface-container-lowest)',
        border: '1px solid var(--color-outline-variant)',
        borderRadius: 12,
        padding: 48,
        textAlign: 'center',
        color: 'var(--color-on-surface-variant)',
      }}>
        <span className="material-symbols-outlined" style={{ fontSize: 48, marginBottom: 12, display: 'block' }}>
          rocket_launch
        </span>
        <p style={{ fontWeight: 600, marginBottom: 4 }}>No deployments yet</p>
        <p style={{ fontSize: 14 }}>Trigger your first deployment using the button above.</p>
      </div>
    );
  }

  return (
    <div style={{
      background: 'var(--color-surface-container-lowest)',
      border: '1px solid var(--color-outline-variant)',
      borderRadius: 12,
      boxShadow: '0 1px 4px rgba(0,0,0,0.05)',
      overflow: 'hidden',
    }}>
      <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
        <thead style={{
          background: 'var(--color-surface-container-low)',
          borderBottom: '1px solid var(--color-outline-variant)',
        }}>
          <tr>
            {['DEPLOYMENT ID', 'COMMIT', 'STATUS', 'TIMESTAMP', 'DURATION', 'ACTIONS'].map((col, i) => (
              <th key={col} style={{
                padding: '14px 24px',
                fontSize: 11,
                fontWeight: 600,
                letterSpacing: '0.06em',
                color: 'var(--color-on-surface-variant)',
                textTransform: 'uppercase',
                textAlign: i === 5 ? 'right' : 'left',
                whiteSpace: 'nowrap',
              }}>
                {col}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {deployments.map((dep) => {
            const isExpanded = expandedId === dep.id;
            const isFailed = dep.status === 'failed';

            return (
              <>
                <tr
                  key={dep.id}
                  id={`deployment-row-${dep.id.slice(0,8)}`}
                  style={{
                    borderBottom: '1px solid var(--color-outline-variant)',
                    background: isFailed
                      ? 'rgba(255, 218, 214, 0.06)'
                      : isExpanded
                      ? 'rgba(238, 246, 238, 0.4)'
                      : undefined,
                    cursor: 'pointer',
                    transition: 'background 0.15s',
                  }}
                  onMouseEnter={e => {
                    if (!isFailed && !isExpanded) {
                      (e.currentTarget as HTMLElement).style.background = 'rgba(238, 246, 238, 0.5)';
                    }
                  }}
                  onMouseLeave={e => {
                    if (!isFailed && !isExpanded) {
                      (e.currentTarget as HTMLElement).style.background = '';
                    }
                  }}
                  onClick={() => toggleRow(dep.id)}
                >
                  {/* ID */}
                  <td style={{ padding: '16px 24px', fontFamily: 'var(--font-mono)', fontSize: 13, fontWeight: 500, color: 'var(--color-on-surface)', whiteSpace: 'nowrap' }}>
                    {shortId(dep.id)}
                  </td>
                  {/* Commit */}
                  <td style={{ padding: '16px 24px' }}>
                    <CommitPill hash={dep.commit_hash} status={dep.status} />
                  </td>
                  {/* Status */}
                  <td style={{ padding: '16px 24px' }}>
                    <StatusBadge status={dep.status} />
                  </td>
                  {/* Timestamp */}
                  <td style={{ padding: '16px 24px', fontSize: 13, color: 'var(--color-on-surface-variant)', whiteSpace: 'nowrap' }}>
                    {formatTimestamp(dep.started_at)}
                  </td>
                  {/* Duration */}
                  <td style={{ padding: '16px 24px', fontSize: 13, color: 'var(--color-on-surface)', whiteSpace: 'nowrap' }}>
                    {dep.status === 'running' ? (
                      <div style={{
                        width: 96, height: 6,
                        background: 'var(--color-surface-container)',
                        borderRadius: 9999, overflow: 'hidden',
                      }}>
                        <div style={{
                          height: '100%', width: '60%',
                          background: 'var(--color-secondary)',
                          animation: 'pulse-soft 2s ease infinite',
                          borderRadius: 9999,
                        }} />
                      </div>
                    ) : formatDuration(dep.duration_ms)}
                  </td>
                  {/* Expand button */}
                  <td style={{ padding: '16px 24px', textAlign: 'right' }}>
                    <button
                      className="btn-icon"
                      onClick={e => { e.stopPropagation(); toggleRow(dep.id); }}
                      title={isExpanded ? 'Collapse' : 'Expand'}
                      style={{ transition: 'transform 0.2s' }}
                    >
                      <span className="material-symbols-outlined" style={{
                        fontSize: 20,
                        transform: isExpanded ? 'rotate(180deg)' : 'rotate(0deg)',
                        transition: 'transform 0.2s',
                      }}>
                        expand_more
                      </span>
                    </button>
                  </td>
                </tr>

                {isExpanded && (
                  <ExpandedRow
                    key={`expanded-${dep.id}`}
                    deploymentId={dep.id}
                    onClose={() => setExpandedId(null)}
                  />
                )}
              </>
            );
          })}
        </tbody>
      </table>

      {/* Footer pagination hint */}
      <div style={{
        padding: '12px 24px',
        borderTop: '1px solid var(--color-outline-variant)',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        background: 'var(--color-surface-container-lowest)',
      }}>
        <span style={{ fontSize: 13, color: 'var(--color-on-surface-variant)' }}>
          Showing {deployments.length} deployment{deployments.length !== 1 ? 's' : ''}
        </span>
        <span style={{ fontSize: 12, color: 'var(--color-on-surface-variant)', display: 'flex', alignItems: 'center', gap: 6 }}>
          <span className="material-symbols-outlined animate-pulse-soft" style={{ fontSize: 14, color: 'var(--color-primary)' }}>
            refresh
          </span>
          Auto-refreshes every 10s
        </span>
      </div>
    </div>
  );
}
