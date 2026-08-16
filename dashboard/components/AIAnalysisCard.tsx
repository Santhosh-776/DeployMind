'use client';

import type { Analysis, Severity } from '@/lib/types';

interface AIAnalysisCardProps {
  analysis: Analysis;
}

// ── Severity config ──────────────────────────────────────────────────────────
const SEV: Record<Severity, { bg: string; border: string; color: string; label: string; icon: string }> = {
  low:      { bg: 'rgba(76,175,80,0.10)',  border: 'rgba(76,175,80,0.35)',  color: '#4caf50', label: 'LOW',      icon: 'info' },
  medium:   { bg: 'rgba(255,152,0,0.10)',  border: 'rgba(255,152,0,0.35)',  color: '#ff9800', label: 'MEDIUM',   icon: 'warning' },
  high:     { bg: 'rgba(244,67,54,0.10)',  border: 'rgba(244,67,54,0.35)',  color: '#f44336', label: 'HIGH',     icon: 'error' },
  critical: { bg: 'rgba(255,23,68,0.12)',  border: 'rgba(255,23,68,0.45)',  color: '#ff1744', label: 'CRITICAL', icon: 'emergency_home' },
};

// ── CodeDiffBlock ─────────────────────────────────────────────────────────────
// Lines starting with "+" → green addition
// Lines starting with "-" → red deletion
// Lines starting with ">>>" → source context (from contextEnricher)
// Everything else → normal monospace
function CodeDiffBlock({ text }: { text: string }) {
  return (
    <div style={{
      background: '#0d1117',
      borderRadius: 8,
      overflow: 'hidden',
      border: '1px solid rgba(255,255,255,0.08)',
    }}>
      {/* Fake file-tab bar */}
      <div style={{
        background: '#161b22',
        padding: '8px 14px',
        borderBottom: '1px solid rgba(255,255,255,0.07)',
        display: 'flex', alignItems: 'center', gap: 8,
      }}>
        <span style={{ width: 10, height: 10, borderRadius: '50%', background: '#f44336', display: 'inline-block' }} />
        <span style={{ width: 10, height: 10, borderRadius: '50%', background: '#ff9800', display: 'inline-block' }} />
        <span style={{ width: 10, height: 10, borderRadius: '50%', background: '#4caf50', display: 'inline-block' }} />
        <span style={{ fontSize: 11, color: 'rgba(255,255,255,0.35)', marginLeft: 8, fontFamily: 'monospace' }}>diff</span>
      </div>
      <pre style={{
        margin: 0,
        padding: '12px 0',
        fontFamily: "'JetBrains Mono','Fira Code','Cascadia Code',monospace",
        fontSize: 12.5,
        lineHeight: 1.75,
        whiteSpace: 'pre-wrap',
        wordBreak: 'break-word',
        overflowX: 'auto',
        maxHeight: 300,
        overflowY: 'auto',
      }}>
        {text.split('\n').map((raw, i) => {
          let color = 'rgba(201,209,217,0.85)';
          let bg = 'transparent';
          let gutter = '  ';
          let line = raw;

          if (raw.startsWith('+')) {
            color = '#4caf50'; bg = 'rgba(76,175,80,0.12)'; gutter = '+ '; line = raw.slice(1);
          } else if (raw.startsWith('-')) {
            color = '#f44336'; bg = 'rgba(244,67,54,0.12)'; gutter = '- '; line = raw.slice(1);
          } else if (raw.startsWith('>>>')) {
            color = '#e3b341'; bg = 'rgba(227,179,65,0.07)'; gutter = '→ '; line = raw.slice(3);
          } else {
            color = 'rgba(255,255,255,0.88)';
          }

          return (
            <div key={i} style={{ display: 'flex', background: bg, paddingRight: 16 }}>
              <span style={{
                color: 'rgba(255,255,255,0.2)',
                userSelect: 'none',
                flexShrink: 0,
                width: 28,
                textAlign: 'right',
                paddingRight: 8,
                fontSize: 11,
              }}>
                {gutter !== '  ' ? gutter.trim() : i + 1}
              </span>
              <span style={{ color }}>{line}</span>
            </div>
          );
        })}
      </pre>
    </div>
  );
}

