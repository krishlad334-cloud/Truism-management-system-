import { Package } from '../models/index.js';
import { ApiError } from './ApiError.js';
import { dateRangesOverlap, todayIST } from './dates.js';

function sanitizePublicVehicle(vehicleDoc) {
  if (!vehicleDoc) return null;
  return {
    _id: vehicleDoc._id,
    name: vehicleDoc.name,
    type: vehicleDoc.type,
    capacity: vehicleDoc.capacity,
    driverName: vehicleDoc.driverName,
    imageUrl: vehicleDoc.imageUrl,
    active: vehicleDoc.active,
  };
}

function sanitizeDestination(destDoc) {
  if (!destDoc) return null;
  return {
    _id: destDoc._id,
    name: destDoc.name,
    slug: destDoc.slug,
    state: destDoc.state,
    country: destDoc.country,
    imageUrl: destDoc.imageUrl,
    active: destDoc.active,
  };
}

/**
 * Normalize populated package output and omit private vehicle fields on public views.
 */
export function formatPackage(pkgDoc, { publicView = false } = {}) {
  const raw = typeof pkgDoc.toJSON === 'function' ? pkgDoc.toJSON() : { ...pkgDoc };
  const destObj =
    raw.destinationId && typeof raw.destinationId === 'object' && raw.destinationId.name
      ? raw.destinationId
      : null;
  const vehObj =
    raw.vehicleId && typeof raw.vehicleId === 'object' && raw.vehicleId.name
      ? raw.vehicleId
      : null;

  const today = todayIST();
  const departures = (raw.departures || []).map((dep) => {
    const remainingSeats = Math.max(0, dep.capacity - dep.bookedSeats);
    return {
      _id: dep._id,
      date: dep.date,
      capacity: dep.capacity,
      bookedSeats: dep.bookedSeats,
      remainingSeats,
      isBookable: dep.date > today && remainingSeats > 0,
    };
  });

  const formatted = {
    ...raw,
    destinationId: destObj ? destObj._id : raw.destinationId,
    vehicleId: vehObj ? vehObj._id : raw.vehicleId,
    departures,
  };

  if (destObj) {
    formatted.destination = sanitizeDestination(destObj);
  }
  if (vehObj) {
    formatted.vehicle = publicView
      ? sanitizePublicVehicle(vehObj)
      : {
          ...sanitizePublicVehicle(vehObj),
          registrationNo: vehObj.registrationNo,
          driverPhone: vehObj.driverPhone,
        };
  }

  return formatted;
}

/**
 * Ensure departure date ranges do not overlap within the package or across active packages on the same vehicle.
 */
export async function assertNoVehicleOverlap({
  vehicleId,
  candidateDepartures,
  candidateDays,
  excludePackageId = null,
}) {
  if (!candidateDepartures || candidateDepartures.length === 0) {
    return;
  }

  for (let i = 0; i < candidateDepartures.length; i += 1) {
    for (let j = i + 1; j < candidateDepartures.length; j += 1) {
      if (
        dateRangesOverlap(
          candidateDepartures[i].date,
          candidateDays,
          candidateDepartures[j].date,
          candidateDays
        )
      ) {
        throw new ApiError(
          409,
          'CONFLICT',
          `Package departures ${candidateDepartures[i].date} and ${candidateDepartures[j].date} overlap on the assigned vehicle`
        );
      }
    }
  }

  const query = { vehicleId, active: true };
  if (excludePackageId) {
    query._id = { $ne: excludePackageId };
  }

  const otherActivePackages = await Package.find(query).select('title days departures');
  for (const other of otherActivePackages) {
    for (const candidate of candidateDepartures) {
      for (const existingDep of other.departures || []) {
        if (dateRangesOverlap(candidate.date, candidateDays, existingDep.date, other.days)) {
          throw new ApiError(
            409,
            'CONFLICT',
            `Vehicle schedule conflicts with active package "${other.title}" departure on ${existingDep.date}`
          );
        }
      }
    }
  }
}
