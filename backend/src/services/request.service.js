import {
  Booking,
  Package,
  Payment,
  REQUEST_STATUSES,
  REQUEST_TYPES,
  Request,
} from '../models/index.js';
import { ApiError } from '../utils/ApiError.js';
import { isFutureDateIST } from '../utils/dates.js';
import {
  releaseDepartureSeats,
  reserveDepartureSeats,
} from '../utils/departureSeats.js';
import {
  assertValidObjectId,
  buildPaginationResult,
  parsePagination,
} from '../utils/request.js';
import { runInTransaction } from '../utils/transaction.js';

export async function createBookingRequest(userId, bookingId, input) {
  const booking = await Booking.findOne({ _id: bookingId, userId });
  if (!booking) {
    throw new ApiError(404, 'NOT_FOUND', 'Booking not found');
  }

  if (booking.status !== 'confirmed') {
    throw new ApiError(
      409,
      'CONFLICT',
      `Only confirmed bookings can submit requests (current status: ${booking.status})`
    );
  }

  if (!isFutureDateIST(booking.travelDate)) {
    throw new ApiError(
      409,
      'CONFLICT',
      'Cannot submit cancel or reschedule requests on or after travel date'
    );
  }

  const existingPending = await Request.findOne({
    bookingId: booking._id,
    status: 'pending',
  });
  if (existingPending) {
    throw new ApiError(
      409,
      'CONFLICT',
      'A pending request already exists for this booking'
    );
  }

  let newDepartureId = null;
  if (input.type === 'cancel') {
    if (input.newDepartureId !== undefined && input.newDepartureId !== null) {
      throw new ApiError(
        400,
        'VALIDATION_ERROR',
        'newDepartureId must be omitted or null for cancellation requests',
        { newDepartureId: 'Not allowed for cancel request' }
      );
    }
  } else {
    if (!input.newDepartureId) {
      throw new ApiError(
        400,
        'VALIDATION_ERROR',
        'newDepartureId is required for reschedule requests',
        { newDepartureId: 'Select a target departure date' }
      );
    }

    newDepartureId = assertValidObjectId(input.newDepartureId, 'newDepartureId');
    if (newDepartureId.equals(booking.departureId)) {
      throw new ApiError(
        400,
        'VALIDATION_ERROR',
        'Target departure must be different from current departure',
        { newDepartureId: 'Choose a different departure date' }
      );
    }

    const pkg = await Package.findById(booking.packageId);
    if (!pkg) {
      throw new ApiError(404, 'NOT_FOUND', 'Associated package not found');
    }

    const targetDep = pkg.departures.id(newDepartureId);
    if (!targetDep) {
      throw new ApiError(
        400,
        'VALIDATION_ERROR',
        'Target departure must belong to the same package',
        { newDepartureId: 'Departure does not belong to this package' }
      );
    }

    if (!isFutureDateIST(targetDep.date)) {
      throw new ApiError(
        409,
        'CONFLICT',
        'Target reschedule departure must be a future date'
      );
    }

    const remainingSeats = targetDep.capacity - targetDep.bookedSeats;
    if (remainingSeats < booking.travellers.length) {
      throw new ApiError(
        409,
        'INSUFFICIENT_SEATS',
        'Target departure does not have enough available seats'
      );
    }
  }

  try {
    const created = await Request.create({
      bookingId: booking._id,
      userId,
      type: input.type,
      reason: input.reason.trim(),
      newDepartureId,
      status: 'pending',
    });
    return created.toJSON();
  } catch (err) {
    if (err?.code === 11000) {
      throw new ApiError(
        409,
        'CONFLICT',
        'A pending request already exists for this booking'
      );
    }
    throw err;
  }
}

export async function listBookingRequestsForCustomer(userId, bookingId) {
  const booking = await Booking.findOne({ _id: bookingId, userId });
  if (!booking) {
    throw new ApiError(404, 'NOT_FOUND', 'Booking not found');
  }

  const items = await Request.find({ bookingId: booking._id }).sort({ createdAt: -1 });
  return { items: items.map((r) => r.toJSON()) };
}

export async function listAdminRequests(query = {}) {
  const pagination = parsePagination(query);
  const filter = {};

  const statusParam = query.status === undefined || query.status === '' ? 'pending' : query.status;
  if (statusParam !== 'all') {
    if (!REQUEST_STATUSES.includes(statusParam)) {
      throw new ApiError(400, 'VALIDATION_ERROR', 'Invalid request status filter', {
        status: `Status must be one of: ${REQUEST_STATUSES.join(', ')}, or all`,
      });
    }
    filter.status = statusParam;
  }

  if (query.type !== undefined && query.type !== '') {
    if (!REQUEST_TYPES.includes(query.type)) {
      throw new ApiError(400, 'VALIDATION_ERROR', 'Invalid request type filter', {
        type: `Type must be one of: ${REQUEST_TYPES.join(', ')}`,
      });
    }
    filter.type = query.type;
  }

  const [docs, total] = await Promise.all([
    Request.find(filter)
      .populate('userId', 'name email phone')
      .populate('bookingId', 'bookingCode travelDate status travellers totalPaise packageSnapshot departureId packageId revision')
      .populate('reviewedBy', 'name email role')
      .sort({ createdAt: -1 })
      .skip(pagination.skip)
      .limit(pagination.limit),
    Request.countDocuments(filter),
  ]);

  // Attach target departure date summary for reschedule requests
  const reschedulePkgIds = [
    ...new Set(
      docs
        .filter((r) => r.type === 'reschedule' && r.bookingId?.packageId)
        .map((r) => r.bookingId.packageId.toString())
    ),
  ];

  const pkgById = new Map();
  if (reschedulePkgIds.length > 0) {
    const pkgs = await Package.find({ _id: { $in: reschedulePkgIds } }).select('departures');
    for (const p of pkgs) {
      pkgById.set(p._id.toString(), p);
    }
  }

  const items = docs.map((doc) => {
    const raw = doc.toJSON();
    if (raw.type === 'reschedule' && raw.newDepartureId && raw.bookingId?.packageId) {
      const pkg = pkgById.get(raw.bookingId.packageId.toString());
      const dep = pkg?.departures.id(raw.newDepartureId);
      if (dep) {
        raw.newDepartureDate = dep.date;
      }
    }
    return raw;
  });

  return buildPaginationResult(items, total, pagination);
}

