import React from 'react';

export default function KpiCard({ label, value, hint }) {
  return (
    <div className="p-6 rounded-2xl border bg-white shadow-soft">
      <div className="text-sm text-slate-600">{label}</div>
      <div className="mt-1 text-3xl font-bold text-slate-900">{value}</div>
      {hint ? <div className="mt-2 text-xs text-slate-500">{hint}</div> : null}
    </div>
  );
}
