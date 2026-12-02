# TripNova Frontend Route Matrix (26 Routes)

Access key: `P` = Public, `C` = Customer (`RoleRoute(['customer'])`), `A` = Admin (`RoleRoute(['admin'])`)

| # | Path | Access | Component | Mapped API IDs |
| :--- | :--- | :--- | :--- | :--- |
| 1 | `/` | P | `HomePage` | API 07, 09 |
| 2 | `/destinations` | P | `DestinationsPage` | API 07 |
| 3 | `/destinations/:id` | P | `DestinationDetailPage` | API 08, 09 |
| 4 | `/packages` | P | `PackagesPage` | API 07, 09 |
| 5 | `/packages/:id` | P | `PackageDetailPage` | API 10 |
| 6 | `/about` | P | `AboutPage` | — |
| 7 | `/contact` | P | `ContactPage` | — |
| 8 | `*` | P | `NotFoundPage` | — |
| 9 | `/login` | P | `LoginPage` | API 03 |
| 10 | `/register` | P | `RegisterPage` | API 02 |
| 11 | `/account/profile` | C | `ProfilePage` | API 04, 05, 06 |
| 12 | `/account/bookings` | C | `BookingsHistoryPage` | API 12 |
| 13 | `/account/bookings/:id` | C | `BookingDetailPage` | API 13, 14, 15, 10 |
| 14 | `/checkout/:id` | C | `CheckoutPage` | API 10, 11 |
| 15 | `/booking-success/:id` | C | `BookingSuccessPage` | API 13 |
| 16 | `/admin` | A | `AdminDashboardPage` | API 16 |
| 17 | `/admin/destinations` | A | `AdminDestinationsPage` | API 17, 18, 19, 20 |
| 18 | `/admin/vehicles` | A | `AdminVehiclesPage` | API 21, 22, 23, 24 |
| 19 | `/admin/packages` | A | `AdminPackagesPage` | API 25, 29 |
| 20 | `/admin/packages/new` | A | `AdminPackageFormPage` | API 17, 21, 27 |
| 21 | `/admin/packages/:id/edit` | A | `AdminPackageFormPage` | API 17, 21, 26, 28, 30, 31, 32 |
| 22 | `/admin/bookings` | A | `AdminBookingsPage` | API 33 |
| 23 | `/admin/bookings/:id` | A | `AdminBookingDetailPage` | API 34, 35 |
| 24 | `/admin/customers` | A | `AdminCustomersPage` | API 36 |
| 25 | `/admin/customers/:id` | A | `AdminCustomerDetailPage` | API 37 |
| 26 | `/admin/requests` | A | `AdminRequestsPage` | API 38, 39 |

## Manual Frontend & Mobile QA Checklist

- [ ] **In-memory JWT & Reload:** Sign in as customer or admin; verify reload clears session and redirects protected routes back to `/login`.
- [ ] **Role Guards:** Verify customer visiting `/admin` redirects away; unauthenticated user visiting `/checkout/:id` redirects to `/login` and returns to checkout after sign-in; admin login lands on `/admin`.
- [ ] **Checkout & PDF Slip:** Book 2 travellers; verify `POST /bookings` payload sends only `method` (no card/UPI credential fields); download PDF on `/booking-success/:id` and verify `DEMO SLIP` watermark, booking code, snapshot, travellers, amount, and revision `#1`.
- [ ] **Requests Lifecycle:** Submit reschedule/cancel from `/account/bookings/:id`; confirm both buttons disable while pending; approve in `/admin/requests`; refresh `/account/bookings/:id` and verify updated travel date + revision (`#2`) or `cancelled` + `refunded` status + PDF slip `CANCELLED` banner.
- [ ] **Responsive Mobile Layout:** Verify mobile drawer in `CustomerLayout` and sidebar drawer in `AdminLayout` at `375px` viewport width without horizontal overflow on forms or tables.
