import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { createApiClient } from '../lib/api.js';
import { Card, CardBody, CardHeader, CardSubtitle, CardTitle } from '../components/ui/Card.jsx';
import Select from '../components/ui/Select.jsx';
import Button from '../components/ui/Button.jsx';
import Badge from '../components/ui/Badge.jsx';
import Loader from '../components/ui/Loader.jsx';

function toneForScore(score) {
  if (score >= 80) return 'green';
  if (score >= 60) return 'blue';
  if (score >= 40) return 'yellow';
  return 'slate';
}

function priorityTone(label) {
  if (label === 'Critical') return 'red';
  if (label === 'High') return 'yellow';
  return 'slate';
}

export default function VolunteerDashboardPage() {
  const [params, setParams] = useSearchParams();
  const volunteerIdFromUrl = params.get('volunteerId') || '';

  const [volunteers, setVolunteers] = useState([]);
  const [selectedVolunteerId, setSelectedVolunteerId] = useState(volunteerIdFromUrl);

  const [profile, setProfile] = useState(null);
  const [recommendations, setRecommendations] = useState([]);
  const [applied, setApplied] = useState([]);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const api = useMemo(() => createApiClient(), []);

  useEffect(() => {
    let alive = true;
    api
      .get('/api/volunteers')
      .then((res) => {
        if (!alive) return;
        setVolunteers(res.data);
        if (!selectedVolunteerId && res.data?.[0]?._id) {
          setSelectedVolunteerId(res.data[0]._id);
          setParams({ volunteerId: res.data[0]._id });
        }
      })
      .catch(() => {
        if (!alive) return;
        setError('Failed to load volunteers');
      });
    return () => {
      alive = false;
    };
  }, [api]);

  useEffect(() => {
    if (!selectedVolunteerId) return;

    let alive = true;
    setLoading(true);
    setError('');

    Promise.all([
      api.get(`/api/volunteers/${selectedVolunteerId}`),
      api.get(`/api/volunteers/${selectedVolunteerId}/recommendations?limit=8`),
      api.get(`/api/applications/by-volunteer/${selectedVolunteerId}`),
    ])
      .then(([profileRes, recRes, appRes]) => {
        if (!alive) return;
        setProfile(profileRes.data.volunteer);
        setRecommendations(recRes.data);
        setApplied(appRes.data);
      })
      .catch((err) => {
        if (!alive) return;
        setError(err?.response?.data?.message || 'Failed to load dashboard');
      })
      .finally(() => {
        if (!alive) return;
        setLoading(false);
      });

    return () => {
      alive = false;
    };
  }, [api, selectedVolunteerId]);

  async function applyToTask(taskId) {
    if (!selectedVolunteerId) return;
    try {
      await api.post('/api/applications', { taskId, volunteerId: selectedVolunteerId });
      const appRes = await api.get(`/api/applications/by-volunteer/${selectedVolunteerId}`);
      setApplied(appRes.data);
    } catch (err) {
      setError(err?.response?.data?.message || 'Failed to apply');
    }
  }

  const appliedTaskIds = useMemo(() => new Set((applied || []).map((a) => a.task?._id)), [applied]);

  const sortedRecommendations = useMemo(() => {
    const items = [...(recommendations || [])];
    items.sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      const bp = b.task?.priorityScore || 0;
      const ap = a.task?.priorityScore || 0;
      return bp - ap;
    });
    return items;
  }, [recommendations]);

  return (
    <div className="max-w-6xl mx-auto px-4 py-10">
      <div className="flex items-start justify-between gap-4 flex-col md:flex-row">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Volunteer Dashboard</h1>
          <p className="text-slate-600">View your profile, recommended tasks, and applications.</p>
        </div>

        <div className="w-full md:w-96">
          <Select
            label="Select a volunteer (demo-friendly)"
            value={selectedVolunteerId}
            onChange={(e) => {
              setSelectedVolunteerId(e.target.value);
              setParams({ volunteerId: e.target.value });
              localStorage.setItem('vs_volunteer_id', e.target.value);
            }}
          >
            {volunteers.map((v) => (
              <option key={v._id} value={v._id}>
                {v.fullName} - {v.city}
              </option>
            ))}
          </Select>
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
            <CardTitle>Profile</CardTitle>
            <CardSubtitle>Your skills & preferences</CardSubtitle>
          </CardHeader>
          <CardBody>
            {profile ? (
              <div className="grid gap-3 text-sm">
                <div>
                  <div className="text-slate-500">Name</div>
                  <div className="font-medium text-slate-900">{profile.fullName}</div>
                </div>
                <div>
                  <div className="text-slate-500">Email</div>
                  <div className="font-medium text-slate-900">{profile.email}</div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <div className="text-slate-500">City</div>
                    <div className="font-medium text-slate-900">{profile.city}</div>
                  </div>
                  <div>
                    <div className="text-slate-500">Availability</div>
                    <div className="font-medium text-slate-900">{profile.availability}</div>
                  </div>
                </div>
                <div>
                  <div className="text-slate-500">Preferred cause</div>
                  <div className="font-medium text-slate-900">{profile.preferredCause}</div>
                </div>
                <div>
                  <div className="text-slate-500 mb-1">Skills</div>
                  <div className="flex flex-wrap gap-2">
                    {(profile.skills || []).map((s) => (
                      <Badge key={s} tone="slate">
                        {s}
                      </Badge>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <div className="text-sm text-slate-600">Select a volunteer to view profile.</div>
            )}
          </CardBody>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Recommended Tasks</CardTitle>
            <CardSubtitle>Top matches based on skills, location, availability, and cause</CardSubtitle>
          </CardHeader>
          <CardBody>
            <div className="grid md:grid-cols-2 gap-3">
              {sortedRecommendations.map((r) => (
                <div key={r.task._id} className="p-4 rounded-2xl border bg-white">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="font-semibold text-slate-900">{r.task.title}</div>
                      <div className="text-sm text-slate-600 line-clamp-2">{r.task.description}</div>
                    </div>
                    <Badge tone={toneForScore(r.score)}>{r.score}/100</Badge>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2 text-xs">
                    <Badge tone={priorityTone(r.task.priorityLabel)}>{r.task.priorityLabel || 'Normal'}</Badge>
                    <Badge tone="blue">{r.task.category}</Badge>
                    <Badge tone={r.task.urgency === 'high' ? 'red' : r.task.urgency === 'medium' ? 'yellow' : 'slate'}>
                      {r.task.urgency}
                    </Badge>
                    <Badge tone="slate">{r.task.location}</Badge>
                  </div>
                  <div className="mt-3 text-xs text-slate-500">
                    Skills overlap: {(r.breakdown?.overlapSkills || []).join(', ') || '—'}
                  </div>
                  <div className="mt-4">
                    {appliedTaskIds.has(r.task._id) ? (
                      <Button variant="secondary" className="w-full" disabled>
                        Applied
                      </Button>
                    ) : (
                      <Button className="w-full" onClick={() => applyToTask(r.task._id)}>
                        Apply
                      </Button>
                    )}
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
            <CardTitle>Applied Tasks</CardTitle>
            <CardSubtitle>Status labels like Pending / Matched / Assigned</CardSubtitle>
          </CardHeader>
          <CardBody>
            <div className="overflow-auto">
              <table className="min-w-full text-sm">
                <thead className="text-left text-slate-600">
                  <tr>
                    <th className="py-2 pr-4">Task</th>
                    <th className="py-2 pr-4">City</th>
                    <th className="py-2 pr-4">Category</th>
                    <th className="py-2 pr-4">Status</th>
                    <th className="py-2 pr-4">Score</th>
                  </tr>
                </thead>
                <tbody>
                  {applied.map((a) => (
                    <tr key={a._id} className="border-t">
                      <td className="py-3 pr-4 font-medium text-slate-900">{a.task?.title}</td>
                      <td className="py-3 pr-4">{a.task?.location}</td>
                      <td className="py-3 pr-4">{a.task?.category}</td>
                      <td className="py-3 pr-4">
                        <Badge tone={a.status === 'assigned' ? 'green' : a.status === 'matched' ? 'blue' : 'slate'}>
                          {a.status}
                        </Badge>
                      </td>
                      <td className="py-3 pr-4">{a.matchScore}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {applied.length === 0 ? <div className="text-sm text-slate-600 py-3">No applications yet.</div> : null}
            </div>
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
