import React, { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Download } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { createApiClient } from '../lib/api.js';
import { Card, CardBody, CardHeader, CardSubtitle, CardTitle } from '../components/ui/Card.jsx';
import Button from '../components/ui/Button.jsx';
import Badge from '../components/ui/Badge.jsx';
import Loader from '../components/ui/Loader.jsx';

function toneForScore(score) {
  if (score >= 80) return 'green';
  if (score >= 60) return 'blue';
  if (score >= 40) return 'yellow';
  return 'slate';
}

export default function TaskDetailsPage() {
  const { id } = useParams();
  const { token } = useAuth();
  const api = useMemo(() => createApiClient({ token }), [token]);

  const [task, setTask] = useState(null);
  const [applications, setApplications] = useState([]);
  const [recommendations, setRecommendations] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function load() {
    setLoading(true);
    setError('');
    try {
      const [detailsRes, recRes] = await Promise.all([
        api.get(`/api/tasks/${id}`),
        api.get(`/api/tasks/${id}/recommendations?limit=8`),
      ]);
      setTask(detailsRes.data.task);
      setApplications(detailsRes.data.applications || []);
      setRecommendations(recRes.data || []);
    } catch (err) {
      setError(err?.response?.data?.message || 'Failed to load task');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, [id]);

  async function setAppStatus(appId, status) {
    try {
      await api.put(`/api/applications/${appId}/status`, { status });
      await load();
    } catch (err) {
      setError(err?.response?.data?.message || 'Update failed');
    }
  }

  function exportMatchesCsv() {
    const rows = recommendations.map((r) => ({
      volunteerName: r.volunteer.fullName,
      volunteerEmail: r.volunteer.email,
      city: r.volunteer.city,
      availability: r.volunteer.availability,
      preferredCause: r.volunteer.preferredCause,
      skills: (r.volunteer.skills || []).join('|'),
      matchScore: r.score,
      overlapSkills: (r.breakdown?.overlapSkills || []).join('|'),
    }));

    const header = Object.keys(rows[0] || { volunteerName: '' });
    const csv = [header.join(','), ...rows.map((r) => header.map((h) => JSON.stringify(r[h] ?? '')).join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `matches_${id}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="max-w-6xl mx-auto px-4 py-10">
      <div className="flex items-start justify-between gap-3 flex-col md:flex-row">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Task Details</h1>
          <p className="text-slate-600">See applications and recommended volunteers for this task.</p>
        </div>
        <div className="flex items-center gap-2">
          <Link to="/ngo/dashboard">
            <Button variant="secondary">Back</Button>
          </Link>
          <Button variant="secondary" className="gap-2" onClick={exportMatchesCsv} disabled={recommendations.length === 0}>
            <Download className="w-4 h-4" />
            Export Matches
          </Button>
        </div>
      </div>

      {error ? <div className="mt-4 text-sm text-rose-700 bg-rose-50 border border-rose-200 rounded-lg p-3">{error}</div> : null}
      {loading ? (
        <div className="mt-6">
          <Loader />
        </div>
      ) : null}

      <div className="mt-6 grid lg:grid-cols-3 gap-4">
        <Card className="lg:col-span-1">
          <CardHeader>
            <CardTitle>{task?.title || '—'}</CardTitle>
            <CardSubtitle>{task?.description || '—'}</CardSubtitle>
          </CardHeader>
          <CardBody>
            {task ? (
              <div className="text-sm grid gap-3">
                <div className="flex flex-wrap gap-2">
                  <Badge tone="blue">{task.category}</Badge>
                  <Badge tone={task.urgency === 'high' ? 'red' : task.urgency === 'medium' ? 'yellow' : 'slate'}>
                    {task.urgency}
                  </Badge>
                  <Badge tone="slate">{task.location}</Badge>
                  <Badge tone={task.status === 'assigned' ? 'green' : task.status === 'matched' ? 'blue' : 'slate'}>
                    {task.status}
                  </Badge>
                </div>
                <div>
                  <div className="text-slate-500">Date</div>
                  <div className="font-medium text-slate-900">{new Date(task.date).toLocaleDateString()}</div>
                </div>
                <div>
                  <div className="text-slate-500 mb-1">Required skills</div>
                  <div className="flex flex-wrap gap-2">
                    {(task.requiredSkills || []).map((s) => (
                      <Badge key={s} tone="slate">
                        {s}
                      </Badge>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <div className="text-sm text-slate-600">No task selected.</div>
            )}
          </CardBody>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Recommended Volunteers</CardTitle>
            <CardSubtitle>Auto-matching score out of 100</CardSubtitle>
          </CardHeader>
          <CardBody>
            <div className="grid md:grid-cols-2 gap-3">
              {recommendations.map((r) => (
                <div key={r.volunteer._id} className="p-4 rounded-2xl border bg-white">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="font-semibold text-slate-900">{r.volunteer.fullName}</div>
                      <div className="text-sm text-slate-600">{r.volunteer.city} • {r.volunteer.availability}</div>
                      <div className="mt-1 text-xs text-slate-500">Cause: {r.volunteer.preferredCause}</div>
                    </div>
                    <Badge tone={toneForScore(r.score)}>{r.score}/100</Badge>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {(r.volunteer.skills || []).slice(0, 6).map((s) => (
                      <Badge key={s} tone="slate">
                        {s}
                      </Badge>
                    ))}
                  </div>
                  <div className="mt-3 text-xs text-slate-500">Overlap: {(r.breakdown?.overlapSkills || []).join(', ') || '—'}</div>
                  <div className="mt-4">
                    <Button variant="secondary" className="w-full" onClick={() => alert('Email invitation placeholder UI.')}
                    >
                      Send Invite
                    </Button>
                  </div>
                </div>
              ))}
            </div>
            {recommendations.length === 0 ? <div className="text-sm text-slate-600">No recommendations yet.</div> : null}
          </CardBody>
        </Card>
      </div>

      <div className="mt-6">
        <Card>
          <CardHeader>
            <CardTitle>Applications</CardTitle>
            <CardSubtitle>Update status: Pending → Matched → Assigned</CardSubtitle>
          </CardHeader>
          <CardBody>
            <div className="overflow-auto">
              <table className="min-w-full text-sm">
                <thead className="text-left text-slate-600">
                  <tr>
                    <th className="py-2 pr-4">Volunteer</th>
                    <th className="py-2 pr-4">City</th>
                    <th className="py-2 pr-4">Status</th>
                    <th className="py-2 pr-4">Score</th>
                    <th className="py-2 pr-4">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {applications.map((a) => (
                    <tr key={a._id} className="border-t">
                      <td className="py-3 pr-4 font-medium text-slate-900">{a.volunteer?.fullName}</td>
                      <td className="py-3 pr-4">{a.volunteer?.city}</td>
                      <td className="py-3 pr-4">
                        <Badge tone={a.status === 'assigned' ? 'green' : a.status === 'matched' ? 'blue' : 'slate'}>
                          {a.status}
                        </Badge>
                      </td>
                      <td className="py-3 pr-4">{a.matchScore}</td>
                      <td className="py-3 pr-4">
                        <div className="flex flex-wrap gap-2">
                          <Button size="sm" variant="secondary" onClick={() => setAppStatus(a._id, 'matched')}>
                            Mark Matched
                          </Button>
                          <Button size="sm" onClick={() => setAppStatus(a._id, 'assigned')}>
                            Assign
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {applications.length === 0 ? <div className="text-sm text-slate-600 py-3">No applications yet.</div> : null}
            </div>
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
