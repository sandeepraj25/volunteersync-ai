import React from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import Layout from './components/Layout.jsx';

import HomePage from './pages/HomePage.jsx';
import VolunteerRegisterPage from './pages/VolunteerRegisterPage.jsx';
import VolunteerDashboardPage from './pages/VolunteerDashboardPage.jsx';
import NgoLoginPage from './pages/NgoLoginPage.jsx';
import NgoSignupPage from './pages/NgoSignupPage.jsx';
import NgoDashboardPage from './pages/NgoDashboardPage.jsx';
import TaskFormPage from './pages/TaskFormPage.jsx';
import TaskDetailsPage from './pages/TaskDetailsPage.jsx';
import AnalyticsPage from './pages/AnalyticsPage.jsx';

import { AuthProvider, useAuth } from './context/AuthContext.jsx';

function ProtectedNgoRoute({ children }) {
  const { token } = useAuth();
  if (!token) return <Navigate to="/ngo/login" replace />;
  return children;
}

export default function App() {
  return (
    <AuthProvider>
      <Routes>
        <Route element={<Layout />}>
          <Route path="/" element={<HomePage />} />
          <Route path="/volunteer/register" element={<VolunteerRegisterPage />} />
          <Route path="/volunteer/dashboard" element={<VolunteerDashboardPage />} />

          <Route path="/ngo/login" element={<NgoLoginPage />} />
          <Route path="/ngo/signup" element={<NgoSignupPage />} />

          <Route
            path="/ngo/dashboard"
            element={
              <ProtectedNgoRoute>
                <NgoDashboardPage />
              </ProtectedNgoRoute>
            }
          />
          <Route
            path="/ngo/tasks/new"
            element={
              <ProtectedNgoRoute>
                <TaskFormPage mode="create" />
              </ProtectedNgoRoute>
            }
          />
          <Route
            path="/ngo/tasks/:id/edit"
            element={
              <ProtectedNgoRoute>
                <TaskFormPage mode="edit" />
              </ProtectedNgoRoute>
            }
          />
          <Route
            path="/ngo/tasks/:id"
            element={
              <ProtectedNgoRoute>
                <TaskDetailsPage />
              </ProtectedNgoRoute>
            }
          />
          <Route
            path="/ngo/analytics"
            element={
              <ProtectedNgoRoute>
                <AnalyticsPage />
              </ProtectedNgoRoute>
            }
          />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </AuthProvider>
  );
}
