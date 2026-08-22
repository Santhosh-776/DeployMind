'use client';

import { useState } from 'react';
import type { DeploymentLog } from '@/lib/types';

interface LogViewerProps {
  logs: DeploymentLog[];
}

function formatLogLine(line: string): React.ReactNode {
  if (/\bERROR\b|\bFATAL\b/i.test(line)) {
    return <span className="text-red-400 font-semibold">{line}</span>;
  }
  if (/\bSUCCESS\b|\bDONE\b/i.test(line)) {
    return <span className="text-emerald-400 font-semibold">{line}</span>;
  }
  if (/\bWARN\b|\bWARNING\b/i.test(line)) {
    return <span className="text-amber-400 font-medium">{line}</span>;
  }
  if (/\bINFO\b|\bStep\b/i.test(line)) {
    return <span className="text-slate-400">{line}</span>;
  }
  return <span className="text-slate-200">{line}</span>;
}

export default function LogViewer({ logs }: LogViewerProps) {
  const [activeTab, setActiveTab] = useState<'build' | 'runtime'>('build');

  const buildLogs = logs.filter(l => l.type === 'build');
  const runtimeLogs = logs.filter(l => l.type === 'runtime');
  const errorLogs = logs.filter(l => l.type === 'error');

  const activeLogs = activeTab === 'build'
    ? [...buildLogs, ...errorLogs]
    : runtimeLogs;

  const content = activeLogs.map(l => l.content).join('\n') || '(no logs)';
  const lines = content.split('\n');

  return (
    <div className="w-full">
      {/* Tab bar */}
      <div className="flex gap-6 border-b border-slate-200 mb-3">
        {(['build', 'runtime'] as const).map(tab => (
          <button
            key={tab}
            id={`log-tab-${tab}`}
            onClick={() => setActiveTab(tab)}
            className={`pb-2 pt-1 text-xs font-bold tracking-wide capitalize transition-all cursor-pointer border-b-2 ${
              activeTab === tab
                ? 'border-emerald-700 text-emerald-800'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            {tab === 'build' ? 'Build Logs' : 'Runtime Logs'}
          </button>
        ))}
      </div>

      {/* Terminal */}
      <div className="bg-slate-950 text-slate-100 rounded-xl p-4 font-mono text-xs leading-relaxed max-h-[420px] overflow-y-auto border border-slate-800 shadow-inner">
        {lines.length === 0 || content === '(no logs)' ? (
          <p className="text-slate-500 italic">No {activeTab} logs captured for this deployment.</p>
        ) : (
          lines.map((line, i) => (
            <p key={i} className="whitespace-pre-wrap break-all py-0.5">{formatLogLine(line)}</p>
          ))
        )}
      </div>
    </div>
  );
}
