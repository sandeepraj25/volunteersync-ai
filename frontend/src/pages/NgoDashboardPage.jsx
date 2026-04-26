import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell, Download, Plus, Search } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { createApiClient } from '../lib/api.js';
import { Card, CardBody, CardHeader, CardSubtitle, CardTitle } from '../components/ui/Card.jsx';
import Input from '../components/ui/Input.jsx';
import Select from '../components/ui/Select.jsx';
import Button from '../components/ui/Button.jsx';
import Badge from '../components/ui/Badge.jsx';
import Loader from '../components/ui/Loader.jsx';

function urgencyTone(u) {
  if (u === 'high') return 'red';
  if (u === 'medium') return 'yellow';
  return 'slate';
}

function priorityTone(label) {
  if (label === 'Critical') return 'red';
  if (label === 'High') return 'yellow';
  return 'slate';
}

export default function NgoDashboardPage() {
  const { token } = useAuth();
  const api = useMemo(() => createApiClient({ token }), [token]);

  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const [q, setQ] = useState('');
  const [urgency, setUrgency] = useState('');
  const [category, setCategory] = useState('');

  async function load() {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/api/tasks/mine');
      setTasks(res.data);
    } catch (err) {
      setError(err?.response?.data?.message || 'Failed to load tasks');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function removeTask(id) {
    if (!confirm('Delete this task?')) return;
    try {
      await api.delete(`/api/tasks/${id}`);
      await load();
    } catch (err) {
      setError(err?.response?.data?.message || 'Delete failed');
    }
  }

  const filtered = tasks.filter((t) => {
    const matchesQ = q
      ? String(t.title).toLowerCase().includes(q.toLowerCase()) ||
        String(t.description).toLowerCase().includes(q.toLowerCase()) ||
        (t.requiredSkills || []).some((s) => String(s).toLowerCase().includes(q.toLowerCase()))
      : true;
    const matchesUrgency = urgency ? t.urgency === urgency : true;
    const matchesCategory = category ? t.category === category : true;
    return matchesQ && matchesUrgency && matchesCategory;
  });

  const notificationCount = Math.min(9, tasks.filter((t) => t.urgency === 'high').length);

  function exportTasksCsv() {
    const rows = filtered.map((t) => ({
      title: t.title,
      category: t.category,
      urgency: t.urgency,
      location: t.location,
      date: new Date(t.date).toISOString(),
      volunteersNeeded: t.volunteersNeeded,
      status: t.status,
      requiredSkills: (t.requiredSkills || []).join('|'),
    }));

    const header = Object.keys(rows[0] || { title: '' });
    const csv = [header.join(','), ...rows.map((r) => header.map((h) => JSON.stringify(r[h] ?? '')).join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'volunteersync_tasks.csv';
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="max-w-6xl mx-auto px-4 py-10">
      <div className="flex items-start justify-between gap-4 flex-col md:flex-row">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">NGO Dashboard</h1>
          <p className="text-slate-600">Create tasks, view recommendations, and manage volunteer coordination.</p>
        </div>

        <div className="flex items-center gap-2">
          <div className="relative">
            <Button variant="secondary" className="gap-2" onClick={() => alert('Email invitations placeholder UI.')}>
              <Bell className="w-4 h-4" />
              Notifications
            </Button>
            {notificationCount ? (
              <span className="absolute -top-2 -right-2 w-6 h-6 rounded-full bg-rose-600 text-white text-xs flex items-center justify-center">
                {notificationCount}
              </span>
            ) : null}
          </div>

          <Button variant="secondary" className="gap-2" onClick={exportTasksCsv} disabled={filtered.length === 0}>
            <Download className="w-4 h-4" />
            Export
          </Button>

          <Link to="/ngo/tasks/new">
            <Button className="gap-2">
              <Plus className="w-4 h-4" />
              New Task
            </Button>
          </Link>
        </div>
      </div>

      {error ? <div className="mt-4 text-sm text-rose-700 bg-rose-50 border border-rose-200 rounded-lg p-3">{error}</div> : null}

      <div className="mt-6 grid gap-4">
        <Card>
          <CardHeader>
            <CardTitle>Search & filters</CardTitle>
            <CardSubtitle>Hackathon-friendly browsing for tasks</CardSubtitle>
          </CardHeader>
          <CardBody>
            <div className="grid md:grid-cols-3 gap-4">
              <Input label="Search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="title, skills, description" />
              <Select label="Urgency" value={urgency} onChange={(e) => setUrgency(e.target.value)}>
                <option value="">All</option>
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </Select>
              <Select label="Category" value={category} onChange={(e) => setCategory(e.target.value)}>
                <option value="">All</option>
                <option value="education">Education</option>
                <option value="health">Health</option>
                <option value="environment">Environment</option>
                <option value="food">Food</option>
                <option value="disaster-relief">Disaster Relief</option>
                <option value="community">Community</option>
              </Select>
            </div>
          </CardBody>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>My Tasks</CardTitle>
            <CardSubtitle>Open tasks + status labels</CardSubtitle>
          </CardHeader>
          <CardBody>
            {loading ? <Loader /> : null}
            <div className="overflow-auto">
              <table className="min-w-full text-sm">
                <thead className="text-left text-slate-600">
                  <tr>
                    <th className="py-2 pr-4">Task</th>
                    <th className="py-2 pr-4">Priority</th>
                    <th className="py-2 pr-4">Category</th>
                    <th className="py-2 pr-4">Urgency</th>
                    <th className="py-2 pr-4">Location</th>
                    <th className="py-2 pr-4">Status</th>
                    <th className="py-2 pr-4">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((t) => (
                    <tr key={t._id} className="border-t">
                      <td className="py-3 pr-4">
                        <div className="font-medium text-slate-900">{t.title}</div>
                        <div className="text-xs text-slate-500">Needed: {t.volunteersNeeded} | Skills: {(t.requiredSkills || []).slice(0, 4).join(', ')}</div>
                      </td>
                      <td className="py-3 pr-4">
                        <div className="flex flex-col gap-1">
                          <Badge tone={priorityTone(t.priorityLabel)}>{t.priorityLabel || 'Normal'}</Badge>
                          <div className="text-xs text-slate-500">Score: {Math.round(t.priorityScore || 0)}</div>
                        </div>
                      </td>
                      <td className="py-3 pr-4">
                        <Badge tone="blue">{t.category}</Badge>
                      </td>
                      <td className="py-3 pr-4">
                        <Badge tone={urgencyTone(t.urgency)}>{t.urgency}</Badge>
                      </td>
                      <td className="py-3 pr-4">{t.location}</td>
                      <td className="py-3 pr-4">
                        <Badge tone={t.status === 'open' ? 'slate' : t.status === 'matched' ? 'blue' : t.status === 'assigned' ? 'green' : 'slate'}>
                          {t.status}
                        </Badge>
                      </td>
                      <td className="py-3 pr-4">
                        <div className="flex flex-wrap gap-2">
                          <Link to={`/ngo/tasks/${t._id}`}>
                            <Button variant="secondary" size="sm">
                              View
                            </Button>
                          </Link>
                          <Link to={`/ngo/tasks/${t._id}/edit`}>
                            <Button variant="ghost" size="sm">
                              Edit
                            </Button>
                          </Link>
                          <Button variant="danger" size="sm" onClick={() => removeTask(t._id)}>
                            Delete
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {filtered.length === 0 && !loading ? <div className="text-sm text-slate-600 py-3">No tasks found.</div> : null}
            </div>
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
