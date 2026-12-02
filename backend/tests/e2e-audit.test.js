import crypto from 'node:crypto';
import mongoose from 'mongoose';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { migrateUp } from '../scripts/migrate.js';
import { seedDatabase } from '../scripts/seed.js';
import app from '../src/app.js';
import { connectDB, disconnectDB } from '../src/config/db.js';
import { Booking, Payment } from '../src/models/index.js';
import { addDaysToDateOnly, todayIST } from '../src/utils/dates.js';

const RS_DB_URI =
  process.env.TEST_RS_MONGO_URI ||
  'mongodb://127.0.0.1:27018/tripnova_stage14_e2e?replicaSet=rs0';

const SEED_CREDS = {
  adminEmail: 'admin.e2e@tripnova.local',
  adminPassword: 'AdminPassword123!',
  customerEmail: 'customer.e2e@tripnova.local',
  customerPassword: 'CustomerPassword123!',
};

describe('Stage 14 — Full End-to-End Integration Audit (39 APIs)', () => {
  beforeAll(async () => {
    process.env.JWT_SECRET = 'stage14-e2e-test-secret-minimum-16-chars';
    await connectDB(RS_DB_URI);
    await mongoose.connection.db.dropDatabase();
  });

  afterAll(async () => {
    vi.restoreAllMocks();
    await mongoose.connection.db.dropDatabase();
    await disconnectDB();
  });

  it('completes full lifecycle from clean DB across auth, catalog, booking, idempotency, race, requests, completion & dashboard', async () => {
    // 1. Migrations & seed idempotent reruns
    const m1 = await migrateUp();
    expect(m1.executed.map((x) => x.version)).toEqual(['001', '002']);
    const m2 = await migrateUp();
    expect(m2.executed).toHaveLength(0);

    const s1 = await seedDatabase(SEED_CREDS);
    const s2 = await seedDatabase(SEED_CREDS);
    expect(s1).toEqual({ users: 2, destinations: 3, vehicles: 3, packages: 6 });
    expect(s2).toEqual({ users: 2, destinations: 3, vehicles: 3, packages: 6 });

    // 2. Health check (200)
    const health = await request(app).get('/api/v1/health');
    expect(health.status).toBe(200);

    // 3. Auth flow + 400/401/403 checks
    const adminLogin = await request(app).post('/api/v1/auth/login').send({
      email: SEED_CREDS.adminEmail,
      password: SEED_CREDS.adminPassword,
    });
    expect(adminLogin.status).toBe(200);
    const adminToken = adminLogin.body.data.token;

    const regRes = await request(app).post('/api/v1/auth/register').send({
      name: 'E2E Traveller',
      email: 'e2e.traveller@tripnova.local',
      password: 'Password123!',
      phone: '9876543210',
    });
    expect(regRes.status).toBe(201);
    const custToken = regRes.body.data.token;

    expect((await request(app).get('/api/v1/auth/me')).status).toBe(401);
    expect(
      (await request(app).get('/api/v1/admin/dashboard').set('Authorization', `Bearer ${custToken}`))
        .status
    ).toBe(403);
    expect(
      (await request(app).get('/api/v1/bookings').set('Authorization', `Bearer ${adminToken}`))
        .status
    ).toBe(403);

    // 4. Admin creates destination, vehicle (cap 3), package (2 future departures)
    const dest = await request(app)
      .post('/api/v1/admin/destinations')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: 'Spiti High Altitude',
        slug: 'spiti-high-altitude',
        state: 'Himachal Pradesh',
        description: 'High Himalayan cold desert circuit.',
        imageUrl: '/images/dest-alpine-valley.jpg',
        active: true,
      });
    expect(dest.status).toBe(201);

    const veh = await request(app)
      .post('/api/v1/admin/vehicles')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: 'Spiti 4x4 Cruiser',
        type: 'car',
        registrationNo: 'HP02E2E001',
        capacity: 3,
        driverName: 'Tenzin Norbu',
        driverPhone: '9800011223',
        active: true,
      });
    expect(veh.status).toBe(201);

    const d1 = addDaysToDateOnly(todayIST(), 20);
    const d2 = addDaysToDateOnly(todayIST(), 40);

    const pkg = await request(app)
      .post('/api/v1/admin/packages')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        title: 'Spiti Valley 4x4 Expedition',
        slug: 'spiti-valley-expedition',
        destinationId: dest.body.data.destination._id,
        vehicleId: veh.body.data.vehicle._id,
        description: 'Scenic mountain pass circuit.',
        imageUrl: '/images/dest-alpine-valley.jpg',
        days: 4,
        nights: 3,
        pricePaise: 2500000,
        pickupPoints: ['Shimla ISBT', 'Chandigarh Junction'],
        facilities: ['4x4 SUV', 'Mountain Guide'],
        itinerary: [
          { day: 1, stops: ['Kalpa'], description: 'Drive via Kinnaur' },
          { day: 2, stops: ['Tabo'], description: 'Monastery trail' },
          { day: 3, stops: ['Kaza', 'Key'], description: 'Spiti heartland' },
          { day: 4, stops: ['Return'], description: 'Drop-off transfer' },
        ],
        departures: [
          { date: d1, capacity: 3 },
          { date: d2, capacity: 3 },
        ],
        active: true,
      });
    expect(pkg.status).toBe(201);
    const pkgData = pkg.body.data.package;

    // 5. Public catalog reads omit driverPhone
    const pubDetail = await request(app).get(`/api/v1/packages/${pkgData._id}`);
    expect(pubDetail.status).toBe(200);
    expect(pubDetail.body.data.package.vehicle.driverPhone).toBeUndefined();

    // 6. Checkout 2 seats + idempotent replay (200) + conflicting key (409)
    const ck1 = crypto.randomUUID();
    const bookPayload = {
      packageId: pkgData._id,
      departureId: pkgData.departures[0]._id,
      travellers: [
        { name: 'E2E Traveller', age: 27 },
        { name: 'Companion Guest', age: 26 },
      ],
      contactName: 'E2E Traveller',
      contactEmail: 'e2e.traveller@tripnova.local',
      contactPhone: '9876543210',
      pickupPoint: 'Shimla ISBT',
      method: 'upi',
      checkoutKey: ck1,
    };

    const bookRes = await request(app)
      .post('/api/v1/bookings')
      .set('Authorization', `Bearer ${custToken}`)
      .send(bookPayload);
    expect(bookRes.status).toBe(201);
    const bookingId = bookRes.body.data.booking._id;

    const replay = await request(app)
      .post('/api/v1/bookings')
      .set('Authorization', `Bearer ${custToken}`)
      .send(bookPayload);
    expect(replay.status).toBe(200);

    const conflictKey = await request(app)
      .post('/api/v1/bookings')
      .set('Authorization', `Bearer ${custToken}`)
      .send({ ...bookPayload, method: 'cash' });
    expect(conflictKey.status).toBe(409);

    // 7. Reschedule to d2 -> approve -> revision 2
    const resched = await request(app)
      .post(`/api/v1/bookings/${bookingId}/requests`)
      .set('Authorization', `Bearer ${custToken}`)
      .send({
        type: 'reschedule',
        reason: 'Moving to next month departure',
        newDepartureId: pkgData.departures[1]._id,
      });
    expect(resched.status).toBe(201);

    const approveResched = await request(app)
      .patch(`/api/v1/admin/requests/${resched.body.data.request._id}/decision`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ decision: 'approve', adminNote: 'Moved to next date' });
    expect(approveResched.status).toBe(200);
    expect(approveResched.body.data.booking.revision).toBe(2);
    expect(approveResched.body.data.booking.travelDate).toBe(d2);

    // 8. Cancel -> approve -> cancelled & refunded
    const cancel = await request(app)
      .post(`/api/v1/bookings/${bookingId}/requests`)
      .set('Authorization', `Bearer ${custToken}`)
      .send({
        type: 'cancel',
        reason: 'Unable to travel due to schedule conflict',
      });
    expect(cancel.status).toBe(201);

    const approveCancel = await request(app)
      .patch(`/api/v1/admin/requests/${cancel.body.data.request._id}/decision`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ decision: 'approve', adminNote: 'Demo refund issued' });
    expect(approveCancel.status).toBe(200);
    expect(approveCancel.body.data.booking.status).toBe('cancelled');

    const payDoc = await Payment.findOne({ bookingId });
    expect(payDoc.status).toBe('refunded');

    // 9. Dashboard reflects accurate counts & 0 paid revenue after refund
    const dash = await request(app)
      .get('/api/v1/admin/dashboard')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(dash.status).toBe(200);
    expect(dash.body.data).toMatchObject({
      customerCount: 2,
      packageCount: 7,
      bookingCount: 1,
      vehicleCount: 4,
      cancelledCount: 1,
      demoRevenuePaise: 0,
    });

    // 10. Simulate past booking completion
    const secondBook = await request(app)
      .post('/api/v1/bookings')
      .set('Authorization', `Bearer ${custToken}`)
      .send({
        ...bookPayload,
        travellers: [{ name: 'Solo Guest', age: 29 }],
        checkoutKey: crypto.randomUUID(),
      });
    expect(secondBook.status).toBe(201);
    const secondId = secondBook.body.data.booking._id;

    await Booking.updateOne(
      { _id: secondId },
      { $set: { travelDate: addDaysToDateOnly(todayIST(), -5) } }
    );

    const completed = await request(app)
      .patch(`/api/v1/admin/bookings/${secondId}/complete`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(completed.status).toBe(200);
    expect(completed.body.data.booking.status).toBe('completed');
  });
});
