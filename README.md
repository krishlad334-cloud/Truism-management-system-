# TripNova — Tour & Travel Management System

A full-stack MERN (MongoDB, Express, React + Vite, Node.js) tour and travel portal featuring a customer website, atomic transactional booking & simulated payment slips (`jsPDF`), cancellation/reschedule request workflows, and a dedicated role-restricted admin console.

## Tech Stack
- **Frontend:** React 19, Vite 8, React Router v7, Tailwind CSS v4, Axios, jsPDF
- **Backend:** Node.js (ESM), Express 5, Mongoose 9, Zod v4, bcrypt, jsonwebtoken, CORS, dotenv
- **Testing:** Vitest + Supertest

## Prerequisites
- Node.js `v20+` (`v24.21.0` verified)
- MongoDB running as a **Replica Set** (`rs0`) or MongoDB Atlas cluster (required for multi-document transactions during checkout, migrations, and request approvals)

## 1. Environment Variables

Create `backend/.env` from `backend/.env.example`:
```env
PORT=5000
MONGO_URI=mongodb://localhost:27017/tripnova?replicaSet=rs0
JWT_SECRET=replace-with-a-long-random-secret
CLIENT_ORIGIN=http://localhost:5173
SEED_ADMIN_NAME=TripNova Admin
SEED_ADMIN_EMAIL=admin@tripnova.local
SEED_ADMIN_PASSWORD=YourAdminPassword123!
SEED_CUSTOMER_NAME=Demo Traveller
SEED_CUSTOMER_EMAIL=customer@tripnova.local
SEED_CUSTOMER_PASSWORD=YourCustomerPassword123!
```

Create `frontend/.env` from `frontend/.env.example`:
```env
VITE_API_URL=http://localhost:5000/api/v1
```

## 2. Local MongoDB Replica Set Setup

Start `mongod` with `--replSet rs0` and initiate once:
```powershell
mongod --replSet rs0 --dbpath <existing-db-directory> --bind_ip localhost
```
In `mongosh`:
```js
rs.initiate()
```

## 3. Install, Migrate, and Seed

```powershell
# Backend
cd backend
npm.cmd install
npm.cmd run migrate:status
npm.cmd run migrate:up
npm.cmd run seed

# Frontend
cd ../frontend
npm.cmd install
```

*(In Command Prompt or Git Bash you can use `npm` directly instead of `npm.cmd`.)*

## 4. Start Both Applications

```powershell
# Terminal 1 — Backend API (http://localhost:5000)
cd backend
npm.cmd run dev

# Terminal 2 — Frontend App (http://localhost:5173)
cd frontend
npm.cmd run dev
```

## 5. Verification & Build Commands

```powershell
# Backend integration & unit suite (uses isolated replica-set test DB)
cd backend
npm.cmd test

# Frontend lint & production build
cd ../frontend
npm.cmd run lint
npm.cmd run build
```

## Documentation
- [API Reference](docs/api.md) — All 39 endpoints (`/api/v1`)
- [Route Matrix & QA Checklist](docs/route-matrix.md) — All 26 frontend routes
- [Design System](docs/design-system.md) — Brand colors, logo, and animation tokens
- [Progress Checklist](docs/progress.md) — Stage 01–14 completion status

> **Academic Demo Notice:** All payment methods (`upi`, `card`, `cash`) use fictional placeholders and simulated `DEMO-` payment references only. No real payment processing or credential storage occurs.
# Truism-management-system-
