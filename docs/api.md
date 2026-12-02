# TripNova API Reference (`/api/v1`)

Base URL: `/api/v1`

- **Success envelope:** `{ "success": true, "data": ... }`
- **Error envelope:** `{ "success": false, "error": { "code": "...", "message": "...", "fields": { ... } } }`
- **Access levels:** `P` = Public, `U` = Authenticated User (Customer or Admin), `C` = Customer only, `A` = Admin only
- **Pagination defaults:** `page=1`, `limit=10` (max `50`), returning `{ items, pagination: { page, limit, total, pages } }`

## Health & Authentication

| ID | Method & Path | Access | Description | Status Codes |
| :--- | :--- | :--- | :--- | :--- |
| API 01 | `GET /api/v1/health` | P | MongoDB ping health check | `200`, `503` |
| API 02 | `POST /api/v1/auth/register` | P | Register customer (`role` forced `customer`) | `201`, `400`, `409` |
| API 03 | `POST /api/v1/auth/login` | P | Authenticate user, return `{ user, token }` | `200`, `400`, `401` |
| API 04 | `GET /api/v1/auth/me` | U | Fetch active profile excluding `passwordHash` | `200`, `401` |
| API 05 | `PATCH /api/v1/auth/me` | U | Update `name`, `phone`, `address` (`email`/`role` immutable) | `200`, `400`, `401` |
| API 06 | `PATCH /api/v1/auth/password` | U | Verify `currentPassword`, set hashed `newPassword` | `200`, `400`, `401` |

## Public Catalog

| ID | Method & Path | Access | Description | Status Codes |
| :--- | :--- | :--- | :--- | :--- |
| API 07 | `GET /api/v1/destinations` | P | Paginated active destinations (`q`, `page`, `limit`) | `200`, `400` |
| API 08 | `GET /api/v1/destinations/:id` | P | Active destination by ID | `200`, `400`, `404` |
| API 09 | `GET /api/v1/packages` | P | Active packages with active destination/vehicle (`q`, `destinationId`, `minPrice`, `maxPrice`, `days`, `page`, `limit`) | `200`, `400` |
| API 10 | `GET /api/v1/packages/:id` | P | Active package with safe destination/vehicle summary and departure `remainingSeats` (omits `driverPhone`) | `200`, `400`, `404` |

## Customer Bookings & Requests

| ID | Method & Path | Access | Description | Status Codes |
| :--- | :--- | :--- | :--- | :--- |
| API 11 | `POST /api/v1/bookings` | C | Atomic transactional checkout + demo payment (`checkoutKey` idempotent) | `201`, `200`, `400`, `401`, `403`, `404`, `409` |
| API 12 | `GET /api/v1/bookings` | C | Customer's own bookings (`status`, `page`, `limit`) | `200`, `400`, `401`, `403` |
| API 13 | `GET /api/v1/bookings/:id` | C | Own booking detail with payment & requests (`404` for foreign bookings) | `200`, `400`, `401`, `403`, `404` |
| API 14 | `POST /api/v1/bookings/:id/requests` | C | Submit `cancel` or `reschedule` request on confirmed future booking (max 1 pending) | `201`, `400`, `401`, `403`, `404`, `409` |
| API 15 | `GET /api/v1/bookings/:id/requests` | C | List requests for own booking | `200`, `400`, `401`, `403`, `404` |

## Admin Dashboard & Catalog

