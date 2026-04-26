import React, { useMemo } from 'react';

function colorForShortage(shortage, max) {
  if (!max) return 'bg-slate-50';
  const r = shortage / max;
  if (r >= 0.9) return 'bg-rose-200';
  if (r >= 0.6) return 'bg-rose-100';
  if (r >= 0.3) return 'bg-amber-100';
  if (r > 0) return 'bg-sky-100';
  return 'bg-emerald-50';
}

export default function HeatmapGrid({ rows }) {
  const maxShortage = useMemo(() => Math.max(0, ...(rows || []).map((r) => r.shortage || 0)), [rows]);

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
      {(rows || []).map((r) => (
        <div key={r.city} className={`p-4 rounded-2xl border ${colorForShortage(r.shortage, maxShortage)}`}>
          <div className="text-sm font-semibold text-slate-900 capitalize">{r.city}</div>
          <div className="mt-2 text-xs text-slate-600">
            Supply: <span className="font-medium text-slate-900">{r.supply}</span>
          </div>
          <div className="text-xs text-slate-600">
            Demand: <span className="font-medium text-slate-900">{r.demand}</span>
          </div>
          <div className="mt-2 text-xs">
            Shortage:{' '}
            <span className={`font-semibold ${r.shortage ? 'text-rose-700' : 'text-emerald-700'}`}>{r.shortage}</span>
          </div>
        </div>
      ))}
    </div>
  );
}
