import crypto from 'node:crypto';
import mongoose from 'mongoose';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { migrateUp } from '../scripts/migrate.js';
import { seedDatabase } from '../scripts/seed.js';
import app from '../src/app.js';
import { connectDB, disconnectDB } from '../src/config/db.js';
import { Booking, Package, Payment } from '../src/models/index.js';

const RS_DB_URI =
  process.env.TEST_RS_MONGO_URI ||
  'mongodb://127.0.0.1:27018/tripnova_stage06_test?replicaSet=rs0';

const SEED_CREDS = {
  adminEmail: 'admin.booking@tripnova.local',
  adminPassword: 'AdminPassword123!',
  customerEmail: 'customer.booking@tripnova.local',
  customerPassword: 'CustomerPassword123!',
};

describe('Stage 06 — Atomic Booking, Demo Payment, Idempotency & Concurrency', () => {
  let adminToken;
  let customerToken;
  let secondCustomerToken;

  beforeAll(async () => {
    process.env.JWT_SECRET = 'stage06-test-secret-minimum-16-chars';
    await connectDB(RS_DB_URI);
  });

  beforeEach(async () => {
    vi.restoreAllMocks();
    await mongoose.connection.db.dropDatabase();
    await migrateUp();
    await seedDatabase(SEED_CREDS);

    const [adminRes, custRes, secondCustRes] = await Promise.all([
      request(app).post('/api/v1/auth/login').send({
        email: SEED_CREDS.adminEmail,
        password: SEED_CREDS.adminPassword,
      }),
      request(app).post('/api/v1/auth/login').send({
        email: SEED_CREDS.customerEmail,
        password: SEED_CREDS.customerPassword,
      }),
      request(app).post('/api/v1/auth/register').send({
        name: 'Second Traveller',
        email: 'second.traveller@tripnova.local',
        password: 'Password123!',
        phone: '9876500002',
      }),
    ]);

    adminToken = adminRes.body.data.token;
    customerToken = custRes.body.data.token;
    secondCustomerToken = secondCustRes.body.data.token;
  });

  afterAll(async () => {
    vi.restoreAllMocks();
    await mongoose.connection.db.dropDatabase();
    await disconnectDB();
  });

  it('books two travellers atomically, verifies amount & seats, and handles idempotent replay vs conflicting payload', async () => {
    const pkg = await Package.findOne({ slug: 'manali-solang-alpine-escape' });
    const dep = pkg.departures[0];
    const checkoutKey = crypto.randomUUID();

    const payload = {
      packageId: pkg._id.toString(),
      departureId: dep._id.toString(),
      travellers: [
        { name: 'Aarav Verma', age: 29 },
        { name: 'Meera Verma', age: 27 },
      ],
      contactName: 'Aarav Verma',
      contactEmail: 'aarav@example.com',
      contactPhone: '9876543210',
      pickupPoint: pkg.pickupPoints[0],
      method: 'upi',
      checkoutKey,
    };

    const res1 = await request(app)
      .post('/api/v1/bookings')
      .set('Authorization', `Bearer ${customerToken}`)
      .send(payload);

    expect(res1.status).toBe(201);
    expect(res1.body.data.booking.bookingCode).toMatch(/^TN-/);
    expect(res1.body.data.booking.unitPricePaise).toBe(pkg.pricePaise);
    expect(res1.body.data.booking.totalPaise).toBe(pkg.pricePaise * 2);
    expect(res1.body.data.booking.status).toBe('confirmed');
    expect(res1.body.data.booking.revision).toBe(1);
    expect(res1.body.data.payment.isDemo).toBe(true);
    expect(res1.body.data.payment.status).toBe('paid');
    expect(res1.body.data.payment.reference).toMatch(/^DEMO-/);
    expect(res1.body.data.payment.amountPaise).toBe(pkg.pricePaise * 2);

    const afterBookPkg = await Package.findById(pkg._id);
    expect(afterBookPkg.departures[0].bookedSeats).toBe(2);

    // Same key + same payload => 200 idempotent replay, no duplicate seat deduction
    const replaySame = await request(app)
      .post('/api/v1/bookings')
      .set('Authorization', `Bearer ${customerToken}`)
      .send(payload);
    expect(replaySame.status).toBe(200);
    expect(replaySame.body.data.booking._id).toBe(res1.body.data.booking._id);

    const afterReplayPkg = await Package.findById(pkg._id);
    expect(afterReplayPkg.departures[0].bookedSeats).toBe(2);

    // Same key + different payload => 409 conflict
    const replayDifferent = await request(app)
      .post('/api/v1/bookings')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        ...payload,
        method: 'card',
      });
    expect(replayDifferent.status).toBe(409);

    // Foreign user reading this booking gets 404
    const foreignGet = await request(app)
      .get(`/api/v1/bookings/${res1.body.data.booking._id}`)
      .set('Authorization', `Bearer ${secondCustomerToken}`);
    expect(foreignGet.status).toBe(404);

    // Owner and admin can read full detail
    const ownerGet = await request(app)
      .get(`/api/v1/bookings/${res1.body.data.booking._id}`)
      .set('Authorization', `Bearer ${customerToken}`);
    expect(ownerGet.status).toBe(200);
    expect(ownerGet.body.data.payment.reference).toBe(res1.body.data.payment.reference);

    const adminList = await request(app)
      .get(`/api/v1/admin/bookings?q=${res1.body.data.booking.bookingCode}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(adminList.status).toBe(200);
    expect(adminList.body.data.items).toHaveLength(1);

    const adminDetail = await request(app)
      .get(`/api/v1/admin/bookings/${res1.body.data.booking._id}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(adminDetail.status).toBe(200);
    expect(adminDetail.body.data.booking.userId.passwordHash).toBeUndefined();
  });

  it('prevents overbooking on full departure and resolves concurrent last-seat race atomically', async () => {
    const pkg = await Package.findOne({ slug: 'udaipur-lake-pichola-classic' });
    // Udaipur Crysta departure has capacity 6; reserve 5 first so 1 seat remains
    pkg.departures[0].bookedSeats = 5;
    await pkg.save();
    const dep = pkg.departures[0];

    const tooMany = await request(app)
      .post('/api/v1/bookings')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        packageId: pkg._id.toString(),
        departureId: dep._id.toString(),
        travellers: [
          { name: 'Guest One', age: 25 },
          { name: 'Guest Two', age: 26 },
        ],
        contactName: 'Guest One',
        contactEmail: 'g1@example.com',
        contactPhone: '9876543210',
        pickupPoint: pkg.pickupPoints[0],
        method: 'cash',
        checkoutKey: crypto.randomUUID(),
      });
    expect(tooMany.status).toBe(409);

    // Concurrent race for the single remaining seat
    const [r1, r2] = await Promise.all([
      request(app)
        .post('/api/v1/bookings')
        .set('Authorization', `Bearer ${customerToken}`)
        .send({
          packageId: pkg._id.toString(),
          departureId: dep._id.toString(),
          travellers: [{ name: 'Racer One', age: 30 }],
          contactName: 'Racer One',
          contactEmail: 'r1@example.com',
          contactPhone: '9876543211',
          pickupPoint: pkg.pickupPoints[0],
          method: 'upi',
          checkoutKey: crypto.randomUUID(),
        }),
      request(app)
        .post('/api/v1/bookings')
        .set('Authorization', `Bearer ${secondCustomerToken}`)
        .send({
          packageId: pkg._id.toString(),
          departureId: dep._id.toString(),
          travellers: [{ name: 'Racer Two', age: 31 }],
          contactName: 'Racer Two',
          contactEmail: 'r2@example.com',
          contactPhone: '9876543212',
          pickupPoint: pkg.pickupPoints[0],
          method: 'card',
          checkoutKey: crypto.randomUUID(),
        }),
    ]);

    const statuses = [r1.status, r2.status].sort((a, b) => a - b);
    expect(statuses).toEqual([201, 409]);

    const finalPkg = await Package.findById(pkg._id);
    expect(finalPkg.departures[0].bookedSeats).toBe(6);
    expect(await Booking.countDocuments()).toBe(1);
  });

  it('rolls back reserved seats and booking document if payment creation fails inside transaction', async () => {
    const pkg = await Package.findOne({ slug: 'south-goa-turquoise-retreat' });
    const dep = pkg.departures[0];

    vi.spyOn(Payment, 'create').mockRejectedValueOnce(
      new Error('Simulated payment write failure')
    );

    const res = await request(app)
      .post('/api/v1/bookings')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        packageId: pkg._id.toString(),
        departureId: dep._id.toString(),
        travellers: [
          { name: 'Rollback Test A', age: 24 },
          { name: 'Rollback Test B', age: 26 },
        ],
        contactName: 'Rollback Test A',
        contactEmail: 'rb@example.com',
        contactPhone: '9876543210',
        pickupPoint: pkg.pickupPoints[0],
        method: 'upi',
        checkoutKey: crypto.randomUUID(),
      });

    expect(res.status).toBe(500);

    const pkgAfterFail = await Package.findById(pkg._id);
    expect(pkgAfterFail.departures[0].bookedSeats).toBe(0);
    expect(await Booking.countDocuments()).toBe(0);
    expect(await Payment.countDocuments()).toBe(0);
  });
});
