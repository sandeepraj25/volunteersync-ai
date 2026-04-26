import React from 'react';

export default function Loader({ label = 'Loading...' }) {
  return (
    <div className="flex items-center gap-2 text-sm text-slate-600">
      <div className="w-4 h-4 border-2 border-slate-200 border-t-slate-900 rounded-full animate-spin" />
      <div>{label}</div>
    </div>
  );
}
