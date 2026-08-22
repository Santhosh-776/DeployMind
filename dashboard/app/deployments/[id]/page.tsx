'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { getDeployment, formatDuration, formatTimestamp, shortId, shortCommit } from '@/lib/api';
import type { DeploymentDetail, DeploymentLog, Severity } from '@/lib/types';
import Header from '@/components/Header';

const SEVERITY_CONFIG: Record<Severity, { bg: string; text: string; border: string; label: string }> = {
  low:      { bg: 'bg-emerald-500/10', text: 'text-emerald-400', border: 'border-emerald-500/30', label: 'LOW' },
  medium:   { bg: 'bg-amber-500/10',   text: 'text-amber-400',   border: 'border-amber-500/30',   label: 'MEDIUM' },
  high:     { bg: 'bg-red-500/10',     text: 'text-red-400',     border: 'border-red-500/30',     label: 'HIGH' },
  critical: { bg: 'bg-rose-600/15',    text: 'text-rose-400',    border: 'border-rose-500/40',    label: 'CRITICAL' },
};

const STATUS_CONFIG: Record<string, { bg: string; text: string; border: string }> = {
  success: { bg: 'bg-emerald-50', text: 'text-emerald-700', border: 'border-emerald-200' },
  failed:  { bg: 'bg-red-50',     text: 'text-red-700',     border: 'border-red-200' },
  running: { bg: 'bg-cyan-50',    text: 'text-cyan-700',    border: 'border-cyan-200' },
  pending: { bg: 'bg-slate-100', text: 'text-slate-600',   border: 'border-slate-200' },
};

function SectionCard({ title, icon, children }: {
  title: string; icon: string; children: React.ReactNode;
}) {
  return (
    <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs mb-6">
      <div className="px-5 py-3.5 border-b border-slate-200 flex items-center gap-2.5 bg-slate-50/80">
        <span className="material-symbols-outlined text-lg text-emerald-700">
          {icon}
        </span>
        <span className="font-bold text-xs tracking-wider text-slate-700 uppercase">
          {title}
        </span>
      </div>
      <div className="p-5">
        {children}
      </div>
    </div>
  );
}

function CodeDiffBlock({ text }: { text: string }) {
  const lines = text.split('\n');

  return (
    <pre className="font-mono text-xs leading-relaxed m-0 p-0 overflow-x-auto whitespace-pre-wrap break-words">
      {lines.map((line, i) => {
        let textColor = 'text-slate-300';
        let bgColor = 'bg-transparent';
        let prefix = '';

        if (line.startsWith('+')) {
          textColor = 'text-emerald-400 font-medium';
          bgColor = 'bg-emerald-500/10';
          prefix = '+';
          line = line.slice(1);
        } else if (line.startsWith('-')) {
          textColor = 'text-red-400 font-medium';
          bgColor = 'bg-red-500/10';
          prefix = '-';
          line = line.slice(1);
        } else if (/^\d+\./.test(line)) {
          textColor = 'text-emerald-400 font-bold';
        }

        return (
          <div key={i} className={`flex rounded-sm px-1 py-0.5 ${bgColor}`}>
            {prefix && (
              <span className={`${textColor} w-4 shrink-0 select-none font-bold`}>
                {prefix}
              </span>
            )}
            <span className={textColor}>{line}</span>
          </div>
        );
      })}
    </pre>
  );
}

function LogBlock({ logs, type }: { logs: DeploymentLog[]; type: string }) {
  const filtered = logs.filter(l => l.type === type);
  if (filtered.length === 0) return <p className="text-xs text-slate-400 italic">No {type} logs captured for this deployment.</p>;

  return (
    <pre className="bg-slate-950 text-slate-100 rounded-xl p-4 font-mono text-xs leading-relaxed overflow-x-auto whitespace-pre-wrap break-words max-h-96 overflow-y-auto m-0 border border-slate-800 shadow-inner">
      {filtered.map(l => l.content).join('\n')}
    </pre>
  );
}

