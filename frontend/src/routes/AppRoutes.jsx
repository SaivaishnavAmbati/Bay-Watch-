import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import AuthPage from '../pages/auth/AuthPage';
import Dashboard from '../pages/dashboard/Dashboard';
import ReconciliationView from '../pages/reconciliation/ReconciliationView';
import ReportsPage from '../pages/reports/ReportsPage';
import AdminLogs from '../pages/admin/AdminLogs';
import AdminOfficers from '../pages/admin/AdminOfficers';
import Header from '../components/common/Header';
import Sidebar from '../components/common/Sidebar';

// Protected Route Guard
const ProtectedRoute = ({ children, allowedRoles }) => {
  const { isLoggedIn, user } = useAuth();

  if (!isLoggedIn) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user?.role)) {
    return <Navigate to="/dashboard" replace />;
  }

  return (
    <div className="app-container">
      <Sidebar />
      <div style={{ flexGrow: 1, display: 'flex', flexDirection: 'column' }}>
        <Header />
        <main className="main-content">
          {children}
        </main>
      </div>
    </div>
  );
};

// Public Route Guard (Redirects to dashboard if already logged in)
const PublicRoute = ({ children }) => {
  const { isLoggedIn } = useAuth();

  if (isLoggedIn) {
    return <Navigate to="/dashboard" replace />;
  }

  return children;
};

const AppRoutes = () => {
  return (
    <Routes>
      {/* Public Auth Routes */}
      <Route
        path="/login"
        element={
          <PublicRoute>
            <AuthPage mode="LOGIN" />
          </PublicRoute>
        }
      />
      <Route
        path="/register"
        element={
          <PublicRoute>
            <AuthPage mode="REGISTER" />
          </PublicRoute>
        }
      />

      {/* Protected Shared Routes */}
      <Route
        path="/dashboard"
        element={
          <ProtectedRoute>
            <Dashboard />
          </ProtectedRoute>
        }
      />
      <Route
        path="/reconciliation/matched"
        element={
          <ProtectedRoute>
            <ReconciliationView type="MATCHED" />
          </ProtectedRoute>
        }
      />
      <Route
        path="/reconciliation/amount-mismatch"
        element={
          <ProtectedRoute>
            <ReconciliationView type="AMOUNT_MISMATCH" />
          </ProtectedRoute>
        }
      />
      <Route
        path="/reconciliation/status-mismatch"
        element={
          <ProtectedRoute>
            <ReconciliationView type="STATUS_MISMATCH" />
          </ProtectedRoute>
        }
      />
      <Route
        path="/reconciliation/missing-gateway"
        element={
          <ProtectedRoute>
            <ReconciliationView type="MISSING_IN_GATEWAY" />
          </ProtectedRoute>
        }
      />
      <Route
        path="/reports"
        element={
          <ProtectedRoute>
            <ReportsPage />
          </ProtectedRoute>
        }
      />

      {/* Protected Admin Only Routes */}
      <Route
        path="/admin/logs"
        element={
          <ProtectedRoute allowedRoles={['ADMIN']}>
            <AdminLogs />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/officers"
        element={
          <ProtectedRoute allowedRoles={['ADMIN']}>
            <AdminOfficers />
          </ProtectedRoute>
        }
      />

      {/* Fallback Redirection */}
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
};

export default AppRoutes;