export async function decideAdminRequest(requestId, adminId, { decision, adminNote }) {
  return runInTransaction(async (session) => {
    const reqDoc = await Request.findById(requestId).session(session);
    if (!reqDoc) {
      throw new ApiError(404, 'NOT_FOUND', 'Request not found');
    }

    if (reqDoc.status !== 'pending') {
      throw new ApiError(409, 'CONFLICT', 'Request has already been reviewed');
    }

    const noteValue = adminNote !== undefined ? adminNote.trim() : undefined;

    if (decision === 'reject') {
      const rejectedReq = await Request.findOneAndUpdate(
        { _id: requestId, status: 'pending' },
        {
          $set: {
            status: 'rejected',
            ...(noteValue !== undefined ? { adminNote: noteValue } : {}),
            reviewedBy: adminId,
            reviewedAt: new Date(),
          },
        },
        { session, returnDocument: 'after' }
      );
      if (!rejectedReq) {
        throw new ApiError(409, 'CONFLICT', 'Request has already been reviewed');
      }

      const booking = await Booking.findById(reqDoc.bookingId).session(session);
      return {
        request: rejectedReq.toJSON(),
        booking: booking ? booking.toJSON() : null,
      };
    }

    const booking = await Booking.findById(reqDoc.bookingId).session(session);
    if (!booking) {
      throw new ApiError(404, 'NOT_FOUND', 'Booking not found');
    }
    if (booking.status !== 'confirmed') {
      throw new ApiError(
        409,
        'CONFLICT',
        `Booking is no longer confirmed (status: ${booking.status})`
      );
    }

    const seatCount = booking.travellers.length;

    let updatedBooking;
    if (reqDoc.type === 'cancel') {
      updatedBooking = await Booking.findOneAndUpdate(
        { _id: booking._id, status: 'confirmed' },
        { $set: { status: 'cancelled' } },
        { session, returnDocument: 'after' }
      );
      if (!updatedBooking) {
        throw new ApiError(409, 'CONFLICT', 'Booking status changed concurrently');
      }

      const releasedPkg = await releaseDepartureSeats({
        packageId: booking.packageId,
        departureId: booking.departureId,
        seatCount,
        session,
      });
      if (!releasedPkg) {
        throw new ApiError(409, 'CONFLICT', 'Unable to release departure seats');
      }

      const refundedPayment = await Payment.findOneAndUpdate(
        { bookingId: booking._id, status: 'paid' },
        { $set: { status: 'refunded', refundedAt: new Date() } },
        { session, returnDocument: 'after' }
      );
      if (!refundedPayment) {
        throw new ApiError(409, 'CONFLICT', 'Payment is not eligible for refund');
      }
    } else {
      if (!reqDoc.newDepartureId) {
        throw new ApiError(409, 'CONFLICT', 'Reschedule request is missing target departure');
      }

      const reservedTarget = await reserveDepartureSeats({
        packageId: booking.packageId,
        departureId: reqDoc.newDepartureId,
        seatCount,
        session,
      });
      if (!reservedTarget) {
        throw new ApiError(
          409,
          'INSUFFICIENT_SEATS',
          'Target departure has insufficient seats or is no longer in the future'
        );
      }

      const releasedOld = await releaseDepartureSeats({
        packageId: booking.packageId,
        departureId: booking.departureId,
        seatCount,
        session,
      });
      if (!releasedOld) {
        throw new ApiError(409, 'CONFLICT', 'Unable to release previous departure seats');
      }

      const newDepObj = releasedOld.departures.id(reqDoc.newDepartureId);
      if (!newDepObj) {
        throw new ApiError(404, 'NOT_FOUND', 'Target departure not found');
      }

      updatedBooking = await Booking.findOneAndUpdate(
        { _id: booking._id, status: 'confirmed' },
        {
          $set: {
            departureId: reqDoc.newDepartureId,
            travelDate: newDepObj.date,
          },
          $inc: { revision: 1 },
        },
        { session, returnDocument: 'after' }
      );
      if (!updatedBooking) {
        throw new ApiError(409, 'CONFLICT', 'Booking status changed concurrently');
      }
    }

    const approvedReq = await Request.findOneAndUpdate(
      { _id: requestId, status: 'pending' },
      {
        $set: {
          status: 'approved',
          ...(noteValue !== undefined ? { adminNote: noteValue } : {}),
          reviewedBy: adminId,
          reviewedAt: new Date(),
        },
      },
      { session, returnDocument: 'after' }
    );
    if (!approvedReq) {
      throw new ApiError(409, 'CONFLICT', 'Request has already been reviewed');
    }

    return {
      request: approvedReq.toJSON(),
      booking: updatedBooking.toJSON(),
    };
  });
}
