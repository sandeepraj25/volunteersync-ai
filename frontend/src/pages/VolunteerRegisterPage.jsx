import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, CardBody, CardHeader, CardSubtitle, CardTitle } from '../components/ui/Card.jsx';
import Input from '../components/ui/Input.jsx';
import Select from '../components/ui/Select.jsx';
import Button from '../components/ui/Button.jsx';
import Loader from '../components/ui/Loader.jsx';
import { createApiClient } from '../lib/api.js';

const CAUSES = [
  { value: 'education', label: 'Education' },
  { value: 'health', label: 'Health' },
  { value: 'environment', label: 'Environment' },
  { value: 'food', label: 'Food Distribution' },
  { value: 'disaster-relief', label: 'Disaster Relief' },
  { value: 'community', label: 'Community Support' },
];

export default function VolunteerRegisterPage() {
  const navigate = useNavigate();

  const [form, setForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    city: '',
    skills: '',
    availability: 'weekends',
    preferredCause: 'education',
  });

  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [serverError, setServerError] = useState('');

  const skillHint = useMemo(() => 'Example: teaching, coordination, first aid', []);

  function update(key, value) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  function validate() {
    const e = {};
    if (!form.fullName.trim()) e.fullName = 'Full name is required';
    if (!form.email.includes('@')) e.email = 'Valid email is required';
    if (String(form.phone).trim().length < 7) e.phone = 'Valid phone is required';
    if (!form.city.trim()) e.city = 'City is required';
    if (!String(form.skills).trim()) e.skills = 'Enter at least 1 skill';
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  async function onSubmit(e) {
    e.preventDefault();
    setServerError('');
    if (!validate()) return;

    setLoading(true);
    try {
      const api = createApiClient();
      const res = await api.post('/api/volunteers', {
        ...form,
        skills: form.skills,
      });

      localStorage.setItem('vs_volunteer_id', res.data._id);

      navigate(`/volunteer/dashboard?volunteerId=${res.data._id}`);
    } catch (err) {
      setServerError(err?.response?.data?.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="max-w-6xl mx-auto px-4 py-10">
      <div className="grid md:grid-cols-2 gap-6 items-start">
        <Card>
          <CardHeader>
            <CardTitle>Volunteer Registration</CardTitle>
            <CardSubtitle>Tell us your skills and availability so we can recommend the right tasks.</CardSubtitle>
          </CardHeader>
          <CardBody>
            <form className="grid gap-4" onSubmit={onSubmit}>
              <Input label="Full name" value={form.fullName} onChange={(e) => update('fullName', e.target.value)} error={errors.fullName} />
              <Input label="Email" value={form.email} onChange={(e) => update('email', e.target.value)} error={errors.email} />
              <Input label="Phone" value={form.phone} onChange={(e) => update('phone', e.target.value)} error={errors.phone} />
              <Input label="City / Location" value={form.city} onChange={(e) => update('city', e.target.value)} error={errors.city} />
              <Input label="Skills (comma-separated)" value={form.skills} onChange={(e) => update('skills', e.target.value)} hint={skillHint} error={errors.skills} />

              <div className="grid sm:grid-cols-2 gap-4">
                <Select label="Availability" value={form.availability} onChange={(e) => update('availability', e.target.value)}>
                  <option value="weekdays">Weekdays</option>
                  <option value="weekends">Weekends</option>
                  <option value="full-time">Full-time</option>
                  <option value="part-time">Part-time</option>
                </Select>

                <Select label="Preferred cause" value={form.preferredCause} onChange={(e) => update('preferredCause', e.target.value)}>
                  {CAUSES.map((c) => (
                    <option key={c.value} value={c.value}>
                      {c.label}
                    </option>
                  ))}
                </Select>
              </div>

              {serverError ? (
                <div className="text-sm text-rose-700 bg-rose-50 border border-rose-200 rounded-lg p-3">{serverError}</div>
              ) : null}

              <Button type="submit" disabled={loading}>
                {loading ? <Loader label="Saving..." /> : 'Register'}
              </Button>
            </form>
          </CardBody>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>What happens next?</CardTitle>
            <CardSubtitle>Simple matching score out of 100</CardSubtitle>
          </CardHeader>
          <CardBody className="text-sm text-slate-700 grid gap-2">
            <div className="p-3 rounded-xl bg-slate-50 border">Skills match: 50 points</div>
            <div className="p-3 rounded-xl bg-slate-50 border">Location match: 20 points</div>
            <div className="p-3 rounded-xl bg-slate-50 border">Availability match: 20 points</div>
            <div className="p-3 rounded-xl bg-slate-50 border">Cause/category match: 10 points</div>
            <div className="pt-2 text-slate-600">
              Your dashboard will show top recommended tasks and allow you to apply with one click.
            </div>
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
