import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Card, CardBody, CardHeader, CardSubtitle, CardTitle } from '../components/ui/Card.jsx';
import Input from '../components/ui/Input.jsx';
import Button from '../components/ui/Button.jsx';
import Loader from '../components/ui/Loader.jsx';
import { createApiClient } from '../lib/api.js';
import { useAuth } from '../context/AuthContext.jsx';

export default function NgoSignupPage() {
  const [name, setName] = useState('');
  const [orgName, setOrgName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const { login } = useAuth();
  const navigate = useNavigate();

  async function onSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const api = createApiClient();
      const res = await api.post('/api/auth/signup', { name, orgName, email, password });
      login(res.data);
      navigate('/ngo/dashboard');
    } catch (err) {
      setError(err?.response?.data?.message || 'Signup failed');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="max-w-6xl mx-auto px-4 py-10">
      <div className="max-w-lg">
        <Card>
          <CardHeader>
            <CardTitle>NGO Signup</CardTitle>
            <CardSubtitle>Create an NGO/admin account for task posting</CardSubtitle>
          </CardHeader>
          <CardBody>
            <form className="grid gap-4" onSubmit={onSubmit}>
              <Input label="Admin name" value={name} onChange={(e) => setName(e.target.value)} />
              <Input label="Organization name" value={orgName} onChange={(e) => setOrgName(e.target.value)} />
              <Input label="Email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="ngo@org.com" />
              <Input label="Password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} />

              {error ? <div className="text-sm text-rose-700 bg-rose-50 border border-rose-200 rounded-lg p-3">{error}</div> : null}

              <Button type="submit" disabled={loading}>
                {loading ? <Loader label="Creating account..." /> : 'Create account'}
              </Button>

              <div className="text-sm text-slate-600">
                Already have an account?{' '}
                <Link className="font-medium text-slate-900 hover:underline" to="/ngo/login">
                  Login
                </Link>
              </div>
            </form>
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
