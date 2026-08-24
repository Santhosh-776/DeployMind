'use client';

import { useState, useEffect } from 'react';
import type { Deployment, DeploymentDetail, DeploymentStatus } from '@/lib/types';
import { getDeployment, shortId, shortCommit, formatTimestamp, formatDuration } from '@/lib/api';
import LogViewer from './LogViewer';
import AIAnalysisCard from './AIAnalysisCard';

interface DeploymentsTableProps {
  deployments: Deployment[];
}

function StatusBadge({ status }: { status: DeploymentStatus }) {
  const configs: Record<DeploymentStatus, { label: string; bg: string; text: string; border: string; dot?: boolean; spin?: boolean; icon?: string }> = {
    success: { label: 'Success', bg: 'bg-emerald-50', text: 'text-emerald-700', border: 'border-emerald-200', dot: true },
    failed:  { label: 'Failed',  bg: 'bg-red-50',     text: 'text-red-700',     border: 'border-red-200',     icon: 'error' },
    running: { label: 'In Progress', bg: 'bg-cyan-50', text: 'text-cyan-700',   border: 'border-cyan-200',    spin: true },
    pending: { label: 'Pending', bg: 'bg-slate-100',  text: 'text-slate-600',   border: 'border-slate-200',   icon: 'schedule' },
  };
  const cfg = configs[status];

  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold border ${cfg.bg} ${cfg.text} ${cfg.border} shadow-2xs`}>
      {cfg.dot && (
        <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 inline-block animate-pulse" />
      )}
      {cfg.icon && (
        <span className="material-symbols-outlined text-sm leading-none">
          {cfg.icon}
        </span>
      )}
      {cfg.spin && (
        <span className="material-symbols-outlined text-sm leading-none animate-spin">
          progress_activity
        </span>
      )}
      {cfg.label}
    </span>
  );
}

function CommitPill({ hash, status }: { hash: string | null; status: DeploymentStatus }) {
  return (
    <span className="inline-block px-2.5 py-1 rounded-md font-mono text-xs font-semibold bg-slate-100 border border-slate-200 text-slate-800 shadow-2xs">
      {shortCommit(hash)}
    </span>
  );
}

function ExpandedRow({ deploymentId, onClose }: { deploymentId: string; onClose: () => void }) {
  const [detail, setDetail] = useState<DeploymentDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchDetail = () => {
    getDeployment(deploymentId)
      .then((data) => {
        setDetail(data);
      })
      .catch((e) => {
        setError(e.message);
      })
      .finally(() => {
        setLoading(false);
      });
  };

  useEffect(() => {
    fetchDetail();

    // Listen to real-time log chunks via SSE
    const eventSource = new EventSource('/api/events');

    eventSource.addEventListener('deployment:log', (e: MessageEvent) => {
      try {
        const payload = JSON.parse(e.data);
        if (payload.deployment_id === deploymentId) {
          setDetail((prev) => {
            if (!prev) return prev;
            const existingLogIdx = prev.logs.findIndex((l) => l.type === payload.type);
            if (existingLogIdx >= 0) {
              const updatedLogs = [...prev.logs];
              updatedLogs[existingLogIdx] = {
                ...updatedLogs[existingLogIdx],
                content: (updatedLogs[existingLogIdx].content || '') + payload.chunk,
              };
              return { ...prev, logs: updatedLogs };
            } else {
              return {
                ...prev,
                logs: [
                  ...prev.logs,
                  {
                    id: String(Date.now()),
                    deployment_id: deploymentId,
                    type: payload.type,
                    content: payload.chunk,
                    created_at: new Date().toISOString(),
                  },
                ],
              };
            }
          });
        }
      } catch (err) {
        console.error('[SSE] Error handling deployment:log event', err);
      }
    });

    eventSource.addEventListener('deployment:completed', (e: MessageEvent) => {
      try {
        const completed = JSON.parse(e.data);
        if (completed.id === deploymentId) {
          // Re-fetch full details to load final logs & AI analysis
          fetchDetail();
        }
      } catch (err) {
        console.error('[SSE] Error handling deployment:completed event', err);
      }
    });

    return () => {
      eventSource.close();
    };
  }, [deploymentId]);

  return (
    <tr className="animate-slide-down">
      <td colSpan={6} className="px-8 py-6 bg-slate-50/70 border-b border-slate-200">
        {loading && (
          <div className="flex gap-6">
            <div className="flex-2 flex flex-col gap-3">
              <div className="h-5 w-40 bg-slate-200 animate-pulse rounded-md" />
              <div className="h-72 bg-slate-200 animate-pulse rounded-xl" />
            </div>
            <div className="flex-1">
              <div className="h-64 bg-slate-200 animate-pulse rounded-xl" />
            </div>
          </div>
        )}
        {error && (
          <p className="text-sm font-medium text-red-600 bg-red-50 p-3 rounded-lg border border-red-200">
            Failed to load details: {error}
          </p>
        )}
        {detail && !loading && (
          <div className={`grid gap-6 ${detail.analysis ? 'grid-cols-1 lg:grid-cols-3' : 'grid-cols-1'}`}>
            {/* Logs */}
            <div className={detail.analysis ? 'lg:col-span-2' : ''}>
              <LogViewer logs={detail.logs} />
            </div>
            {/* AI Analysis */}
            {detail.analysis && (
              <div className="flex flex-col gap-3">
                <AIAnalysisCard analysis={detail.analysis} />
              </div>
            )}
            {/* Success state info */}
            {!detail.analysis && detail.status === 'success' && (
              <div className="bg-emerald-50/90 border border-emerald-200/80 rounded-2xl p-5 flex items-center gap-3 text-emerald-950 shadow-xs">
                <span className="material-symbols-outlined text-3xl text-emerald-600">
                  check_circle
                </span>
                <div>
                  <p className="font-bold text-sm text-emerald-900">Deployment Successful</p>
                  <p className="text-xs text-emerald-700 mt-0.5">All build steps and runtime checks passed with zero errors.</p>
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
      <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center text-slate-500 shadow-xs">
        <span className="material-symbols-outlined text-5xl text-slate-400 mb-3 block">
          rocket_launch
        </span>
        <p className="font-bold text-base text-slate-800 mb-1">No deployments yet</p>
        <p className="text-xs text-slate-500">Connect a repository and trigger your first deployment above.</p>
      </div>
    );
  }

  return (
    <div className="bg-white border border-slate-200 rounded-2xl shadow-xs overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left">
          <thead className="bg-slate-50/90 border-b border-slate-200">
            <tr>
              {['DEPLOYMENT ID', 'COMMIT', 'STATUS', 'TIMESTAMP', 'DURATION', 'ACTIONS'].map((col, i) => (
                <th
                  key={col}
                  className={`px-6 py-3.5 text-[11px] font-bold tracking-wider text-slate-500 uppercase whitespace-nowrap ${
                    i === 5 ? 'text-right' : 'text-left'
                  }`}
                >
                  {col}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {deployments.map((dep) => {
              const isExpanded = expandedId === dep.id;
              const isFailed = dep.status === 'failed';

              return (
                <>
                  <tr
                    key={dep.id}
                    id={`deployment-row-${dep.id.slice(0, 8)}`}
                    onClick={() => toggleRow(dep.id)}
                    className={`cursor-pointer transition-colors duration-150 ${
                      isFailed
                        ? 'bg-red-50/30 hover:bg-red-50/60'
                        : isExpanded
                        ? 'bg-slate-50/80'
                        : 'hover:bg-slate-50/60'
                    }`}
                  >
                    {/* ID */}
                    <td className="px-6 py-4 font-mono text-xs font-semibold text-slate-900 whitespace-nowrap">
                      {shortId(dep.id)}
                    </td>
                    {/* Commit */}
                    <td className="px-6 py-4 whitespace-nowrap">
                      <CommitPill hash={dep.commit_hash} status={dep.status} />
                    </td>
                    {/* Status */}
                    <td className="px-6 py-4 whitespace-nowrap">
                      <StatusBadge status={dep.status} />
                    </td>
                    {/* Timestamp */}
                    <td className="px-6 py-4 text-xs text-slate-600 whitespace-nowrap font-medium">
                      {formatTimestamp(dep.started_at)}
                    </td>
                    {/* Duration */}
                    <td className="px-6 py-4 text-xs text-slate-900 font-medium whitespace-nowrap">
                      {dep.status === 'running' ? (
                        <div className="w-24 h-1.5 bg-slate-200 rounded-full overflow-hidden">
                          <div className="h-full w-2/3 bg-emerald-600 rounded-full animate-pulse" />
                        </div>
                      ) : (
                        formatDuration(dep.duration_ms)
                      )}
                    </td>
                    {/* Expand button */}
                    <td className="px-6 py-4 text-right whitespace-nowrap">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleRow(dep.id);
                        }}
                        title={isExpanded ? 'Collapse' : 'Expand'}
                        className="p-1 text-slate-400 hover:text-slate-800 rounded-lg hover:bg-slate-100 transition-all cursor-pointer"
                      >
                        <span
                          className={`material-symbols-outlined text-xl transition-transform duration-200 ${
                            isExpanded ? 'rotate-180 text-emerald-700' : ''
                          }`}
                        >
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
      </div>

      {/* Footer live status bar */}
      <div className="px-6 py-3 border-t border-slate-200 flex items-center justify-between bg-slate-50/50">
        <span className="text-xs font-medium text-slate-500">
          Showing {deployments.length} deployment{deployments.length !== 1 ? 's' : ''}
        </span>
        <span className="text-xs font-semibold text-emerald-700 flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
          Live event stream active
        </span>
      </div>
    </div>
  );
}
