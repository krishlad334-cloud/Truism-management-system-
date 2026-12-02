import mongoose from 'mongoose';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import {
  getMigrationStatus,
  migrateDown,
  migrateUp,
} from '../scripts/migrate.js';
import { MIGRATION_002_MARKER } from '../scripts/migrations/002-add-revision.js';
import { seedDatabase } from '../scripts/seed.js';
import { connectDB, disconnectDB } from '../src/config/db.js';
import { Booking, Destination, Package, User, Vehicle } from '../src/models/index.js';

const RS_DB_URI =
  process.env.TEST_RS_MONGO_URI ||
  'mongodb://127.0.0.1:27018/tripnova_stage03_test?replicaSet=rs0';

const SEED_CREDS = {
  adminEmail: 'admin.stage03@tripnova.local',
  adminPassword: 'AdminPassword123!',
  customerEmail: 'customer.stage03@tripnova.local',
  customerPassword: 'CustomerPassword123!',
};

describe('Stage 03 — Migrations and Idempotent Seed', () => {
  beforeAll(async () => {
    await connectDB(RS_DB_URI);
  });

  beforeEach(async () => {
    await mongoose.connection.db.dropDatabase();
  });

  afterAll(async () => {
    await mongoose.connection.db.dropDatabase();
    await disconnectDB();
  });

  it('runs migrate:status -> migrate:up -> migrate:status -> seed twice with no duplicates and preserves bookedSeats/passwords', async () => {
    const initialStatus = await getMigrationStatus();
    expect(initialStatus.applied).toHaveLength(0);
    expect(initialStatus.pending.map((m) => m.version)).toEqual(['001', '002']);

    const upResult = await migrateUp();
    expect(upResult.executed.map((m) => m.version)).toEqual(['001', '002']);

    const afterUpStatus = await getMigrationStatus();
    expect(afterUpStatus.applied.map((m) => m.version)).toEqual(['001', '002']);
    expect(afterUpStatus.pending).toHaveLength(0);

    const firstSeed = await seedDatabase(SEED_CREDS);
    expect(firstSeed).toEqual({
      users: 2,
      destinations: 3,
      vehicles: 3,
      packages: 6,
    });
    expect(await Booking.countDocuments()).toBe(0);

    const seededUser = await User.findOne({ email: SEED_CREDS.customerEmail }).select('+passwordHash');
    const originalHash = seededUser.passwordHash;

    const firstPkg = await Package.findOne({});
    firstPkg.departures[0].bookedSeats = 3;
    await firstPkg.save();

    const secondSeed = await seedDatabase({
      ...SEED_CREDS,
      customerPassword: 'DifferentPassword999!',
    });
    expect(secondSeed).toEqual({
      users: 2,
      destinations: 3,
      vehicles: 3,
      packages: 6,
    });

    const userAfterReseed = await User.findOne({ email: SEED_CREDS.customerEmail }).select('+passwordHash');
    expect(userAfterReseed.passwordHash).toBe(originalHash);

    const pkgAfterReseed = await Package.findById(firstPkg._id);
    expect(pkgAfterReseed.departures[0].bookedSeats).toBe(3);

    // Refuses 001 rollback when business collections are non-empty
    await migrateDown(); // rolls back 002
    await expect(migrateDown()).rejects.toThrow(/Refusing rollback 001-initial/);
  });

  it('backfills missing booking revision in 002-up, preserves marker, safely rolls back untouched tagged docs, and refuses when tagged revision changed', async () => {
    await migrateUp();
    await migrateDown(); // currently only 001 applied

    const legacyBookingId = new mongoose.Types.ObjectId();
    const modernBookingId = new mongoose.Types.ObjectId();
    const bookingsCol = mongoose.connection.db.collection('bookings');

    await bookingsCol.insertMany([
      {
        _id: legacyBookingId,
        bookingCode: 'TN-LEGACY1',
        userId: new mongoose.Types.ObjectId(),
        packageId: new mongoose.Types.ObjectId(),
        departureId: new mongoose.Types.ObjectId(),
        travelDate: '2027-04-01',
        travellers: [{ name: 'Legacy User', age: 30 }],
        contactName: 'Legacy User',
        contactEmail: 'legacy@example.com',
        contactPhone: '9876543210',
        pickupPoint: 'Delhi',
        unitPricePaise: 100000,
        totalPaise: 100000,
        packageSnapshot: { title: 'T', destinationName: 'D', vehicleName: 'V', days: 2, nights: 1 },
        status: 'confirmed',
        checkoutKey: 'ck-legacy',
      },
      {
        _id: modernBookingId,
        bookingCode: 'TN-MODERN1',
        userId: new mongoose.Types.ObjectId(),
        packageId: new mongoose.Types.ObjectId(),
        departureId: new mongoose.Types.ObjectId(),
        travelDate: '2027-04-02',
        travellers: [{ name: 'Modern User', age: 28 }],
        contactName: 'Modern User',
        contactEmail: 'modern@example.com',
        contactPhone: '9876543211',
        pickupPoint: 'Delhi',
        unitPricePaise: 100000,
        totalPaise: 100000,
        packageSnapshot: { title: 'T', destinationName: 'D', vehicleName: 'V', days: 2, nights: 1 },
        status: 'confirmed',
        checkoutKey: 'ck-modern',
        revision: 1,
      },
    ]);

    const up2 = await migrateUp();
    expect(up2.executed.map((m) => m.version)).toEqual(['002']);

    const legacyAfterUp = await bookingsCol.findOne({ _id: legacyBookingId });
    const modernAfterUp = await bookingsCol.findOne({ _id: modernBookingId });
    expect(legacyAfterUp.revision).toBe(1);
    expect(legacyAfterUp[MIGRATION_002_MARKER]).toBe(true);
    expect(modernAfterUp.revision).toBe(1);
    expect(modernAfterUp[MIGRATION_002_MARKER]).toBeUndefined();

    // Rollback 002 unsets revision on tagged legacy record only
    const down2 = await migrateDown();
    expect(down2.rolledBack.version).toBe('002');
    const legacyAfterDown = await bookingsCol.findOne({ _id: legacyBookingId });
    const modernAfterDown = await bookingsCol.findOne({ _id: modernBookingId });
    expect(legacyAfterDown.revision).toBeUndefined();
    expect(legacyAfterDown[MIGRATION_002_MARKER]).toBeUndefined();
    expect(modernAfterDown.revision).toBe(1);

    // Re-apply 002, mutate tagged record revision -> rollback must refuse
    await migrateUp();
    await bookingsCol.updateOne({ _id: legacyBookingId }, { $set: { revision: 2 } });
    await expect(migrateDown()).rejects.toThrow(/Refusing rollback 002-add-revision/);
  });

  it('allows full down -> up on an empty disposable database', async () => {
    await migrateUp();
    expect((await migrateDown()).rolledBack.version).toBe('002');
    expect((await migrateDown()).rolledBack.version).toBe('001');

    const status = await getMigrationStatus();
    expect(status.applied).toHaveLength(0);
    expect(status.pending.map((m) => m.version)).toEqual(['001', '002']);

    await migrateUp();
    const afterReUp = await getMigrationStatus();
    expect(afterReUp.applied.map((m) => m.version)).toEqual(['001', '002']);
  });
});
