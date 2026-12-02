import crypto from 'node:crypto';
import mongoose from 'mongoose';
import {
  BOOKING_STATUSES,
  Booking,
  Destination,
  Package,
  Payment,
  Request,
  Vehicle,
} from '../models/index.js';
import { ApiError } from '../utils/ApiError.js';
import { isFutureDateIST } from '../utils/dates.js';
import { reserveDepartureSeats } from '../utils/departureSeats.js';
import {
  assertValidObjectId,
  buildPaginationResult,
  escapeRegex,
  parsePagination,
} from '../utils/request.js';
import { runInTransaction } from '../utils/transaction.js';

function normalizeCheckoutPayload(input) {
  return {
    packageId: String(input.packageId),
    departureId: String(input.departureId),
    travellers: input.travellers.map((t) => ({
      name: t.name.trim(),
      age: t.age,
    })),
    contactName: input.contactName.trim(),
    contactEmail: input.contactEmail.trim().toLowerCase(),
    contactPhone: input.contactPhone.trim(),
    pickupPoint: input.pickupPoint.trim(),
    method: input.method,
  };
}

function sameNormalizedPayload(existingBooking, existingPayment, normalized) {
  if (!existingBooking || !existingPayment) return false;
  if (existingBooking.packageId.toString() !== normalized.packageId) return false;
  if (existingBooking.departureId.toString() !== normalized.departureId) return false;
  if (existingBooking.contactName !== normalized.contactName) return false;
  if (existingBooking.contactEmail !== normalized.contactEmail) return false;
  if (existingBooking.contactPhone !== normalized.contactPhone) return false;
  if (existingBooking.pickupPoint !== normalized.pickupPoint) return false;
  if (existingPayment.method !== normalized.method) return false;
  if (existingBooking.travellers.length !== normalized.travellers.length) return false;

  for (let i = 0; i < normalized.travellers.length; i += 1) {
    const a = existingBooking.travellers[i];
    const b = normalized.travellers[i];
    if (a.name !== b.name || a.age !== b.age) {
      return false;
    }
  }
  return true;
}

async function resolveIdempotentBooking(userId, checkoutKey, normalized) {
  const existing = await Booking.findOne({ userId, checkoutKey });
  if (!existing) {
    return null;
  }

  const existingPayment = await Payment.findOne({ bookingId: existing._id });
  if (!sameNormalizedPayload(existing, existingPayment, normalized)) {
    throw new ApiError(
      409,
      'CONFLICT',
      'checkoutKey was already used with a different booking payload'
    );
  }

  return {
    booking: existing,
    payment: existingPayment,
    idempotentReplay: true,
  };
}

function generateBookingCode() {
  return `TN-${crypto.randomUUID().replace(/-/g, '').slice(0, 8).toUpperCase()}`;
}

function generatePaymentReference() {
  return `DEMO-${crypto.randomUUID().replace(/-/g, '').slice(0, 12).toUpperCase()}`;
}

/**
 * Atomically reserve departure seats, create confirmed booking, and record simulated paid payment.
 */
export async function createBookingWithPayment(userId, input) {
  const normalized = normalizeCheckoutPayload(input);
  const packageId = assertValidObjectId(normalized.packageId, 'packageId');
  const departureId = assertValidObjectId(normalized.departureId, 'departureId');
  const checkoutKey = input.checkoutKey.trim();

  const existingResult = await resolveIdempotentBooking(userId, checkoutKey, normalized);
  if (existingResult) {
    return existingResult;
  }

  const pkg = await Package.findById(packageId);
  if (!pkg) {
    throw new ApiError(404, 'NOT_FOUND', 'Package not found');
  }

  const [destination, vehicle] = await Promise.all([
    Destination.findById(pkg.destinationId),
    Vehicle.findById(pkg.vehicleId),
  ]);

  if (!pkg.active || !destination?.active || !vehicle?.active) {
    throw new ApiError(
      409,
      'CONFLICT',
      'Package or linked destination/vehicle is currently inactive'
    );
  }

  if (!pkg.pickupPoints.includes(normalized.pickupPoint)) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'Invalid pickup point selected', {
      pickupPoint: 'Pickup point must belong to this package',
    });
  }

  const targetDep = pkg.departures.id(departureId);
  if (!targetDep) {
    throw new ApiError(404, 'NOT_FOUND', 'Selected departure not found');
  }

  if (!isFutureDateIST(targetDep.date)) {
    throw new ApiError(409, 'CONFLICT', 'Past or same-day departures are not bookable');
  }

  const seatCount = normalized.travellers.length;
  const unitPricePaise = pkg.pricePaise;
  const totalPaise = unitPricePaise * seatCount;

  try {
    const created = await runInTransaction(async (session) => {
      const reservedPkg = await reserveDepartureSeats({
        packageId: pkg._id,
        departureId,
        seatCount,
        session,
        requireActivePackage: true,
      });

      if (!reservedPkg) {
        throw new ApiError(
          409,
          'INSUFFICIENT_SEATS',
          'Not enough remaining seats available for this departure'
        );
      }

      const [booking] = await Booking.create(
        [
          {
            bookingCode: generateBookingCode(),
            userId,
            packageId: pkg._id,
            departureId,
            travelDate: targetDep.date,
            travellers: normalized.travellers,
            contactName: normalized.contactName,
            contactEmail: normalized.contactEmail,
            contactPhone: normalized.contactPhone,
            pickupPoint: normalized.pickupPoint,
            unitPricePaise,
            totalPaise,
            packageSnapshot: {
              title: pkg.title,
              destinationName: destination.name,
              vehicleName: vehicle.name,
              days: pkg.days,
              nights: pkg.nights,
            },
            status: 'confirmed',
            checkoutKey,
            revision: 1,
          },
        ],
        { session }
      );

      const [payment] = await Payment.create(
        [
          {
            bookingId: booking._id,
            method: normalized.method,
            amountPaise: totalPaise,
            status: 'paid',
            reference: generatePaymentReference(),
            isDemo: true,
            paidAt: new Date(),
            refundedAt: null,
          },
        ],
        { session }
      );

      return { booking, payment, idempotentReplay: false };
    });

    return created;
  } catch (err) {
    // Handle concurrent duplicate (userId, checkoutKey) cleanly after transaction abort
    if (err?.code === 11000 && err?.keyPattern?.checkoutKey) {
      const replay = await resolveIdempotentBooking(userId, checkoutKey, normalized);
      if (replay) {
        return replay;
      }
    }
    throw err;
  }
}

