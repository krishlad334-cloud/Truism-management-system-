import crypto from 'node:crypto';
import mongoose from 'mongoose';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { migrateUp } from '../scripts/migrate.js';
import { seedDatabase } from '../scripts/seed.js';
import app from '../src/app.js';
import { connectDB, disconnectDB } from '../src/config/db.js';
import { Booking, Package, Payment, User } from '../src/models/index.js';
import { addDaysToDateOnly, todayIST } from '../src/utils/dates.js';

const RS_DB_URI =
  process.env.TEST_RS_MONGO_URI ||
  'mongodb://127.0.0.1:27018/tripnova_stage07_test?replicaSet=rs0';

const SEED_CREDS = {
  adminEmail: 'admin.stage07@tripnova.local',
  adminPassword: 'AdminPassword123!',
  customerEmail: 'customer.stage07@tripnova.local',
  customerPassword: 'CustomerPassword123!',
};

describe('Stage 07 — Requests, Completion, Customers & Admin Dashboard', () => {
  let adminToken;
  let customerToken;
  let otherCustomerToken;

  beforeAll(async () => {
    process.env.JWT_SECRET = 'stage07-test-secret-minimum-16-chars';
    await connectDB(RS_DB_URI);
  });

  beforeEach(async () => {
    await mongoose.connection.db.dropDatabase();
    await migrateUp();
    await seedDatabase(SEED_CREDS);

    const [adminRes, custRes, otherRes] = await Promise.all([
      request(app).post('/api/v1/auth/login').send({
        email: SEED_CREDS.adminEmail,
        password: SEED_CREDS.adminPassword,
      }),
      request(app).post('/api/v1/auth/login').send({
        email: SEED_CREDS.customerEmail,
        password: SEED_CREDS.customerPassword,
      }),
      request(app).post('/api/v1/auth/register').send({
        name: 'Other Guest',
        email: 'other.stage07@tripnova.local',
        password: 'Password123!',
      }),
    ]);

    adminToken = adminRes.body.data.token;
    customerToken = custRes.body.data.token;
    otherCustomerToken = otherRes.body.data.token;
  });

  afterAll(async () => {
    await mongoose.connection.db.dropDatabase();
    await disconnectDB();
  });

  it('handles reschedule approval (seat swap + revision increment), rejection without mutation, and repeated approval 409', async () => {
    const pkg = await Package.findOne({ slug: 'manali-solang-alpine-escape' });
    const dep1 = pkg.departures[0];
    const dep2 = pkg.departures[1];

    const bookRes = await request(app)
      .post('/api/v1/bookings')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        packageId: pkg._id.toString(),
        departureId: dep1._id.toString(),
        travellers: [
          { name: 'Karan Mehta', age: 29 },
          { name: 'Neha Mehta', age: 28 },
        ],
        contactName: 'Karan Mehta',
        contactEmail: 'karan@example.com',
        contactPhone: '9876543210',
        pickupPoint: pkg.pickupPoints[0],
        method: 'upi',
        checkoutKey: crypto.randomUUID(),
      });
    expect(bookRes.status).toBe(201);
    const booking = bookRes.body.data.booking;

    // Foreign user cannot create or read requests
    const foreignReq = await request(app)
      .post(`/api/v1/bookings/${booking._id}/requests`)
      .set('Authorization', `Bearer ${otherCustomerToken}`)
      .send({ type: 'cancel', reason: 'Trying foreign cancel' });
    expect(foreignReq.status).toBe(404);

    // Submit reschedule request
    const reqRes = await request(app)
      .post(`/api/v1/bookings/${booking._id}/requests`)
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        type: 'reschedule',
        reason: 'Work schedule shifted, requesting next month departure',
        newDepartureId: dep2._id.toString(),
      });
    expect(reqRes.status).toBe(201);
    const requestId = reqRes.body.data.request._id;

    // Second pending request blocked with 409
    const dupPending = await request(app)
      .post(`/api/v1/bookings/${booking._id}/requests`)
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        type: 'cancel',
        reason: 'Duplicate pending request should be rejected',
      });
    expect(dupPending.status).toBe(409);

    // Admin list defaults to pending
    const adminList = await request(app)
      .get('/api/v1/admin/requests')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(adminList.status).toBe(200);
    expect(adminList.body.data.items).toHaveLength(1);
    expect(adminList.body.data.items[0].newDepartureDate).toBe(dep2.date);

    // Approve reschedule
    const approveRes = await request(app)
      .patch(`/api/v1/admin/requests/${requestId}/decision`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ decision: 'approve', adminNote: 'Reschedule approved' });
    expect(approveRes.status).toBe(200);
    expect(approveRes.body.data.request.status).toBe('approved');
    expect(approveRes.body.data.booking.departureId).toBe(dep2._id.toString());
    expect(approveRes.body.data.booking.travelDate).toBe(dep2.date);
    expect(approveRes.body.data.booking.revision).toBe(2);
    expect(approveRes.body.data.booking.totalPaise).toBe(booking.totalPaise);

    // Verify old departure released and new departure reserved
    const afterSwapPkg = await Package.findById(pkg._id);
    expect(afterSwapPkg.departures[0].bookedSeats).toBe(0);
    expect(afterSwapPkg.departures[1].bookedSeats).toBe(2);

    // Repeated approval returns 409
    const repeatApprove = await request(app)
      .patch(`/api/v1/admin/requests/${requestId}/decision`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ decision: 'approve' });
    expect(repeatApprove.status).toBe(409);

    // Submit cancel request and reject it -> booking remains unchanged
    const cancelReqRes = await request(app)
      .post(`/api/v1/bookings/${booking._id}/requests`)
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        type: 'cancel',
        reason: 'Might need to cancel depending on flights',
      });
    expect(cancelReqRes.status).toBe(201);

    const rejectRes = await request(app)
      .patch(`/api/v1/admin/requests/${cancelReqRes.body.data.request._id}/decision`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ decision: 'reject', adminNote: 'Outside free cancel window' });
    expect(rejectRes.status).toBe(200);
    expect(rejectRes.body.data.request.status).toBe('rejected');
    expect(rejectRes.body.data.booking.status).toBe('confirmed');
    expect(rejectRes.body.data.booking.revision).toBe(2);
  });

  it('approves cancellation with demo refund, updates dashboard revenue/counts, and enforces completion rules', async () => {
    const pkg = await Package.findOne({ slug: 'south-goa-turquoise-retreat' });
    const dep1 = pkg.departures[0];
    const dep2 = pkg.departures[1];

    // Booking 1 (will be cancelled & refunded)
    const b1Res = await request(app)
      .post('/api/v1/bookings')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        packageId: pkg._id.toString(),
        departureId: dep1._id.toString(),
        travellers: [{ name: 'Guest One', age: 25 }],
        contactName: 'Guest One',
        contactEmail: 'g1@example.com',
        contactPhone: '9876543210',
        pickupPoint: pkg.pickupPoints[0],
        method: 'card',
        checkoutKey: crypto.randomUUID(),
      });
    const b1 = b1Res.body.data.booking;

    // Booking 2 (remains paid)
    const b2Res = await request(app)
      .post('/api/v1/bookings')
      .set('Authorization', `Bearer ${otherCustomerToken}`)
      .send({
        packageId: pkg._id.toString(),
        departureId: dep2._id.toString(),
        travellers: [
          { name: 'Guest Two A', age: 30 },
          { name: 'Guest Two B', age: 31 },
        ],
        contactName: 'Guest Two A',
        contactEmail: 'g2@example.com',
        contactPhone: '9876543211',
        pickupPoint: pkg.pickupPoints[0],
        method: 'upi',
        checkoutKey: crypto.randomUUID(),
      });
    const b2 = b2Res.body.data.booking;

    // Cannot complete before trip end date
    const earlyComplete = await request(app)
      .patch(`/api/v1/admin/bookings/${b2._id}/complete`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(earlyComplete.status).toBe(409);

    // Cancel and approve b1
    const cancelReq = await request(app)
      .post(`/api/v1/bookings/${b1._id}/requests`)
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ type: 'cancel', reason: 'Unable to travel this month' });
    expect(cancelReq.status).toBe(201);

    const approveCancel = await request(app)
      .patch(`/api/v1/admin/requests/${cancelReq.body.data.request._id}/decision`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ decision: 'approve', adminNote: 'Demo refund processed' });
    expect(approveCancel.status).toBe(200);
    expect(approveCancel.body.data.booking.status).toBe('cancelled');

    const refundedPayment = await Payment.findOne({ bookingId: b1._id });
    expect(refundedPayment.status).toBe('refunded');
    expect(refundedPayment.refundedAt).toBeTruthy();

    const pkgAfterCancel = await Package.findById(pkg._id);
    expect(pkgAfterCancel.departures[0].bookedSeats).toBe(0);

    // Dashboard totals exclude refunded demo payment
    const dash = await request(app)
      .get('/api/v1/admin/dashboard')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(dash.status).toBe(200);
    expect(dash.body.data).toMatchObject({
      customerCount: 2,
      packageCount: 6,
      bookingCount: 2,
      vehicleCount: 3,
      cancelledCount: 1,
      demoRevenuePaise: b2.totalPaise,
    });
    expect(dash.body.data.recentBookings).toHaveLength(2);

    // Complete b2 once trip end date has passed (no seat release)
    const pastStart = addDaysToDateOnly(todayIST(), -pkg.days);
    await Booking.updateOne({ _id: b2._id }, { $set: { travelDate: pastStart } });

    const completeRes = await request(app)
      .patch(`/api/v1/admin/bookings/${b2._id}/complete`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(completeRes.status).toBe(200);
    expect(completeRes.body.data.booking.status).toBe('completed');

    const pkgAfterComplete = await Package.findById(pkg._id);
    expect(pkgAfterComplete.departures[1].bookedSeats).toBe(2);

    // Admin customers list and detail exclude admin accounts and passwordHash
    const custList = await request(app)
      .get('/api/v1/admin/customers')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(custList.status).toBe(200);
    expect(custList.body.data.items).toHaveLength(2);
    expect(custList.body.data.items.every((u) => u.role === 'customer' && !u.passwordHash)).toBe(true);

    const adminDoc = await User.findOne({ role: 'admin' });
    const adminAsCustomer = await request(app)
      .get(`/api/v1/admin/customers/${adminDoc._id}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(adminAsCustomer.status).toBe(404);
  });
});
