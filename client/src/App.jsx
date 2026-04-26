import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider, useAuth } from './context/AuthContext';
import { Layout } from './components/Layout';

// Pages
import { Login } from './pages/public/Login';
import { Register } from './pages/public/Register';
import { Scoreboard } from './pages/public/Scoreboard';

import { ParticipantDashboard, ChallengesList, TeamProfile } from './pages/dashboard/DashboardPages';

import { AdminDashboard, AdminChallenges, AdminTeams, AdminSubmissions, AdminAlerts } from './pages/admin/AdminPages';
import { AdminParticipants } from './pages/admin/AdminParticipants';

const ProtectedRoute = ({ children, allowedRoles }) => {
  const { role } = useAuth();
  if (!role) return <Navigate to="/login" />;
  if (!allowedRoles.includes(role)) return <Navigate to={role === 'participant' ? '/dashboard' : '/admin'} />;
  return children;
};

const AppRoutes = () => {
  const { role } = useAuth();

  return (
    <Routes>
      <Route path="/" element={<Navigate to={role ? (role === 'participant' ? '/dashboard' : '/admin') : '/login'} />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/scoreboard" element={<Scoreboard />} />

      {/* Internal Routing with Layout */}
      <Route element={<Layout />}>
        {/* Participant Routes */}
        <Route path="/dashboard" element={<ProtectedRoute allowedRoles={['participant']}><ParticipantDashboard /></ProtectedRoute>} />
        <Route path="/dashboard/challenges" element={<ProtectedRoute allowedRoles={['participant']}><ChallengesList /></ProtectedRoute>} />
        <Route path="/dashboard/team" element={<ProtectedRoute allowedRoles={['participant']}><TeamProfile /></ProtectedRoute>} />

        {/* Admin Routes */}
        <Route path="/admin" element={<ProtectedRoute allowedRoles={['admin', 'superadmin']}><AdminDashboard /></ProtectedRoute>} />
        <Route path="/admin/challenges" element={<ProtectedRoute allowedRoles={['admin', 'superadmin']}><AdminChallenges /></ProtectedRoute>} />
        <Route path="/admin/teams" element={<ProtectedRoute allowedRoles={['admin', 'superadmin']}><AdminTeams /></ProtectedRoute>} />
        <Route path="/admin/participants" element={<ProtectedRoute allowedRoles={['admin', 'superadmin']}><AdminParticipants /></ProtectedRoute>} />
        <Route path="/admin/submissions" element={<ProtectedRoute allowedRoles={['admin', 'superadmin']}><AdminSubmissions /></ProtectedRoute>} />
        <Route path="/admin/suspicious" element={<ProtectedRoute allowedRoles={['admin', 'superadmin']}><AdminAlerts /></ProtectedRoute>} />
      </Route>
      
      <Route path="*" element={<Navigate to="/" />} />
    </Routes>
  );
};

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Toaster position="top-right" toastOptions={{ duration: 4000 }} />
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  );
}
