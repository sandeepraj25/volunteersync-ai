import React from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useSocket } from '../hooks/useSocket.js';
import { useRealtimeEvents } from '../hooks/useRealtimeEvents.js';

function NavItem({ to, children }) {
  return (
    <NavLink
      to={to}
      className={({ isActive }) =>
        `px-3 py-2 rounded-lg text-sm font-medium ${
          isActive ? 'bg-slate-900 text-white' : 'text-slate-700 hover:bg-slate-100'
        }`
      }
    >
      {children}
    </NavLink>
  );
}

export default function Navbar() {
  const { token, user, logout } = useAuth();
  const navigate = useNavigate();

  const volunteerId = localStorage.getItem('vs_volunteer_id') || '';
  const { socket } = useSocket({ token, volunteerId, enabled: true });
  const { unreadCount, clear } = useRealtimeEvents({ socket });

  return (
    <header className="border-b bg-white/80 backdrop-blur sticky top-0 z-50">
      <div className="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between gap-3">
        <Link to="/" className="flex items-center gap-2">
          <div className="w-9 h-9 rounded-xl bg-slate-900 text-white flex items-center justify-center font-bold">VS</div>
          <div className="leading-tight">
            <div className="font-semibold">VolunteerSync AI</div>
            <div className="text-xs text-slate-500">Smart Volunteer Coordination</div>
          </div>
        </Link>

        <nav className="hidden md:flex items-center gap-2">
          <NavItem to="/">Home</NavItem>
          <NavItem to="/volunteer/register">Volunteer Registration</NavItem>
          <NavItem to="/volunteer/dashboard">Volunteer Dashboard</NavItem>
          <NavItem to="/ngo/dashboard">NGO Dashboard</NavItem>
          <NavItem to="/ngo/analytics">Analytics</NavItem>
        </nav>

        <div className="flex items-center gap-2">
          <button
            className="relative px-3 py-2 rounded-lg text-sm hover:bg-slate-100"
            onClick={() => {
              if (unreadCount) {
                alert('Real-time events received. Open dashboards to see updates.');
              }
              clear();
            }}
          >
            Notifications
            {unreadCount ? (
              <span className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-rose-600 text-white text-xs flex items-center justify-center">
                {Math.min(9, unreadCount)}
              </span>
            ) : null}
          </button>
          {token ? (
            <>
              <div className="hidden sm:block text-sm text-slate-600">{user?.orgName || user?.name}</div>
              <button
                className="px-3 py-2 rounded-lg bg-slate-900 text-white text-sm hover:bg-slate-800"
                onClick={() => {
                  logout();
                  navigate('/');
                }}
              >
                Logout
              </button>
            </>
          ) : (
            <>
              <Link className="px-3 py-2 rounded-lg text-sm hover:bg-slate-100" to="/ngo/login">
                NGO Login
              </Link>
              <Link className="px-3 py-2 rounded-lg bg-slate-900 text-white text-sm hover:bg-slate-800" to="/ngo/signup">
                NGO Signup
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
