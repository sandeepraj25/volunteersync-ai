import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { createApiClient } from '../lib/api.js';
import { Card, CardBody, CardHeader, CardSubtitle, CardTitle } from '../components/ui/Card.jsx';
import Input from '../components/ui/Input.jsx';
import Select from '../components/ui/Select.jsx';
import Button from '../components/ui/Button.jsx';
import Loader from '../components/ui/Loader.jsx';

export default function TaskFormPage({ mode }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const { token } = useAuth();
  const api = useMemo(() => createApiClient({ token }), [token]);

  const [form, setForm] = useState({
    title: '',
    description: '',
    requiredSkills: '',
    location: '',
    date: '',
    urgency: 'medium',
    volunteersNeeded: 1,
    category: 'education',
    status: 'open',
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  function update(key, value) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  useEffect(() => {
    if (mode !== 'edit' || !id) return;

    let alive = true;
    setLoading(true);
    api
      .get(`/api/tasks/${id}`)
      .then((res) => {
        if (!alive) return;
        const t = res.data.task;
        setForm({
          title: t.title,
          description: t.description,
          requiredSkills: (t.requiredSkills || []).join(', '),
          location: t.location,
          date: toDateInputValue(t.date),
          urgency: t.urgency,
          volunteersNeeded: t.volunteersNeeded,
          category: t.category,
          status: t.status,
        });
      })
      .catch((err) => {
        if (!alive) return;
        setError(err?.response?.data?.message || 'Failed to load task');
      })
      .finally(() => {
        if (!alive) return;
        setLoading(false);
      });

    return () => {
      alive = false;
    };
  }, [mode, id, api]);

  async function onSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      if (mode === 'create') {
        await api.post('/api/tasks', { ...form, volunteersNeeded: Number(form.volunteersNeeded) });
      } else {
        await api.put(`/api/tasks/${id}`, { ...form, volunteersNeeded: Number(form.volunteersNeeded) });
      }
      navigate('/ngo/dashboard');
    } catch (err) {
      setError(err?.response?.data?.message || 'Save failed');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="max-w-6xl mx-auto px-4 py-10">
      <div className="max-w-3xl">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">{mode === 'create' ? 'Create Task' : 'Edit Task'}</h1>
            <p className="text-slate-600">Define needs clearly to improve match quality.</p>
          </div>
          <Link to="/ngo/dashboard">
            <Button variant="secondary">Back</Button>
          </Link>
        </div>

        <div className="mt-6">
          <Card>
            <CardHeader>
              <CardTitle>Task details</CardTitle>
              <CardSubtitle>Required skills + location + urgency are key for matching</CardSubtitle>
            </CardHeader>
            <CardBody>
              <form className="grid gap-4" onSubmit={onSubmit}>
                <Input label="Task title" value={form.title} onChange={(e) => update('title', e.target.value)} />
                <label className="block">
                  <div className="text-sm font-medium text-slate-700 mb-1">Description</div>
                  <textarea
                    className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-slate-300 min-h-28"
                    value={form.description}
                    onChange={(e) => update('description', e.target.value)}
                  />
                </label>
                <Input
                  label="Required skills (comma-separated)"
                  value={form.requiredSkills}
                  onChange={(e) => update('requiredSkills', e.target.value)}
                  hint="Example: coordination, first aid, teaching"
                />

                <div className="grid sm:grid-cols-2 gap-4">
                  <Input label="Location / City" value={form.location} onChange={(e) => update('location', e.target.value)} />
                  <Input label="Date" type="date" value={form.date} onChange={(e) => update('date', e.target.value)} />
                </div>

                <div className="grid sm:grid-cols-3 gap-4">
                  <Select label="Urgency" value={form.urgency} onChange={(e) => update('urgency', e.target.value)}>
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                  </Select>

                  <Input
                    label="Volunteers needed"
                    type="number"
                    min={1}
                    max={200}
                    value={form.volunteersNeeded}
                    onChange={(e) => update('volunteersNeeded', e.target.value)}
                  />

                  <Select label="Category" value={form.category} onChange={(e) => update('category', e.target.value)}>
                    <option value="education">Education</option>
                    <option value="health">Health</option>
                    <option value="environment">Environment</option>
                    <option value="food">Food</option>
                    <option value="disaster-relief">Disaster Relief</option>
                    <option value="community">Community</option>
                  </Select>
                </div>

                <Select label="Status" value={form.status} onChange={(e) => update('status', e.target.value)}>
                  <option value="open">Open</option>
                  <option value="matched">Matched</option>
                  <option value="assigned">Assigned</option>
                  <option value="closed">Closed</option>
                </Select>

                {error ? <div className="text-sm text-rose-700 bg-rose-50 border border-rose-200 rounded-lg p-3">{error}</div> : null}

                <Button type="submit" disabled={loading}>
                  {loading ? <Loader label="Saving..." /> : 'Save task'}
                </Button>
              </form>
            </CardBody>
          </Card>
        </div>
      </div>
    </div>
  );
}

function toDateInputValue(d) {
  const date = new Date(d);
  if (Number.isNaN(date.getTime())) return '';
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}
