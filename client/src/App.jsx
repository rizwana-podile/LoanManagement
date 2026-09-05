import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { NotificationProvider } from './context/NotificationContext';
import LoadingSpinner from './components/common/LoadingSpinner';

// Layouts
import DashboardLayout from './layouts/DashboardLayout';
import AuthLayout from './layouts/AuthLayout';

// Auth Pages
import LoginPage from './pages/auth/LoginPage';
import RegisterPage from './pages/auth/RegisterPage';

// Dashboards
import AdminDashboard from './pages/dashboards/AdminDashboard';
import CustomerDashboard from './pages/dashboards/CustomerDashboard';
import OfficerDashboard from './pages/dashboards/OfficerDashboard';
import FinanceDashboard from './pages/dashboards/FinanceDashboard';

// Features
import ApplicationWizard from './pages/applications/ApplicationWizard';
import ApplicationsListPage from './pages/applications/ApplicationsListPage';
import ApplicationDetailPage from './pages/applications/ApplicationDetailPage';
import LoansListPage from './pages/loans/LoansListPage';
import LoanDetailPage from './pages/loans/LoanDetailPage';
import PaymentsLedgerPage from './pages/payments/PaymentsLedgerPage';
import CustomersListPage from './pages/customers/CustomersListPage';
import CustomerDetailPage from './pages/customers/CustomerDetailPage';
import LoanProductsPage from './pages/settings/LoanProductsPage';
import ReportsPage from './pages/reports/ReportsPage';
import SupportDeskPage from './pages/tickets/SupportDeskPage';
import NotificationsPage from './pages/notifications/NotificationsPage';
import AuditLogsPage from './pages/settings/AuditLogsPage';
import ProfilePage from './pages/profile/ProfilePage';

// Protected Route Guard
const ProtectedRoute = ({ children }) => {
  const { isAuthenticated, loading } = useAuth();

  if (loading) {
    return <LoadingSpinner fullScreen text="Authenticating user session..." />;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return children;
};

// Dynamic Role Dashboard Dispatcher
const RoleDashboardDispatcher = () => {
  const { role } = useAuth();

  if (role === 'customer') return <CustomerDashboard />;
  if (role === 'officer') return <OfficerDashboard />;
  if (role === 'finance') return <FinanceDashboard />;
  return <AdminDashboard />;
};

function App() {
  return (
    <AuthProvider>
      <NotificationProvider>
        <BrowserRouter>
          <Routes>
            {/* Public Auth Routes */}
            <Route element={<AuthLayout />}>
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
            </Route>

            {/* Protected Workspace Routes */}
            <Route
              path="/"
              element={
                <ProtectedRoute>
                  <DashboardLayout />
                </ProtectedRoute>
              }
            >
              <Route index element={<RoleDashboardDispatcher />} />

              {/* Applications */}
              <Route path="apply" element={<ApplicationWizard />} />
              <Route path="my-applications" element={<ApplicationsListPage />} />
              <Route path="applications" element={<ApplicationsListPage />} />
              <Route path="applications/:id" element={<ApplicationDetailPage />} />

              {/* Loans */}
              <Route path="my-loans" element={<LoansListPage />} />
              <Route path="my-loans/:id" element={<LoanDetailPage />} />
              <Route path="loans" element={<LoansListPage />} />
              <Route path="loans/:id" element={<LoanDetailPage />} />

              {/* Payments & Ledger */}
              <Route path="my-payments" element={<PaymentsLedgerPage />} />
              <Route path="payments" element={<PaymentsLedgerPage />} />

              {/* Customer Directory */}
              <Route path="customers" element={<CustomersListPage />} />
              <Route path="customers/:id" element={<CustomerDetailPage />} />

              {/* Products, Reports, Support, System */}
              <Route path="loan-products" element={<LoanProductsPage />} />
              <Route path="reports" element={<ReportsPage />} />
              <Route path="support" element={<SupportDeskPage />} />
              <Route path="support/:id" element={<SupportDeskPage />} />
              <Route path="notifications" element={<NotificationsPage />} />
              <Route path="audit-logs" element={<AuditLogsPage />} />
              <Route path="settings" element={<LoanProductsPage />} />
              <Route path="profile" element={<ProfilePage />} />
            </Route>

            {/* Catch-all fallback */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </NotificationProvider>
    </AuthProvider>
  );
}

export default App;