// ── StepList ──────────────────────────────────────────────────────────────────
// Parses "1. Do this\n2. Do that" — only splits on newlines.
// Also filters out lines that are just standalone digits (e.g. "0") which
// some LLMs emit between steps when confused by code context.
function StepList({ text }: { text: string }) {
  const lines = text
    .split('\n')
    .map(l => l.trim())
    .filter(l => {
      if (!l) return false;                        // empty string
      if (/^\d+(\.\d*)?$/.test(l)) return false;  // standalone number: "0", "1", "1.0", "2.0"
      if (l === '|') return false;                 // bare pipe from code snippet formatting
      return true;
    });
  return (
    <ol style={{ margin: 0, paddingLeft: 0, listStyle: 'none', display: 'flex', flexDirection: 'column', gap: 8 }}>
      {lines.map((line, i) => {
        // Strip leading "1." or "1.0" or "1) " style prefixes
        const cleaned = line.replace(/^\d+(\.\d*)?[.)\s]+/, '');
        return (
          <li key={i} style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
            <span style={{
              flexShrink: 0,
              width: 22, height: 22,
              borderRadius: '50%',
              background: 'rgba(109,245,225,0.15)',
              border: '1px solid rgba(109,245,225,0.3)',
              color: 'rgba(109,245,225,0.9)',
              fontSize: 11, fontWeight: 700,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>
              {i + 1}
            </span>
            <span style={{ fontSize: 13, lineHeight: 1.6, color: 'rgba(255,255,255,0.88)', paddingTop: 2 }}>
              {cleaned}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

// ── Main component ─────────────────────────────────────────────────────────────
export default function AIAnalysisCard({ analysis }: AIAnalysisCardProps) {
  const severity = (analysis.severity ?? 'medium') as Severity;
  const sev = SEV[severity] ?? SEV.medium;
  const fixText = analysis.suggested_fix ?? 'Please review the logs manually.';

  // Decide rendering mode based on content
  const hasDiff = /^[+\-]/m.test(fixText);

  return (
    <div style={{
      background: 'linear-gradient(135deg, rgba(14,22,32,0.97) 0%, rgba(10,18,28,0.97) 100%)',
      border: '1px solid rgba(109,245,225,0.2)',
      borderRadius: 14,
      overflow: 'hidden',
      boxShadow: '0 0 24px rgba(109,245,225,0.06)',
    }}>

      {/* ── Header bar ── */}
      <div style={{
        padding: '14px 20px',
        borderBottom: '1px solid rgba(109,245,225,0.12)',
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        background: 'rgba(109,245,225,0.04)',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span className="material-symbols-outlined" style={{ fontSize: 20, color: 'rgba(109,245,225,0.8)' }}>
            psychology
          </span>
          <span style={{ fontSize: 14, fontWeight: 600, color: 'rgba(109,245,225,0.9)', letterSpacing: '0.02em' }}>
            AI Root Cause Analysis
          </span>
        </div>

        {/* Severity badge */}
        <div style={{
          display: 'flex', alignItems: 'center', gap: 6,
          background: sev.bg,
          border: `1px solid ${sev.border}`,
          color: sev.color,
          borderRadius: 6,
          padding: '4px 12px',
          fontSize: 11, fontWeight: 700, letterSpacing: '0.08em',
        }}>
          <span className="material-symbols-outlined" style={{ fontSize: 13 }}>{sev.icon}</span>
          {sev.label}
        </div>
      </div>

      <div style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 20 }}>

        {/* ── Root cause ── */}
        <div>
          <p style={{
            fontSize: 11, fontWeight: 600, letterSpacing: '0.08em',
            textTransform: 'uppercase', color: 'rgba(255,255,255,0.35)',
            marginBottom: 8,
          }}>
            Root Cause
          </p>
          <p style={{
            fontSize: 14, lineHeight: 1.7,
            color: 'rgba(255,255,255,0.88)',
            padding: '12px 16px',
            background: 'rgba(255,255,255,0.04)',
            borderRadius: 8,
            borderLeft: '3px solid rgba(109,245,225,0.5)',
            margin: 0,
          }}>
            {analysis.root_cause ?? 'Unable to determine root cause.'}
          </p>
        </div>

        {/* ── Suggested fix ── */}
        <div>
          <p style={{
            fontSize: 11, fontWeight: 600, letterSpacing: '0.08em',
            textTransform: 'uppercase', color: 'rgba(255,255,255,0.35)',
            marginBottom: 8,
          }}>
            Suggested Fix
          </p>

          {hasDiff
            ? <CodeDiffBlock text={fixText} />
            : <StepList text={fixText} />
          }
        </div>

      </div>
    </div>
  );
}