| ID | Method & Path | Access | Description | Status Codes |
| :--- | :--- | :--- | :--- | :--- |
| API 16 | `GET /api/v1/admin/dashboard` | A | Totals (`customerCount`, `packageCount`, `bookingCount`, `vehicleCount`, `cancelledCount`, `demoRevenuePaise`, `recentBookings`) | `200`, `401`, `403` |
| API 17 | `GET /api/v1/admin/destinations` | A | List all destinations including inactive | `200`, `401`, `403` |
| API 18 | `POST /api/v1/admin/destinations` | A | Create destination (`slug` unique) | `201`, `400`, `401`, `403`, `409` |
| API 19 | `PATCH /api/v1/admin/destinations/:id` | A | Update destination fields | `200`, `400`, `401`, `403`, `404`, `409` |
| API 20 | `DELETE /api/v1/admin/destinations/:id` | A | Soft deactivate destination (rejected if active packages exist) | `200`, `400`, `401`, `403`, `404`, `409` |
| API 21 | `GET /api/v1/admin/vehicles` | A | List all vehicles including inactive | `200`, `401`, `403` |
| API 22 | `POST /api/v1/admin/vehicles` | A | Create vehicle (`registrationNo` unique uppercase) | `201`, `400`, `401`, `403`, `409` |
| API 23 | `PATCH /api/v1/admin/vehicles/:id` | A | Update vehicle (rejects capacity below linked departures) | `200`, `400`, `401`, `403`, `404`, `409` |
| API 24 | `DELETE /api/v1/admin/vehicles/:id` | A | Soft deactivate vehicle (rejected if active packages exist) | `200`, `400`, `401`, `403`, `404`, `409` |
| API 25 | `GET /api/v1/admin/packages` | A | List all packages including inactive | `200`, `401`, `403` |
| API 26 | `GET /api/v1/admin/packages/:id` | A | Admin package detail including inactive | `200`, `400`, `401`, `403`, `404` |
| API 27 | `POST /api/v1/admin/packages` | A | Create package (server initializes `bookedSeats: 0`, checks vehicle overlap) | `201`, `400`, `401`, `403`, `404`, `409` |
| API 28 | `PATCH /api/v1/admin/packages/:id` | A | Update package metadata (excludes `departures`; locks vehicle if future bookings) | `200`, `400`, `401`, `403`, `404`, `409` |
| API 29 | `DELETE /api/v1/admin/packages/:id` | A | Soft deactivate package | `200`, `400`, `401`, `403`, `404` |
| API 30 | `POST /api/v1/admin/packages/:id/departures` | A | Add future unique departure (validates capacity & vehicle overlap) | `201`, `400`, `401`, `403`, `404`, `409` |
| API 31 | `PATCH /api/v1/admin/packages/:id/departures/:departureId` | A | Update departure capacity (`>= bookedSeats`, `<= vehicle.capacity`) | `200`, `400`, `401`, `403`, `404`, `409` |
| API 32 | `DELETE /api/v1/admin/packages/:id/departures/:departureId` | A | Delete unbooked departure (rejected if bookings reference it) | `200`, `400`, `401`, `403`, `404`, `409` |

## Admin Operations

| ID | Method & Path | Access | Description | Status Codes |
| :--- | :--- | :--- | :--- | :--- |
| API 33 | `GET /api/v1/admin/bookings` | A | List all bookings (`status`, `q`, `page`, `limit`) | `200`, `400`, `401`, `403` |
| API 34 | `GET /api/v1/admin/bookings/:id` | A | Full booking detail with payment & requests | `200`, `400`, `401`, `403`, `404` |
| API 35 | `PATCH /api/v1/admin/bookings/:id/complete` | A | Mark confirmed past booking completed (after `travelDate + days - 1`, no pending request) | `200`, `400`, `401`, `403`, `404`, `409` |
| API 36 | `GET /api/v1/admin/customers` | A | List customer-role accounts (`q`, `page`, `limit`) | `200`, `400`, `401`, `403` |
| API 37 | `GET /api/v1/admin/customers/:id` | A | Customer profile and bookings (`404` for admin IDs) | `200`, `400`, `401`, `403`, `404` |
| API 38 | `GET /api/v1/admin/requests` | A | List requests (`status` defaults `pending`, `type`, `page`, `limit`) | `200`, `400`, `401`, `403` |
| API 39 | `PATCH /api/v1/admin/requests/:id/decision` | A | Atomic transactional approve/reject (`approve` updates booking/seats/payment; `reject` leaves booking unchanged) | `200`, `400`, `401`, `403`, `404`, `409` |
