import type { Analysis } from '@/lib/types';

interface AIAnalysisCardProps {
  analysis: Analysis;
}

const SEVERITY_STYLES: Record<string, { bg: string; color: string; label: string }> = {
  low:      { bg: 'var(--color-primary-container)',  color: 'var(--color-on-primary-container)', label: 'Low' },
  medium:   { bg: '#fef3c7',                          color: '#92400e',                           label: 'Medium' },
  high:     { bg: 'var(--color-error-container)',    color: 'var(--color-on-error-container)',   label: 'High' },
  critical: { bg: 'var(--color-error)',              color: 'var(--color-on-error)',             label: 'Critical' },
};

export default function AIAnalysisCard({ analysis }: AIAnalysisCardProps) {
  const severity = analysis.severity ?? 'medium';
  const sev = SEVERITY_STYLES[severity] ?? SEVERITY_STYLES.medium;

  // Parse suggested_fix into numbered steps if possible
  const fixLines = (analysis.suggested_fix ?? '').split(/\n|(?=\d+\.)/).filter(Boolean);

  return (
    <div className="ai-glow animate-fade-in" style={{
      background: 'var(--color-surface-container-lowest)',
      border: '1px solid rgba(109, 245, 225, 0.3)',
      borderRadius: 12,
      padding: 20,
      display: 'flex',
      flexDirection: 'column',
      gap: 16,
      position: 'relative',
      overflow: 'hidden',
    }}>
      {/* Background icon watermark */}
      <span className="material-symbols-filled" style={{
        position: 'absolute',
        top: 8,
        right: 8,
        fontSize: 48,
        color: 'var(--color-secondary)',
        opacity: 0.15,
        pointerEvents: 'none',
      }}>
        psychology
      </span>

      {/* Header */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        gap: 8,
        fontSize: 16,
        fontWeight: 600,
        color: 'var(--color-on-surface)',
      }}>
        <span className="material-symbols-filled" style={{
          fontSize: 20,
          color: 'var(--color-secondary)',
        }}>
          auto_awesome
        </span>
        AI Root Cause Analysis
      </div>

      {/* Root Cause */}
      <div>
        <div style={{
          fontSize: 11,
          fontWeight: 600,
          letterSpacing: '0.06em',
          textTransform: 'uppercase',
          color: 'var(--color-on-surface-variant)',
          marginBottom: 6,
        }}>
          Root Cause
        </div>
        <p style={{
          fontSize: 14,
          lineHeight: 1.6,
          color: 'var(--color-on-surface)',
        }}>
          {analysis.root_cause ?? 'Unable to determine root cause.'}
        </p>
      </div>

      {/* Severity */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingTop: 12,
        paddingBottom: 12,
        borderTop: '1px solid var(--color-outline-variant)',
        borderBottom: '1px solid var(--color-outline-variant)',
      }}>
        <span style={{
          fontSize: 11,
          fontWeight: 600,
          letterSpacing: '0.06em',
          textTransform: 'uppercase',
          color: 'var(--color-on-surface-variant)',
        }}>
          Severity
        </span>
        <span style={{
          background: sev.bg,
          color: sev.color,
          padding: '3px 12px',
          borderRadius: 4,
          fontSize: 12,
          fontWeight: 700,
          letterSpacing: '0.02em',
        }}>
          {sev.label}
        </span>
      </div>

      {/* Suggested Fix */}
      <div style={{
        background: 'rgba(109, 245, 225, 0.08)',
        border: '1px solid rgba(109, 245, 225, 0.2)',
        borderRadius: 8,
        padding: 12,
      }}>
        <div style={{
          fontSize: 11,
          fontWeight: 600,
          letterSpacing: '0.06em',
          textTransform: 'uppercase',
          color: 'var(--color-secondary)',
          marginBottom: 8,
        }}>
          Suggested Fix
        </div>
        {fixLines.length > 1 ? (
          <ol style={{ paddingLeft: 16, margin: 0 }}>
            {fixLines.map((line, i) => (
              <li key={i} style={{
                fontSize: 13,
                lineHeight: 1.6,
                color: 'var(--color-on-surface)',
                marginBottom: 4,
              }}>
                {line.replace(/^\d+\.\s*/, '')}
              </li>
            ))}
          </ol>
        ) : (
          <p style={{
            fontSize: 13,
            lineHeight: 1.6,
            color: 'var(--color-on-surface)',
            fontWeight: 500,
          }}>
            {analysis.suggested_fix ?? 'Please review the logs manually.'}
          </p>
        )}
      </div>
    </div>
  );
}
