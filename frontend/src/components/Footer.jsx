import React from 'react';

export default function Footer() {
  return (
    <footer className="border-t bg-white">
      <div className="max-w-6xl mx-auto px-4 py-8 text-sm text-slate-600 flex flex-col md:flex-row items-start md:items-center justify-between gap-3">
        <div>
          <div className="font-medium text-slate-900">VolunteerSync AI</div>
          <div>Smart Volunteer Coordination for Social Impact</div>
        </div>
        <div className="text-slate-500">Built for hackathons. Local-first MVP.</div>
      </div>
    </footer>
  );
}
