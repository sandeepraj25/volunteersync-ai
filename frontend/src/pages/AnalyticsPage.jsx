import React, { useEffect, useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useAuth } from '../context/AuthContext.jsx';
import { createApiClient } from '../lib/api.js';
import Badge from '../components/ui/Badge.jsx';
import Loader from '../components/ui/Loader.jsx';
import ChartCard from '../components/charts/ChartCard.jsx';
import HeatmapGrid from '../components/charts/HeatmapGrid.jsx';
import KpiCard from '../components/charts/KpiCard.jsx';
import { fmtHours, fmtNumber, fmtPercent } from '../components/charts/format.js';

const COLORS = ['#0f172a', '#2563eb', '#16a34a', '#f59e0b', '#dc2626', '#7c3aed'];

export default function AnalyticsPage() {
  const { token } = useAuth();
  const api = useMemo(() => createApiClient({ token }), [token]);

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let alive = true;
    setLoading(true);
    api
      .get('/api/analytics/advanced')
      .then((res) => {
        if (!alive) return;
        setData(res.data);
      })
      .catch((err) => {
        if (!alive) return;
        setError(err?.response?.data?.message || 'Failed to load analytics');
      })
      .finally(() => {
        if (!alive) return;
        setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [api]);

  const kpis = data?.kpis;
  const charts = data?.charts;

  return (
    <div className="max-w-6xl mx-auto px-4 py-10">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Admin Analytics</h1>
        <p className="text-slate-600">Quick insights for smarter resource allocation.</p>
      </div>

      {error ? <div className="mt-4 text-sm text-rose-700 bg-rose-50 border border-rose-200 rounded-lg p-3">{error}</div> : null}
      {loading ? (
        <div className="mt-6">
          <Loader />
        </div>
      ) : null}

      <div className="mt-6 grid md:grid-cols-3 gap-4">
        <KpiCard label="Avg match score" value={(Number(kpis?.avgMatchScore || 0)).toFixed(1)} hint="Quality of volunteer-task fit" />
        <KpiCard label="Avg assignment time" value={fmtHours(kpis?.avgAssignmentTimeHours || 0)} hint="Speed to move from apply → assigned" />
        <KpiCard label="High urgency unresolved" value={fmtNumber(kpis?.highUrgencyUnresolvedTasks || 0)} hint="Open/matched high urgency tasks" />
      </div>

      <div className="mt-6 grid lg:grid-cols-2 gap-4">
        <ChartCard title="Volunteer supply vs task demand" subtitle="Spot category gaps to plan recruitment and campaigns" bodyClassName="h-[340px]">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={charts?.supplyVsDemand || []}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="name" />
              <YAxis />
              <Tooltip />
              <Legend />
              <Bar dataKey="volunteerSupply" fill="#0f172a" radius={[8, 8, 0, 0]} />
              <Bar dataKey="taskDemand" fill="#2563eb" radius={[8, 8, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Category-wise success rate" subtitle="Which causes are being fulfilled effectively" bodyClassName="h-[340px]">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={(charts?.categorySuccessRate || []).map((x) => ({ name: x.category, value: x.successRate }))}
                dataKey="value"
                nameKey="name"
                outerRadius={110}
              >
                {(charts?.categorySuccessRate || []).map((_, i) => (
                  <Cell key={i} fill={COLORS[i % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip formatter={(v) => fmtPercent(v)} />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>

      <div className="mt-6 grid lg:grid-cols-2 gap-4">
        <ChartCard title="City-wise shortage heatmap" subtitle="Where demand exceeds supply (top 25)" bodyClassName="">
          <HeatmapGrid rows={charts?.cityWiseShortage || []} />
        </ChartCard>

        <ChartCard title="Urgency vs response time" subtitle="Average assignment time by urgency" bodyClassName="h-[340px]">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={charts?.urgencyVsResponseTime || []}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="urgency" />
              <YAxis />
              <Tooltip formatter={(v) => fmtHours(v)} />
              <Legend />
              <Line type="monotone" dataKey="avgAssignmentTimeHours" stroke="#0f172a" strokeWidth={3} dot />
            </LineChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>

      <div className="mt-6">
        <ChartCard title="High urgency tasks" subtitle="Focus area for rapid volunteer allocation" bodyClassName="">
          <div className="overflow-auto">
            <table className="min-w-full text-sm">
              <thead className="text-left text-slate-600">
                <tr>
                  <th className="py-2 pr-4">Task</th>
                  <th className="py-2 pr-4">Location</th>
                  <th className="py-2 pr-4">Category</th>
                  <th className="py-2 pr-4">Urgency</th>
                </tr>
              </thead>
              <tbody>
                {(data?.highUrgencyTasks || []).map((t) => (
                  <tr key={t._id} className="border-t">
                    <td className="py-3 pr-4 font-medium text-slate-900">{t.title}</td>
                    <td className="py-3 pr-4">{t.location}</td>
                    <td className="py-3 pr-4">
                      <Badge tone="blue">{t.category}</Badge>
                    </td>
                    <td className="py-3 pr-4">
                      <Badge tone="red">high</Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {(data?.highUrgencyTasks || []).length === 0 ? <div className="text-sm text-slate-600 py-3">No high urgency tasks.</div> : null}
          </div>
        </ChartCard>
      </div>
    </div>
  );
}
