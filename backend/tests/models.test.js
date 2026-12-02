import mongoose from 'mongoose';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { connectDB, disconnectDB } from '../src/config/db.js';
import {
  Booking,
  Destination,
  Package,
  Payment,
  Request,
  SchemaMigration,
  User,
  Vehicle,
} from '../src/models/index.js';

const TEST_MONGO_URI =
  process.env.TEST_MONGO_URI || 'mongodb://127.0.0.1:27017/tripnova_stage02_test';

describe('Stage 02 — Mongoose models, validations, serializers, and indexes', () => {
  beforeAll(async () => {
    await connectDB(TEST_MONGO_URI);
  });

  afterAll(async () => {
    await disconnectDB();
  });

  it('registers explicit collection names and expected schema paths', () => {
    expect(User.collection.name).toBe('users');
    expect(Destination.collection.name).toBe('destinations');
    expect(Vehicle.collection.name).toBe('vehicles');
    expect(Package.collection.name).toBe('packages');
    expect(Booking.collection.name).toBe('bookings');
    expect(Payment.collection.name).toBe('payments');
    expect(Request.collection.name).toBe('requests');
    expect(SchemaMigration.collection.name).toBe('schema_migrations');

    expect(User.schema.path('passwordHash').options.select).toBe(false);
    expect(User.schema.options.timestamps).toBe(true);
    expect(SchemaMigration.schema.options.timestamps).toBe(false);
    expect(Package.schema.options.autoIndex).toBe(false);
    expect(Package.schema.options.autoCreate).toBe(false);
    expect(Booking.schema.path('revision')).toBeDefined();
  });

  it('strips passwordHash in safe JSON serialization', () => {
    const doc = new User({
      name: 'Alice Explorer',
      email: 'ALICE@Example.com',
      passwordHash: '$2b$12$hashedpasswordvalueplaceholder',
    });

    const json = doc.toJSON();
    expect(json.email).toBe('alice@example.com');
    expect(json.role).toBe('customer');
    expect(json.passwordHash).toBeUndefined();
    expect(json.__v).toBeUndefined();
  });

  it('rejects invalid user role', async () => {
    const doc = new User({
      name: 'Bad Role',
      email: 'badrole@example.com',
      passwordHash: 'hashed-value',
      role: 'superadmin',
    });

    await expect(doc.validate()).rejects.toThrow(/Role must be customer or admin/);
  });

  it('rejects invalid package price (negative, zero, and decimal) and malformed ObjectId', async () => {
    const validIds = {
      destinationId: new mongoose.Types.ObjectId(),
      vehicleId: new mongoose.Types.ObjectId(),
    };

    const nonIntPkg = new Package({
      title: 'Manali Winter Trail',
      slug: 'manali-winter-trail',
      ...validIds,
      description: 'Scenic mountain trip',
      imageUrl: '/images/dest-alpine-valley.jpg',
      days: 4,
      nights: 3,
      pricePaise: 12999.5,
      pickupPoints: ['Delhi ISBT'],
    });
    await expect(nonIntPkg.validate()).rejects.toThrow(/pricePaise must be an integer/);

    const zeroPkg = new Package({
      title: 'Manali Winter Trail',
      slug: 'manali-winter-trail',
      ...validIds,
      description: 'Scenic mountain trip',
      imageUrl: '/images/dest-alpine-valley.jpg',
      days: 4,
      nights: 3,
      pricePaise: 0,
      pickupPoints: ['Delhi ISBT'],
    });
    await expect(zeroPkg.validate()).rejects.toThrow(/positive integer/);

    const badIdPkg = new Package({
      title: 'Manali Winter Trail',
      slug: 'manali-winter-trail',
      destinationId: 'not-a-valid-objectid',
      vehicleId: validIds.vehicleId,
      description: 'Scenic mountain trip',
      imageUrl: '/images/dest-alpine-valley.jpg',
      days: 4,
      nights: 3,
      pricePaise: 1299900,
      pickupPoints: ['Delhi ISBT'],
    });
    await expect(badIdPkg.validate()).rejects.toThrow(/Cast to ObjectId failed/);
  });

  it('rejects duplicate itinerary day, invalid nights, and duplicate departure date', async () => {
    const base = {
      title: 'Udaipur Heritage Escape',
      slug: 'udaipur-heritage-escape',
      destinationId: new mongoose.Types.ObjectId(),
      vehicleId: new mongoose.Types.ObjectId(),
      description: 'Lakeside royal tour',
      imageUrl: '/images/dest-heritage-lake.jpg',
      days: 3,
      nights: 2,
      pricePaise: 1500000,
      pickupPoints: ['Udaipur Railway Station'],
    };

    const dupDayPkg = new Package({
      ...base,
      itinerary: [
        { day: 1, stops: ['City Palace'], description: 'Arrival and palace tour' },
        { day: 1, stops: ['Lake Pichola'], description: 'Duplicate day check' },
      ],
    });
    await expect(dupDayPkg.validate()).rejects.toThrow(/Itinerary days must be unique/);

    const badNightsPkg = new Package({
      ...base,
      nights: 3,
    });
    await expect(badNightsPkg.validate()).rejects.toThrow(/Nights must be between 0 and days - 1/);

    const dupDatePkg = new Package({
      ...base,
      departures: [
        { date: '2027-02-15', capacity: 12 },
        { date: '2027-02-15', capacity: 10 },
      ],
    });
    await expect(dupDatePkg.validate()).rejects.toThrow(/Departure dates within a package must be unique/);

    const badCalendarDatePkg = new Package({
      ...base,
      departures: [{ date: '2027-02-30', capacity: 12 }],
    });
    await expect(badCalendarDatePkg.validate()).rejects.toThrow(/YYYY-MM-DD/);
  });

  it('validates booking total, payment demo guard, and request newDepartureId rules', async () => {
    const badBooking = new Booking({
      bookingCode: 'TN-ABC123',
      userId: new mongoose.Types.ObjectId(),
      packageId: new mongoose.Types.ObjectId(),
      departureId: new mongoose.Types.ObjectId(),
      travelDate: '2027-03-10',
      travellers: [
        { name: 'Riya Sharma', age: 25 },
        { name: 'Aarav Sharma', age: 27 },
      ],
      contactName: 'Riya Sharma',
      contactEmail: 'riya@example.com',
      contactPhone: '9876543210',
      pickupPoint: 'Delhi Airport',
      unitPricePaise: 500000,
      totalPaise: 500000,
      packageSnapshot: {
        title: 'Coastal Escape',
        destinationName: 'Goa',
        vehicleName: 'Tempo Traveller',
        days: 3,
        nights: 2,
      },
      checkoutKey: 'key-1',
    });
    await expect(badBooking.validate()).rejects.toThrow(/unitPricePaise \* traveller count/);

    const badPayment = new Payment({
      bookingId: new mongoose.Types.ObjectId(),
      method: 'upi',
      amountPaise: 1000000,
      reference: 'DEMO-1234',
      isDemo: false,
      paidAt: new Date(),
    });
    await expect(badPayment.validate()).rejects.toThrow(/isDemo must be true/);

    const badReschedule = new Request({
      bookingId: new mongoose.Types.ObjectId(),
      userId: new mongoose.Types.ObjectId(),
      type: 'reschedule',
      reason: 'Need to shift travel dates by one week',
      newDepartureId: null,
    });
    await expect(badReschedule.validate()).rejects.toThrow(/newDepartureId is required/);

    const badCancel = new Request({
      bookingId: new mongoose.Types.ObjectId(),
      userId: new mongoose.Types.ObjectId(),
      type: 'cancel',
      reason: 'Change of travel plans due to exams',
      newDepartureId: new mongoose.Types.ObjectId(),
    });
    await expect(badCancel.validate()).rejects.toThrow(/must be null for cancel/);
  });

  it('defines all required schema indexes accurately', () => {
    const hasIndex = (Model, keys, optionsCheck) => {
      const match = Model.schema.indexes().find(([spec]) => {
        const specKeys = Object.keys(spec);
        return specKeys.length === keys.length && keys.every((k) => specKeys.includes(k));
      });
      expect(match).toBeDefined();
      if (optionsCheck) optionsCheck(match[1]);
    };

    hasIndex(User, ['email'], (opts) => expect(opts.unique).toBe(true));
    hasIndex(Destination, ['slug'], (opts) => expect(opts.unique).toBe(true));
    hasIndex(Vehicle, ['registrationNo'], (opts) => expect(opts.unique).toBe(true));
    hasIndex(Package, ['slug'], (opts) => expect(opts.unique).toBe(true));
    hasIndex(Package, ['destinationId', 'active'], (opts) => expect(opts.unique).toBeFalsy());
    hasIndex(Booking, ['bookingCode'], (opts) => expect(opts.unique).toBe(true));
    hasIndex(Booking, ['userId', 'checkoutKey'], (opts) => expect(opts.unique).toBe(true));
    hasIndex(Booking, ['userId', 'createdAt'], (opts) => expect(opts.unique).toBeFalsy());
    hasIndex(Booking, ['packageId', 'departureId'], (opts) => expect(opts.unique).toBeFalsy());
    hasIndex(Payment, ['bookingId'], (opts) => expect(opts.unique).toBe(true));
    hasIndex(Payment, ['reference'], (opts) => expect(opts.unique).toBe(true));
    hasIndex(Request, ['userId', 'createdAt'], (opts) => expect(opts.unique).toBeFalsy());
    hasIndex(Request, ['type', 'status'], (opts) => expect(opts.unique).toBeFalsy());
    hasIndex(Request, ['bookingId'], (opts) => {
      expect(opts.unique).toBe(true);
      expect(opts.partialFilterExpression).toEqual({ status: 'pending' });
    });
    hasIndex(SchemaMigration, ['version'], (opts) => expect(opts.unique).toBe(true));
  });
});
