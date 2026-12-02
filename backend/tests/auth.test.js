import mongoose from 'mongoose';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { migrateUp } from '../scripts/migrate.js';
import { seedDatabase } from '../scripts/seed.js';
import app from '../src/app.js';
import { connectDB, disconnectDB } from '../src/config/db.js';
import { authenticate, requireRole } from '../src/middleware/auth.js';
import { User } from '../src/models/index.js';

const RS_DB_URI =
  process.env.TEST_RS_MONGO_URI ||
  'mongodb://127.0.0.1:27018/tripnova_stage04_test?replicaSet=rs0';

const SEED_CREDS = {
  adminEmail: 'admin.auth@tripnova.local',
  adminPassword: 'AdminPassword123!',
  customerEmail: 'customer.auth@tripnova.local',
  customerPassword: 'CustomerPassword123!',
};

describe('Stage 04 — Authentication and Role Middleware', () => {
  beforeAll(async () => {
    process.env.JWT_SECRET = 'stage04-test-secret-minimum-16-chars';
    await connectDB(RS_DB_URI);
  });

  beforeEach(async () => {
    await mongoose.connection.db.dropDatabase();
    await migrateUp();
    await seedDatabase(SEED_CREDS);
  });

  afterAll(async () => {
    await mongoose.connection.db.dropDatabase();
    await disconnectDB();
  });

  it('registers customer (201), forces customer role, and never exposes passwordHash', async () => {
    const res = await request(app).post('/api/v1/auth/register').send({
      name: 'Priya Nair',
      email: 'Priya.Nair@Example.com',
      password: 'Password123!',
      phone: '9876543210',
    });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.token).toBeTypeOf('string');
    expect(res.body.data.user.email).toBe('priya.nair@example.com');
    expect(res.body.data.user.role).toBe('customer');
    expect(res.body.data.user.passwordHash).toBeUndefined();
  });

  it('rejects role injection, unknown fields, short passwords, and duplicate email', async () => {
    const roleInject = await request(app).post('/api/v1/auth/register').send({
      name: 'Attacker',
      email: 'attacker@example.com',
      password: 'Password123!',
      role: 'admin',
    });
    expect(roleInject.status).toBe(400);

    const shortPw = await request(app).post('/api/v1/auth/register').send({
      name: 'Short Pw',
      email: 'short@example.com',
      password: '1234567',
    });
    expect(shortPw.status).toBe(400);

    const dupEmail = await request(app).post('/api/v1/auth/register').send({
      name: 'Duplicate',
      email: SEED_CREDS.customerEmail,
      password: 'Password123!',
    });
    expect(dupEmail.status).toBe(409);
    expect(dupEmail.body.error.code).toBe('CONFLICT');
  });

  it('authenticates seeded customer and admin, rejects wrong password or inactive user with 401', async () => {
    const adminRes = await request(app).post('/api/v1/auth/login').send({
      email: SEED_CREDS.adminEmail,
      password: SEED_CREDS.adminPassword,
    });
    expect(adminRes.status).toBe(200);
    expect(adminRes.body.data.user.role).toBe('admin');
    expect(adminRes.body.data.user.passwordHash).toBeUndefined();
    expect(adminRes.body.data.token).toBeTypeOf('string');

    const badPw = await request(app).post('/api/v1/auth/login').send({
      email: SEED_CREDS.customerEmail,
      password: 'WrongPassword999!',
    });
    expect(badPw.status).toBe(401);

    await User.updateOne({ email: SEED_CREDS.customerEmail }, { $set: { active: false } });
    const inactiveRes = await request(app).post('/api/v1/auth/login').send({
      email: SEED_CREDS.customerEmail,
      password: SEED_CREDS.customerPassword,
    });
    expect(inactiveRes.status).toBe(401);
  });

  it('requires valid token on /auth/me, updates whitelisted profile fields, and rejects immutable email/role', async () => {
    const unauth = await request(app).get('/api/v1/auth/me');
    expect(unauth.status).toBe(401);

    const login = await request(app).post('/api/v1/auth/login').send({
      email: SEED_CREDS.customerEmail,
      password: SEED_CREDS.customerPassword,
    });
    const token = login.body.data.token;

    const meRes = await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${token}`);
    expect(meRes.status).toBe(200);
    expect(meRes.body.data.token).toBeUndefined();
    expect(meRes.body.data.user.passwordHash).toBeUndefined();
    expect(meRes.body.data.user.email).toBe(SEED_CREDS.customerEmail);

    const badUpdate = await request(app)
      .patch('/api/v1/auth/me')
      .set('Authorization', `Bearer ${token}`)
      .send({ email: 'changed@example.com', role: 'admin' });
    expect(badUpdate.status).toBe(400);

    const updateRes = await request(app)
      .patch('/api/v1/auth/me')
      .set('Authorization', `Bearer ${token}`)
      .send({
        name: 'Demo Updated Traveller',
        phone: '9876543219',
        address: '42 MG Road, Bengaluru',
      });
    expect(updateRes.status).toBe(200);
    expect(updateRes.body.data.user.name).toBe('Demo Updated Traveller');
    expect(updateRes.body.data.user.phone).toBe('9876543219');
    expect(updateRes.body.data.user.address).toBe('42 MG Road, Bengaluru');
    expect(updateRes.body.data.token).toBeUndefined();
  });

  it('changes password after verifying currentPassword and invalidates old password', async () => {
    const login = await request(app).post('/api/v1/auth/login').send({
      email: SEED_CREDS.customerEmail,
      password: SEED_CREDS.customerPassword,
    });
    const token = login.body.data.token;

    const wrongOld = await request(app)
      .patch('/api/v1/auth/password')
      .set('Authorization', `Bearer ${token}`)
      .send({
        currentPassword: 'WrongCurrentPassword!',
        newPassword: 'NewStrongPassword123!',
      });
    expect(wrongOld.status).toBe(400);

    const changeRes = await request(app)
      .patch('/api/v1/auth/password')
      .set('Authorization', `Bearer ${token}`)
      .send({
        currentPassword: SEED_CREDS.customerPassword,
        newPassword: 'NewStrongPassword123!',
      });
    expect(changeRes.status).toBe(200);
    expect(changeRes.body.data.message).toMatch(/updated/i);

    const oldLogin = await request(app).post('/api/v1/auth/login').send({
      email: SEED_CREDS.customerEmail,
      password: SEED_CREDS.customerPassword,
    });
    expect(oldLogin.status).toBe(401);

    const newLogin = await request(app).post('/api/v1/auth/login').send({
      email: SEED_CREDS.customerEmail,
      password: 'NewStrongPassword123!',
    });
    expect(newLogin.status).toBe(200);
  });

  it('enforces requireRole middleware (403 for customer on admin role)', async () => {
    const customerLogin = await request(app).post('/api/v1/auth/login').send({
      email: SEED_CREDS.customerEmail,
      password: SEED_CREDS.customerPassword,
    });
    const reqMock = {
      headers: { authorization: `Bearer ${customerLogin.body.data.token}` },
    };

    await new Promise((resolve) => {
      authenticate(reqMock, {}, (err) => {
        expect(err).toBeUndefined();
        requireRole('admin')(reqMock, {}, (roleErr) => {
          expect(roleErr?.statusCode).toBe(403);
          resolve();
        });
      });
    });
  });
});
