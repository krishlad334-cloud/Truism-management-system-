import { Suspense, lazy } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { LoadingState } from './components/Feedback';
import { AuthProvider } from './context/AuthContext';
import { AdminLayout } from './layouts/AdminLayout';
import { CustomerLayout } from './layouts/CustomerLayout';
import { HomePage } from './pages/HomePage';
import { RoleRoute } from './routes/RouteGuards';

const DestinationsPage = lazy(() =>
  import('./pages/DestinationsPage').then((m) => ({ default: m.DestinationsPage }))
);
const DestinationDetailPage = lazy(() =>
  import('./pages/DestinationDetailPage').then((m) => ({ default: m.DestinationDetailPage }))
);
const PackagesPage = lazy(() =>
  import('./pages/PackagesPage').then((m) => ({ default: m.PackagesPage }))
);
const PackageDetailPage = lazy(() =>
  import('./pages/PackageDetailPage').then((m) => ({ default: m.PackageDetailPage }))
);
const AboutPage = lazy(() =>
  import('./pages/StaticPages').then((m) => ({ default: m.AboutPage }))
);
const ContactPage = lazy(() =>
  import('./pages/StaticPages').then((m) => ({ default: m.ContactPage }))
);
const NotFoundPage = lazy(() =>
  import('./pages/StaticPages').then((m) => ({ default: m.NotFoundPage }))
);
const LoginPage = lazy(() =>
  import('./pages/LoginPage').then((m) => ({ default: m.LoginPage }))
);
const RegisterPage = lazy(() =>
  import('./pages/RegisterPage').then((m) => ({ default: m.RegisterPage }))
);
const ProfilePage = lazy(() =>
  import('./pages/ProfilePage').then((m) => ({ default: m.ProfilePage }))
);
const BookingsHistoryPage = lazy(() =>
  import('./pages/BookingsHistoryPage').then((m) => ({ default: m.BookingsHistoryPage }))
);
const BookingDetailPage = lazy(() =>
  import('./pages/BookingDetailPage').then((m) => ({ default: m.BookingDetailPage }))
);
const CheckoutPage = lazy(() =>
  import('./pages/CheckoutPage').then((m) => ({ default: m.CheckoutPage }))
);
const BookingSuccessPage = lazy(() =>
  import('./pages/BookingSuccessPage').then((m) => ({ default: m.BookingSuccessPage }))
);

const AdminDashboardPage = lazy(() =>
  import('./pages/admin/AdminDashboardPage').then((m) => ({ default: m.AdminDashboardPage }))
);
const AdminDestinationsPage = lazy(() =>
  import('./pages/admin/AdminDestinationsPage').then((m) => ({ default: m.AdminDestinationsPage }))
);
const AdminVehiclesPage = lazy(() =>
  import('./pages/admin/AdminVehiclesPage').then((m) => ({ default: m.AdminVehiclesPage }))
);
const AdminPackagesPage = lazy(() =>
  import('./pages/admin/AdminPackagesPage').then((m) => ({ default: m.AdminPackagesPage }))
);
const AdminPackageFormPage = lazy(() =>
  import('./pages/admin/AdminPackageFormPage').then((m) => ({ default: m.AdminPackageFormPage }))
);
const AdminBookingsPage = lazy(() =>
  import('./pages/admin/AdminBookingsPage').then((m) => ({ default: m.AdminBookingsPage }))
);
const AdminBookingDetailPage = lazy(() =>
  import('./pages/admin/AdminBookingDetailPage').then((m) => ({ default: m.AdminBookingDetailPage }))
);
const AdminCustomersPage = lazy(() =>
  import('./pages/admin/AdminCustomersPage').then((m) => ({ default: m.AdminCustomersPage }))
);
const AdminCustomerDetailPage = lazy(() =>
  import('./pages/admin/AdminCustomerDetailPage').then((m) => ({ default: m.AdminCustomerDetailPage }))
);
const AdminRequestsPage = lazy(() =>
  import('./pages/admin/AdminRequestsPage').then((m) => ({ default: m.AdminRequestsPage }))
);

function PageLoaderFallback() {
  return (
    <div className="min-h-[60vh] flex items-center justify-center bg-[#FAF9F6]">
      <LoadingState label="Loading page..." />
    </div>
  );
}

export function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Suspense fallback={<PageLoaderFallback />}>
          <Routes>
            {/* Chromeless Auth Pages Only (No Navbar & Footer) */}
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />

            {/* Storefront Routes with Header Navbar & Footer */}
            <Route element={<CustomerLayout />}>
              <Route path="/" element={<HomePage />} />
              <Route path="/destinations" element={<DestinationsPage />} />
              <Route path="/destinations/:id" element={<DestinationDetailPage />} />
              <Route path="/packages" element={<PackagesPage />} />
              <Route path="/packages/:id" element={<PackageDetailPage />} />
              <Route path="/about" element={<AboutPage />} />
              <Route path="/contact" element={<ContactPage />} />

              {/* Customer Protected Storefront Routes */}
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
        </Suspense>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
