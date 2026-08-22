'use client';

import type { Analysis, Severity } from '@/lib/types';

interface AIAnalysisCardProps {
  analysis: Analysis;
}

const SEV: Record<Severity, { bg: string; border: string; text: string; label: string; icon: string }> = {
  low:      { bg: 'bg-emerald-500/10', border: 'border-emerald-500/30', text: 'text-emerald-400', label: 'LOW', icon: 'info' },
  medium:   { bg: 'bg-amber-500/10',   border: 'border-amber-500/30',   text: 'text-amber-400',   label: 'MEDIUM', icon: 'warning' },
  high:     { bg: 'bg-red-500/10',     border: 'border-red-500/30',     text: 'text-red-400',     label: 'HIGH', icon: 'error' },
  critical: { bg: 'bg-rose-600/15',    border: 'border-rose-500/40',    text: 'text-rose-400',    label: 'CRITICAL', icon: 'emergency_home' },
};

function CodeDiffBlock({ text }: { text: string }) {
  return (
    <div className="bg-slate-950 rounded-xl overflow-hidden border border-slate-800 shadow-inner">
      {/* Fake file-tab bar */}
      <div className="bg-slate-900 px-3.5 py-2 border-b border-slate-800 flex items-center gap-2">
        <span className="w-2.5 h-2.5 rounded-full bg-red-500 inline-block" />
        <span className="w-2.5 h-2.5 rounded-full bg-amber-500 inline-block" />
        <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 inline-block" />
        <span className="text-[11px] text-slate-500 ml-2 font-mono">diff</span>
      </div>
      <pre className="m-0 py-3 font-mono text-xs leading-relaxed whitespace-pre-wrap break-words overflow-x-auto max-h-72 overflow-y-auto">
        {text.split('\n').map((raw, i) => {
          let textColor = 'text-slate-300';
          let bgColor = 'bg-transparent';
          let gutter = '  ';
          let line = raw;

          if (raw.startsWith('+')) {
            textColor = 'text-emerald-400 font-medium';
            bgColor = 'bg-emerald-500/10';
            gutter = '+ ';
            line = raw.slice(1);
          } else if (raw.startsWith('-')) {
            textColor = 'text-red-400 font-medium';
            bgColor = 'bg-red-500/10';
            gutter = '- ';
            line = raw.slice(1);
          } else if (raw.startsWith('>>>')) {
            textColor = 'text-amber-300 font-semibold';
            bgColor = 'bg-amber-500/10';
            gutter = '→ ';
            line = raw.slice(3);
          }

          return (
            <div key={i} className={`flex pr-4 py-0.5 ${bgColor}`}>
              <span className="text-slate-600 select-none shrink-0 w-7 text-right pr-2 text-[11px]">
                {gutter !== '  ' ? gutter.trim() : i + 1}
              </span>
              <span className={textColor}>{line}</span>
            </div>
          );
        })}
      </pre>
    </div>
  );
}

function StepList({ text }: { text: string }) {
  const lines = text
    .split('\n')
    .map(l => l.trim())
    .filter(l => {
      if (!l) return false;
      if (/^\d+(\.\d*)?$/.test(l)) return false;
      if (l === '|') return false;
      return true;
    });

  return (
    <ol className="m-0 p-0 list-none flex flex-col gap-2.5">
      {lines.map((line, i) => {
        const cleaned = line.replace(/^\d+(\.\d*)?[.)\s]+/, '');
        return (
          <li key={i} className="flex gap-2.5 items-start">
            <span className="shrink-0 w-5 h-5 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-[11px] font-bold flex items-center justify-center mt-0.5">
              {i + 1}
            </span>
            <span className="text-xs leading-relaxed text-slate-200">
              {cleaned}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

export default function AIAnalysisCard({ analysis }: AIAnalysisCardProps) {
  const severity = (analysis.severity ?? 'medium') as Severity;
  const sev = SEV[severity] ?? SEV.medium;
  const fixText = analysis.suggested_fix ?? 'Please review the logs manually.';
  const hasDiff = /^[+\-]/m.test(fixText);

  return (
    <div className="bg-gradient-to-br from-slate-900 to-slate-950 border border-emerald-500/20 rounded-2xl overflow-hidden shadow-xl">
      {/* Header bar */}
      <div className="px-5 py-3.5 border-b border-emerald-500/15 flex items-center justify-between bg-emerald-500/5">
        <div className="flex items-center gap-2">
          <span className="material-symbols-outlined text-lg text-emerald-400">
            psychology
          </span>
          <span className="text-xs font-bold text-emerald-300 tracking-wide uppercase">
            AI Root Cause Analysis
          </span>
        </div>

        {/* Severity badge */}
        <div className={`flex items-center gap-1.5 ${sev.bg} border ${sev.border} ${sev.text} rounded-full px-3 py-1 text-[11px] font-bold tracking-wider`}>
          <span className="material-symbols-outlined text-xs">{sev.icon}</span>
          {sev.label}
        </div>
      </div>

      <div className="p-5 flex flex-col gap-4">
        {/* Root cause */}
        <div>
          <p className="text-[11px] font-bold tracking-wider uppercase text-slate-400 mb-2">
            Root Cause
          </p>
          <p className="text-xs leading-relaxed text-slate-200 p-3 bg-slate-800/40 rounded-xl border-l-3 border-emerald-500 m-0">
            {analysis.root_cause ?? 'Unable to determine root cause.'}
          </p>
        </div>

        {/* Suggested fix */}
        <div>
          <p className="text-[11px] font-bold tracking-wider uppercase text-slate-400 mb-2">
            Suggested Fix
          </p>
          {hasDiff ? <CodeDiffBlock text={fixText} /> : <StepList text={fixText} />}
        </div>
      </div>
    </div>
  );
}
