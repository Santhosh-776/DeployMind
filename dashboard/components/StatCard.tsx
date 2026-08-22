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
    <div className={`bg-white border border-emerald-950/10 rounded-2xl p-5 shadow-xs transition-all hover:shadow-sm ${accent ? 'border-l-4 border-l-emerald-600' : ''}`}>
      <div className="text-[11px] font-bold tracking-wider text-slate-500 uppercase mb-2 flex items-center gap-1.5">
        {label}
        {aiLabel && (
          <span className="material-symbols-filled text-sm text-emerald-600">
            auto_awesome
          </span>
        )}
      </div>
      <div className="flex items-center gap-2.5">
        <span className="text-2xl font-black text-slate-900 tracking-tight leading-none">
          {value}
        </span>
        {trend && (
          <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200/60 px-2 py-0.5 rounded-full flex items-center gap-0.5">
            <span className="material-symbols-outlined text-xs">
              arrow_upward
            </span>
            {trend}
          </span>
        )}
      </div>
    </div>
  );
}