export default function DeploymentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();

  const [detail, setDetail] = useState<DeploymentDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    getDeployment(id)
      .then(setDetail)
      .catch(err => setError(err.message))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <Header />
      <main className="flex-1 max-w-5xl mx-auto px-6 py-8 w-full flex items-center justify-center">
        <div className="flex items-center gap-2 text-sm font-medium text-slate-500">
          <span className="material-symbols-outlined text-lg animate-spin text-emerald-600">progress_activity</span>
          Loading deployment details…
        </div>
      </main>
    </div>
  );

  if (error || !detail) return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <Header />
      <main className="flex-1 max-w-5xl mx-auto px-6 py-8 w-full">
        <div className="p-4 bg-red-50 text-red-700 border border-red-200 rounded-xl text-sm font-medium">
          {error ?? 'Deployment not found.'}
        </div>
      </main>
    </div>
  );

  const statusCfg = STATUS_CONFIG[detail.status] ?? STATUS_CONFIG.pending;
  const severity = detail.analysis?.severity;
  const severityCfg = severity ? SEVERITY_CONFIG[severity] : null;
  const hasAnalysis = !!detail.analysis;

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <Header />

      <main className="flex-1 max-w-5xl mx-auto px-6 py-8 w-full">
        {/* Back button */}
        <button
          id="btn-back"
          onClick={() => router.push('/')}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-emerald-700 mb-6 transition-colors cursor-pointer"
        >
          <span className="material-symbols-outlined text-base">arrow_back</span>
          Back to Dashboard
        </button>

        {/* Header row */}
        <div className="flex items-start justify-between mb-8 flex-wrap gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-xs">
          <div>
            <h1 className="text-2xl font-black text-slate-900 tracking-tight mb-2">
              Deployment <span className="font-mono text-emerald-700">{shortId(detail.id)}</span>
            </h1>
            <div className="flex gap-4 text-xs font-medium text-slate-500 flex-wrap">
              <span>Commit: <code className="text-slate-800 font-bold bg-slate-100 px-2 py-0.5 rounded-sm">{shortCommit(detail.commit_hash)}</code></span>
              <span>Started: <span className="text-slate-700">{formatTimestamp(detail.started_at)}</span></span>
              <span>Duration: <span className="text-slate-700">{formatDuration(detail.duration_ms)}</span></span>
            </div>
          </div>

          {/* Status pill */}
          <div className={`px-4 py-1.5 rounded-full border ${statusCfg.bg} ${statusCfg.text} ${statusCfg.border} font-bold text-xs tracking-wider uppercase shadow-2xs`}>
            {detail.status}
          </div>
        </div>

        {/* AI Analysis (Failure) */}
        {hasAnalysis && (
          <SectionCard title="AI Root Cause Analysis" icon="psychology">
            {severityCfg && (
              <div className={`inline-flex items-center gap-1.5 ${severityCfg.bg} border ${severityCfg.border} ${severityCfg.text} rounded-full px-3 py-1 mb-4 text-[11px] font-bold tracking-wider`}>
                <span className="material-symbols-outlined text-xs">warning</span>
                SEVERITY: {severityCfg.label}
              </div>
            )}

            {/* Root cause */}
            <div className="mb-4">
              <p className="text-[11px] font-bold tracking-wider uppercase text-slate-500 mb-2">
                Root Cause
              </p>
              <p className="text-xs leading-relaxed text-slate-800 p-3 bg-slate-50 rounded-xl border-l-3 border-emerald-600 m-0">
                {detail.analysis!.root_cause}
              </p>
            </div>

            {/* Suggested fix */}
            <div>
              <p className="text-[11px] font-bold tracking-wider uppercase text-slate-500 mb-2">
                Suggested Fix
              </p>
              <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 shadow-inner">
                <CodeDiffBlock text={detail.analysis!.suggested_fix ?? ''} />
              </div>
            </div>
          </SectionCard>
        )}

        {/* Build Logs */}
        <SectionCard title="Build Logs" icon="build">
          <LogBlock logs={detail.logs} type="build" />
        </SectionCard>

        {/* Runtime Logs */}
        <SectionCard title="Runtime Logs" icon="terminal">
          <LogBlock logs={detail.logs} type="runtime" />
        </SectionCard>
      </main>
    </div>
  );
}
