import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './hooks/useAuth';
import ProtectedRoute from './components/ProtectedRoute';

import HomePage from './pages/HomePage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import ForgotPasswordPage from './pages/ForgotPasswordPage';
import CentresPage from './pages/CentresPage';
import TrackPickupPage from './pages/TrackPickupPage';
import AiIdentifierPage from './pages/AiIdentifierPage';

import UserDashboardPage from './pages/user/UserDashboardPage';
import BookPickupPage from './pages/user/BookPickupPage';
import MyBookingsPage from './pages/user/MyBookingsPage';
import RewardsPage from './pages/user/RewardsPage';
import ProfilePage from './pages/user/ProfilePage';
import SupportPage from './pages/user/SupportPage';
import DropoffBookingPage from './pages/user/DropoffBookingPage';
import CentreStaffDashboardPage from './pages/staff/CentreStaffDashboardPage';

import PartnerDashboardPage from './pages/partner/PartnerDashboardPage';
import AdminDashboardPage from './pages/admin/AdminDashboardPage';

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          {/* Public Routes */}
          <Route path="/" element={<HomePage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />

          {/* Authenticated Shared Feature Routes */}
          <Route
            path="/centres"
            element={
              <ProtectedRoute allowedRoles={['user', 'admin', 'partner']}>
                <CentresPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/track"
            element={
              <ProtectedRoute allowedRoles={['user', 'admin', 'partner']}>
                <TrackPickupPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/ai-identifier"
            element={
              <ProtectedRoute allowedRoles={['user', 'admin', 'partner', 'centre_staff']}>
                <AiIdentifierPage />
              </ProtectedRoute>
            }
          />

          {/* User Routes */}
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute allowedRoles={['user']}>
                <UserDashboardPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/book-pickup"
            element={
              <ProtectedRoute allowedRoles={['user']}>
                <BookPickupPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/dropoff"
            element={
              <ProtectedRoute allowedRoles={['user']}>
                <DropoffBookingPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/bookings"
            element={
              <ProtectedRoute allowedRoles={['user']}>
                <MyBookingsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/rewards"
            element={
              <ProtectedRoute allowedRoles={['user']}>
                <RewardsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/support"
            element={
              <ProtectedRoute allowedRoles={['user']}>
                <SupportPage />
              </ProtectedRoute>
            }
          />

          {/* Shared Authenticated Profile */}
          <Route
            path="/profile"
            element={
              <ProtectedRoute allowedRoles={['user', 'admin', 'partner', 'centre_staff']}>
                <ProfilePage />
              </ProtectedRoute>
            }
          />

          {/* Recycling Partner / Pickup Agent Route */}
          <Route
            path="/partner"
            element={
              <ProtectedRoute allowedRoles={['partner']}>
                <PartnerDashboardPage />
              </ProtectedRoute>
            }
          />

          <Route
            path="/staff"
            element={
              <ProtectedRoute allowedRoles={['centre_staff']}>
                <CentreStaffDashboardPage />
              </ProtectedRoute>
            }
          />

          {/* Admin Route */}
          <Route
            path="/admin"
            element={
              <ProtectedRoute allowedRoles={['admin']}>
                <AdminDashboardPage />
              </ProtectedRoute>
            }
          />

          {/* Fallback */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
