import {
  Booking,
  Package,
  Payment,
  Request,
  User,
  Vehicle,
} from '../models/index.js';
import { ApiError } from '../utils/ApiError.js';
import { hasTripEndedIST } from '../utils/dates.js';
import {
  buildPaginationResult,
  escapeRegex,
  parsePagination,
} from '../utils/request.js';

export async function getAdminDashboard() {
  const [
    customerCount,
    packageCount,
    bookingCount,
    vehicleCount,
    cancelledCount,
    revenueAgg,
    recentBookingsDocs,
  ] = await Promise.all([
    User.countDocuments({ role: 'customer' }),
    Package.countDocuments(),
    Booking.countDocuments(),
    Vehicle.countDocuments(),
    Booking.countDocuments({ status: 'cancelled' }),
    Payment.aggregate([
      { $match: { isDemo: true, status: 'paid' } },
      { $group: { _id: null, total: { $sum: '$amountPaise' } } },
    ]),
    Booking.find({})
      .populate('userId', 'name email')
      .sort({ createdAt: -1 })
      .limit(5),
  ]);

  const demoRevenuePaise = revenueAgg[0]?.total || 0;
  const recentBookings = recentBookingsDocs.map((b) => b.toJSON());

  return {
    customerCount,
    packageCount,
    bookingCount,
    vehicleCount,
    cancelledCount,
    demoRevenuePaise,
    recentBookings,
  };
}

export async function completeBooking(bookingId) {
  const booking = await Booking.findById(bookingId);
  if (!booking) {
    throw new ApiError(404, 'NOT_FOUND', 'Booking not found');
  }

  if (booking.status !== 'confirmed') {
    throw new ApiError(
      409,
      'CONFLICT',
      `Only confirmed bookings can be completed (current status: ${booking.status})`
    );
  }

  const tripEnded = hasTripEndedIST(booking.travelDate, booking.packageSnapshot.days);
  if (!tripEnded) {
    throw new ApiError(
      409,
      'CONFLICT',
      'Booking cannot be marked completed before the trip end date has passed'
    );
  }

  const hasPendingRequest = await Request.exists({
    bookingId: booking._id,
    status: 'pending',
  });
  if (hasPendingRequest) {
    throw new ApiError(
      409,
      'CONFLICT',
      'Resolve pending customer request before completing booking'
    );
  }

  const completed = await Booking.findOneAndUpdate(
    { _id: booking._id, status: 'confirmed' },
    { $set: { status: 'completed' } },
    { returnDocument: 'after' }
  );

  if (!completed) {
    throw new ApiError(409, 'CONFLICT', 'Booking status changed concurrently');
  }

  return completed.toJSON();
}

export async function listCustomers(query = {}) {
  const pagination = parsePagination(query);
  const filter = { role: 'customer' };

  if (query.q && String(query.q).trim()) {
    const regex = new RegExp(escapeRegex(String(query.q).trim()), 'i');
    filter.$or = [{ name: regex }, { email: regex }, { phone: regex }];
  }

  const [docs, total] = await Promise.all([
    User.find(filter)
      .sort({ createdAt: -1 })
      .skip(pagination.skip)
      .limit(pagination.limit),
    User.countDocuments(filter),
  ]);

  return buildPaginationResult(
    docs.map((doc) => doc.toJSON()),
    total,
    pagination
  );
}

export async function getCustomerDetail(customerId) {
  const user = await User.findOne({ _id: customerId, role: 'customer' });
  if (!user) {
    throw new ApiError(404, 'NOT_FOUND', 'Customer not found');
  }

  const bookings = await Booking.find({ userId: user._id }).sort({ createdAt: -1 });
  return {
    user: user.toJSON(),
    bookings: bookings.map((b) => b.toJSON()),
  };
}