async function attachPaymentsToBookings(bookings) {
  if (bookings.length === 0) return [];
  const bookingIds = bookings.map((b) => b._id);
  const payments = await Payment.find({ bookingId: { $in: bookingIds } });
  const paymentByBookingId = new Map(
    payments.map((p) => [p.bookingId.toString(), p.toJSON()])
  );

  return bookings.map((b) => {
    const raw = typeof b.toJSON === 'function' ? b.toJSON() : { ...b };
    return {
      ...raw,
      payment: paymentByBookingId.get(b._id.toString()) || null,
    };
  });
}

export async function listCustomerBookings(userId, query = {}) {
  const pagination = parsePagination(query);
  const filter = { userId };

  if (query.status !== undefined && query.status !== '') {
    if (!BOOKING_STATUSES.includes(query.status)) {
      throw new ApiError(400, 'VALIDATION_ERROR', 'Invalid booking status filter', {
        status: `Status must be one of: ${BOOKING_STATUSES.join(', ')}`,
      });
    }
    filter.status = query.status;
  }

  const [bookings, total] = await Promise.all([
    Booking.find(filter)
      .sort({ createdAt: -1 })
      .skip(pagination.skip)
      .limit(pagination.limit),
    Booking.countDocuments(filter),
  ]);

  const items = await attachPaymentsToBookings(bookings);
  return buildPaginationResult(items, total, pagination);
}

export async function getCustomerBookingDetail(userId, bookingId) {
  const booking = await Booking.findOne({ _id: bookingId, userId });
  if (!booking) {
    throw new ApiError(404, 'NOT_FOUND', 'Booking not found');
  }

  const [payment, requests] = await Promise.all([
    Payment.findOne({ bookingId: booking._id }),
    Request.find({ bookingId: booking._id }).sort({ createdAt: -1 }),
  ]);

  return {
    booking: booking.toJSON(),
    payment: payment ? payment.toJSON() : null,
    requests: requests.map((r) => r.toJSON()),
  };
}

export async function listAdminBookings(query = {}) {
  const pagination = parsePagination(query);
  const filter = {};

  if (query.status !== undefined && query.status !== '') {
    if (!BOOKING_STATUSES.includes(query.status)) {
      throw new ApiError(400, 'VALIDATION_ERROR', 'Invalid booking status filter', {
        status: `Status must be one of: ${BOOKING_STATUSES.join(', ')}`,
      });
    }
    filter.status = query.status;
  }

  if (query.q && String(query.q).trim()) {
    const regex = new RegExp(escapeRegex(String(query.q).trim()), 'i');
    filter.$or = [{ bookingCode: regex }, { contactName: regex }, { contactEmail: regex }];
  }

  const [bookings, total] = await Promise.all([
    Booking.find(filter)
      .populate('userId', 'name email phone role active')
      .sort({ createdAt: -1 })
      .skip(pagination.skip)
      .limit(pagination.limit),
    Booking.countDocuments(filter),
  ]);

  const items = await attachPaymentsToBookings(bookings);
  return buildPaginationResult(items, total, pagination);
}

export async function getAdminBookingDetail(bookingId) {
  const booking = await Booking.findById(bookingId).populate(
    'userId',
    'name email phone address role active'
  );
  if (!booking) {
    throw new ApiError(404, 'NOT_FOUND', 'Booking not found');
  }

  const [payment, requests] = await Promise.all([
    Payment.findOne({ bookingId: booking._id }),
    Request.find({ bookingId: booking._id })
      .populate('reviewedBy', 'name email role')
      .sort({ createdAt: -1 }),
  ]);

  return {
    booking: booking.toJSON(),
    payment: payment ? payment.toJSON() : null,
    requests: requests.map((r) => r.toJSON()),
  };
}
