import { Package } from '../models/index.js';
import { todayIST } from './dates.js';

/**
 * Atomically reserve `seatCount` seats on a future embedded departure inside a session.
 */
export async function reserveDepartureSeats({
  packageId,
  departureId,
  seatCount,
  session,
  requireActivePackage = false,
}) {
  const today = todayIST();
  const filter = {
    _id: packageId,
    $expr: {
      $gt: [
        {
          $size: {
            $filter: {
              input: '$departures',
              as: 'd',
              cond: {
                $and: [
                  { $eq: ['$$d._id', departureId] },
                  { $gt: ['$$d.date', today] },
                  { $lte: [{ $add: ['$$d.bookedSeats', seatCount] }, '$$d.capacity'] },
                ],
              },
            },
          },
        },
        0,
      ],
    },
  };

  if (requireActivePackage) {
    filter.active = true;
  }

  return Package.findOneAndUpdate(
    filter,
    { $inc: { 'departures.$[dep].bookedSeats': seatCount } },
    {
      arrayFilters: [{ 'dep._id': departureId }],
      session,
      returnDocument: 'after',
    }
  );
}

/**
 * Atomically release `seatCount` seats from an embedded departure inside a session.
 */
export async function releaseDepartureSeats({
  packageId,
  departureId,
  seatCount,
  session,
}) {
  return Package.findOneAndUpdate(
    {
      _id: packageId,
      $expr: {
        $gt: [
          {
            $size: {
              $filter: {
                input: '$departures',
                as: 'd',
                cond: {
                  $and: [
                    { $eq: ['$$d._id', departureId] },
                    { $gte: ['$$d.bookedSeats', seatCount] },
                  ],
                },
              },
            },
          },
          0,
        ],
      },
    },
    { $inc: { 'departures.$[dep].bookedSeats': -seatCount } },
    {
      arrayFilters: [{ 'dep._id': departureId }],
      session,
      returnDocument: 'after',
    }
  );
}
