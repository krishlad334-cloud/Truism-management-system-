import mongoose from 'mongoose';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { migrateUp } from '../scripts/migrate.js';
import { seedDatabase } from '../scripts/seed.js';
import app from '../src/app.js';
import { connectDB, disconnectDB } from '../src/config/db.js';
import { Booking, Destination, Package, Vehicle } from '../src/models/index.js';
import { addDaysToDateOnly, todayIST } from '../src/utils/dates.js';

const RS_DB_URI =
  process.env.TEST_RS_MONGO_URI ||
  'mongodb://127.0.0.1:27018/tripnova_stage05_test?replicaSet=rs0';

const SEED_CREDS = {
  adminEmail: 'admin.catalog@tripnova.local',
  adminPassword: 'AdminPassword123!',
  customerEmail: 'customer.catalog@tripnova.local',
  customerPassword: 'CustomerPassword123!',
};

describe('Stage 05 — Public & Admin Catalog APIs', () => {
  let adminToken;
  let customerToken;

  beforeAll(async () => {
    process.env.JWT_SECRET = 'stage05-test-secret-minimum-16-chars';
    await connectDB(RS_DB_URI);
  });

  beforeEach(async () => {
    await mongoose.connection.db.dropDatabase();
    await migrateUp();
    await seedDatabase(SEED_CREDS);

    const [adminRes, custRes] = await Promise.all([
      request(app).post('/api/v1/auth/login').send({
        email: SEED_CREDS.adminEmail,
        password: SEED_CREDS.adminPassword,
      }),
      request(app).post('/api/v1/auth/login').send({
        email: SEED_CREDS.customerEmail,
        password: SEED_CREDS.customerPassword,
      }),
    ]);

    adminToken = adminRes.body.data.token;
    customerToken = custRes.body.data.token;
  });

  afterAll(async () => {
    await mongoose.connection.db.dropDatabase();
    await disconnectDB();
  });

  it('forbids customer access (403) on admin catalog routes', async () => {
    const res = await request(app)
      .get('/api/v1/admin/destinations')
      .set('Authorization', `Bearer ${customerToken}`);
    expect(res.status).toBe(403);

    const postRes = await request(app)
      .post('/api/v1/admin/vehicles')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({});
    expect(postRes.status).toBe(403);
  });

  it('creates catalog via admin, lists public packages without driverPhone, and handles regex search safely', async () => {
    const destRes = await request(app)
      .post('/api/v1/admin/destinations')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: 'Coorg Coffee Hills',
        slug: 'coorg-coffee-hills',
        state: 'Karnataka',
        description: 'Misty coffee estates and waterfalls.',
        imageUrl: '/images/dest-alpine-valley.jpg',
        active: true,
      });
    expect(destRes.status).toBe(201);
    const destId = destRes.body.data.destination._id;

    const vehRes = await request(app)
      .post('/api/v1/admin/vehicles')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: 'Coorg Cruiser Tempo',
        type: 'tempo',
        registrationNo: 'ka01tn9999',
        capacity: 12,
        driverName: 'Vikram Gowda',
        driverPhone: '9800008888',
        active: true,
      });
    expect(vehRes.status).toBe(201);
    expect(vehRes.body.data.vehicle.registrationNo).toBe('KA01TN9999');
    const vehicleId = vehRes.body.data.vehicle._id;

    const depDate = addDaysToDateOnly(todayIST(), 75);
    const pkgRes = await request(app)
      .post('/api/v1/admin/packages')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        title: 'Coorg Waterfall Explorer',
        slug: 'coorg-waterfall-explorer',
        destinationId: destId,
        vehicleId,
        description: 'Three-day misty estate trail.',
        imageUrl: '/images/dest-alpine-valley.jpg',
        days: 3,
        nights: 2,
        pricePaise: 999900,
        pickupPoints: ['Bengaluru Majestic', 'Mysuru Bus Stand'],
        facilities: ['AC Tempo', 'Estate Walk'],
        itinerary: [
          { day: 1, stops: ['Abbey Falls'], description: 'Arrival and falls visit' },
          { day: 2, stops: ['Raja Seat'], description: 'Coffee tour and sunset' },
          { day: 3, stops: ['Dubare'], description: 'Return transfer' },
        ],
        departures: [{ date: depDate, capacity: 10 }],
        active: true,
      });
    expect(pkgRes.status).toBe(201);
    const pkgId = pkgRes.body.data.package._id;

    const publicList = await request(app).get(`/api/v1/packages?destinationId=${destId}`);
    expect(publicList.status).toBe(200);
    expect(publicList.body.data.items).toHaveLength(1);
    expect(publicList.body.data.items[0].vehicle.driverPhone).toBeUndefined();

    const publicDetail = await request(app).get(`/api/v1/packages/${pkgId}`);
    expect(publicDetail.status).toBe(200);
    expect(publicDetail.body.data.package.departures[0].remainingSeats).toBe(10);
    expect(publicDetail.body.data.package.vehicle.driverPhone).toBeUndefined();

    // Escapes regex metacharacters cleanly
    const regexSearch = await request(app).get('/api/v1/packages?q=Coorg[[(');
    expect(regexSearch.status).toBe(200);
    expect(regexSearch.body.data.items).toHaveLength(0);
  });

  it('rejects invalid vehicle capacity, duplicate departure, vehicle date overlap, and active reference deactivation', async () => {
    const pkg = await Package.findOne({ slug: 'manali-solang-alpine-escape' });
    const veh = await Vehicle.findById(pkg.vehicleId);
    const dest = await Destination.findById(pkg.destinationId);

    // Reject departure capacity above vehicle capacity
    const tooBig = await request(app)
      .post(`/api/v1/admin/packages/${pkg._id}/departures`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        date: addDaysToDateOnly(todayIST(), 90),
        capacity: veh.capacity + 5,
      });
    expect(tooBig.status).toBe(400);

    // Reject duplicate departure date
    const dupDep = await request(app)
      .post(`/api/v1/admin/packages/${pkg._id}/departures`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        date: pkg.departures[0].date,
        capacity: 10,
      });
    expect(dupDep.status).toBe(409);

    // Reject overlapping date on same vehicle
    const overlapDep = await request(app)
      .post(`/api/v1/admin/packages/${pkg._id}/departures`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        date: addDaysToDateOnly(pkg.departures[0].date, 1),
        capacity: 10,
      });
    expect(overlapDep.status).toBe(409);

    // Reject lowering vehicle capacity below linked departure capacity
    const shrinkVeh = await request(app)
      .patch(`/api/v1/admin/vehicles/${veh._id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ capacity: 5 });
    expect(shrinkVeh.status).toBe(409);

    // Reject deactivating referenced destination/vehicle
    const delDest = await request(app)
      .delete(`/api/v1/admin/destinations/${dest._id}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(delDest.status).toBe(409);

    const delVeh = await request(app)
      .delete(`/api/v1/admin/vehicles/${veh._id}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(delVeh.status).toBe(409);

    // Allow deactivating unused destination
    const unusedDest = await request(app)
      .post('/api/v1/admin/destinations')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: 'Unused Spot',
        slug: 'unused-spot',
        state: 'Sikkim',
        description: 'To be deactivated',
        imageUrl: '/images/dest-alpine-valley.jpg',
      });
    const delUnused = await request(app)
      .delete(`/api/v1/admin/destinations/${unusedDest.body.data.destination._id}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(delUnused.status).toBe(200);
    expect(delUnused.body.data.destination.active).toBe(false);

    const getInactivePublic = await request(app).get(
      `/api/v1/destinations/${unusedDest.body.data.destination._id}`
    );
    expect(getInactivePublic.status).toBe(404);
  });

  it('enforces departure mutations, bookedSeats protection, and vehicle change lock when future bookings exist', async () => {
    const pkg = await Package.findOne({ slug: 'manali-solang-alpine-escape' });
    const dep = pkg.departures[0];
    pkg.departures[0].bookedSeats = 4;
    await pkg.save();

    // Reject lowering departure capacity below bookedSeats
    const badCap = await request(app)
      .patch(`/api/v1/admin/packages/${pkg._id}/departures/${dep._id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ capacity: 3 });
    expect(badCap.status).toBe(409);

    // Reject mutating date via departure PATCH
    const badDateEdit = await request(app)
      .patch(`/api/v1/admin/packages/${pkg._id}/departures/${dep._id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ capacity: 20, date: addDaysToDateOnly(todayIST(), 100) });
    expect(badDateEdit.status).toBe(400);

    // Reject deleting departure with existing booking & lock vehicle change
    await Booking.create({
      bookingCode: 'TN-LOCK01',
      userId: new mongoose.Types.ObjectId(),
      packageId: pkg._id,
      departureId: dep._id,
      travelDate: dep.date,
      travellers: [{ name: 'Test Guest', age: 29 }],
      contactName: 'Test Guest',
      contactEmail: 'guest@example.com',
      contactPhone: '9876543210',
      pickupPoint: pkg.pickupPoints[0],
      unitPricePaise: pkg.pricePaise,
      totalPaise: pkg.pricePaise,
      packageSnapshot: {
        title: pkg.title,
        destinationName: 'Manali Alpine Valley',
        vehicleName: 'Himalayan Volvo Coach',
        days: pkg.days,
        nights: pkg.nights,
      },
      status: 'confirmed',
      checkoutKey: 'lock-test-key',
    });

    const delDep = await request(app)
      .delete(`/api/v1/admin/packages/${pkg._id}/departures/${dep._id}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(delDep.status).toBe(409);

    const otherVehicle = await Vehicle.findOne({ registrationNo: 'GA03TN2002' });
    const lockVeh = await request(app)
      .patch(`/api/v1/admin/packages/${pkg._id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ vehicleId: otherVehicle._id.toString() });
    expect(lockVeh.status).toBe(409);
  });
});
