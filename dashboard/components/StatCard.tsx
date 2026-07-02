interface StatCardProps {
  label: string;
  value: string;
  icon?: string;
  trend?: string;
  accent?: boolean;
  aiLabel?: boolean;
}

export default function StatCard({ label, value, icon, trend, accent, aiLabel }: StatCardProps) {
  return (
    <div style={{
      background: 'var(--color-surface-container-lowest)',
      border: `1px solid var(--color-outline-variant)`,
      borderLeft: accent ? '4px solid var(--color-primary)' : undefined,
      borderRadius: 12,
      padding: '16px 20px',
      boxShadow: '0 1px 4px rgba(0,0,0,0.05)',
    }}>
      <div style={{
        fontSize: 11,
        fontWeight: 600,
        letterSpacing: '0.06em',
        color: 'var(--color-on-surface-variant)',
        marginBottom: 8,
        display: 'flex',
        alignItems: 'center',
        gap: 4,
        textTransform: 'uppercase',
      }}>
        {label}
        {aiLabel && (
          <span className="material-symbols-filled" style={{
            fontSize: 14,
            color: 'var(--color-primary)',
          }}>
            auto_awesome
          </span>
        )}
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <span style={{
          fontSize: 24,
          fontWeight: 700,
          color: 'var(--color-on-surface)',
          lineHeight: 1,
        }}>
          {value}
        </span>
        {trend && (
          <span style={{
            fontSize: 12,
            color: 'var(--color-primary)',
            display: 'flex',
            alignItems: 'center',
            gap: 2,
          }}>
            <span className="material-symbols-outlined" style={{ fontSize: 14 }}>
              arrow_upward
            </span>
            {trend}
          </span>
        )}
      </div>
    </div>
  );
}
