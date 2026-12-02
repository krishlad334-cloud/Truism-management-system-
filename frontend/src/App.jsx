import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { AdminLayout } from './layouts/AdminLayout';
import { CustomerLayout } from './layouts/CustomerLayout';
import { BookingDetailPage } from './pages/BookingDetailPage';
import { BookingSuccessPage } from './pages/BookingSuccessPage';
import { BookingsHistoryPage } from './pages/BookingsHistoryPage';
import { CheckoutPage } from './pages/CheckoutPage';
import { DestinationDetailPage } from './pages/DestinationDetailPage';
import { DestinationsPage } from './pages/DestinationsPage';
import { HomePage } from './pages/HomePage';
import { LoginPage } from './pages/LoginPage';
import { PackageDetailPage } from './pages/PackageDetailPage';
import { PackagesPage } from './pages/PackagesPage';
import { ProfilePage } from './pages/ProfilePage';
import { RegisterPage } from './pages/RegisterPage';
import { AboutPage, ContactPage, NotFoundPage } from './pages/StaticPages';
import { AdminBookingDetailPage } from './pages/admin/AdminBookingDetailPage';
import { AdminBookingsPage } from './pages/admin/AdminBookingsPage';
import { AdminCustomerDetailPage } from './pages/admin/AdminCustomerDetailPage';
import { AdminCustomersPage } from './pages/admin/AdminCustomersPage';
import { AdminDashboardPage } from './pages/admin/AdminDashboardPage';
import { AdminDestinationsPage } from './pages/admin/AdminDestinationsPage';
import { AdminPackageFormPage } from './pages/admin/AdminPackageFormPage';
import { AdminPackagesPage } from './pages/admin/AdminPackagesPage';
import { AdminRequestsPage } from './pages/admin/AdminRequestsPage';
import { AdminVehiclesPage } from './pages/admin/AdminVehiclesPage';
import { RoleRoute } from './routes/RouteGuards';

export function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          {/* Public & Customer Portal */}
          <Route element={<CustomerLayout />}>
            <Route path="/" element={<HomePage />} />
            <Route path="/destinations" element={<DestinationsPage />} />
            <Route path="/destinations/:id" element={<DestinationDetailPage />} />
            <Route path="/packages" element={<PackagesPage />} />
            <Route path="/packages/:id" element={<PackageDetailPage />} />
            <Route path="/about" element={<AboutPage />} />
            <Route path="/contact" element={<ContactPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />

            {/* Customer Protected Routes */}
            <Route element={<RoleRoute allowedRoles={['customer']} />}>
              <Route path="/account/profile" element={<ProfilePage />} />
              <Route path="/account/bookings" element={<BookingsHistoryPage />} />
              <Route path="/account/bookings/:id" element={<BookingDetailPage />} />
              <Route path="/checkout/:id" element={<CheckoutPage />} />
              <Route path="/booking-success/:id" element={<BookingSuccessPage />} />
            </Route>

            <Route path="*" element={<NotFoundPage />} />
          </Route>

          {/* Admin Console (Admin Role Only) */}
          <Route element={<RoleRoute allowedRoles={['admin']} />}>
            <Route path="/admin" element={<AdminLayout />}>
              <Route index element={<AdminDashboardPage />} />
              <Route path="destinations" element={<AdminDestinationsPage />} />
              <Route path="vehicles" element={<AdminVehiclesPage />} />
              <Route path="packages" element={<AdminPackagesPage />} />
              <Route path="packages/new" element={<AdminPackageFormPage />} />
              <Route path="packages/:id/edit" element={<AdminPackageFormPage />} />
              <Route path="bookings" element={<AdminBookingsPage />} />
              <Route path="bookings/:id" element={<AdminBookingDetailPage />} />
              <Route path="customers" element={<AdminCustomersPage />} />
              <Route path="customers/:id" element={<AdminCustomerDetailPage />} />
              <Route path="requests" element={<AdminRequestsPage />} />
            </Route>
          </Route>
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
