import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Card, CardBody, CardHeader, CardSubtitle, CardTitle } from '../components/ui/Card.jsx';
import Input from '../components/ui/Input.jsx';
import Button from '../components/ui/Button.jsx';
import Loader from '../components/ui/Loader.jsx';
import { createApiClient } from '../lib/api.js';
import { useAuth } from '../context/AuthContext.jsx';

export default function NgoLoginPage() {
  const [email, setEmail] = useState('ngo@demo.com');
  const [password, setPassword] = useState('password123');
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
      const res = await api.post('/api/auth/login', { email, password });
      login(res.data);
      navigate('/ngo/dashboard');
    } catch (err) {
      setError(err?.response?.data?.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="max-w-6xl mx-auto px-4 py-10">
      <div className="max-w-lg">
        <Card>
          <CardHeader>
            <CardTitle>NGO Login</CardTitle>
            <CardSubtitle>Access your task dashboard and recommendations</CardSubtitle>
          </CardHeader>
          <CardBody>
            <form className="grid gap-4" onSubmit={onSubmit}>
              <Input label="Email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="ngo@org.com" />
              <Input label="Password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} />

              {error ? <div className="text-sm text-rose-700 bg-rose-50 border border-rose-200 rounded-lg p-3">{error}</div> : null}

              <Button type="submit" disabled={loading}>
                {loading ? <Loader label="Signing in..." /> : 'Login'}
              </Button>

              <div className="text-sm text-slate-600">
                Don’t have an account?{' '}
                <Link className="font-medium text-slate-900 hover:underline" to="/ngo/signup">
                  Sign up
                </Link>
              </div>
            </form>
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
