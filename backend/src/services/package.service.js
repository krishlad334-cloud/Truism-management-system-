import { Booking, Destination, Package, Vehicle } from '../models/index.js';
import { ApiError } from '../utils/ApiError.js';
import { isFutureDateIST, todayIST } from '../utils/dates.js';
import { assertNoVehicleOverlap, formatPackage } from '../utils/packageHelpers.js';
import {
  assertValidObjectId,
  buildPaginationResult,
  escapeRegex,
  parsePagination,
} from '../utils/request.js';

export async function listPublicPackages(query = {}) {
  const pagination = parsePagination(query);

  const [activeDestIds, activeVehicleIds] = await Promise.all([
    Destination.find({ active: true }).distinct('_id'),
    Vehicle.find({ active: true }).distinct('_id'),
  ]);

  const filter = {
    active: true,
    destinationId: { $in: activeDestIds },
    vehicleId: { $in: activeVehicleIds },
  };

  if (query.destinationId !== undefined && String(query.destinationId).trim() !== '') {
    const destId = assertValidObjectId(String(query.destinationId).trim(), 'destinationId');
    const isActiveDest = activeDestIds.some((id) => id.equals(destId));
    if (!isActiveDest) {
      return buildPaginationResult([], 0, pagination);
    }
    filter.destinationId = destId;
  }

  if (query.minPrice !== undefined || query.maxPrice !== undefined) {
    const priceFilter = {};
    if (query.minPrice !== undefined && query.minPrice !== '') {
      const min = Number(query.minPrice);
      if (!Number.isInteger(min) || min < 0) {
        throw new ApiError(400, 'VALIDATION_ERROR', 'Invalid minPrice filter', {
          minPrice: 'minPrice must be a non-negative integer in paise',
        });
      }
      priceFilter.$gte = min;
    }
    if (query.maxPrice !== undefined && query.maxPrice !== '') {
      const max = Number(query.maxPrice);
      if (!Number.isInteger(max) || max < 0) {
        throw new ApiError(400, 'VALIDATION_ERROR', 'Invalid maxPrice filter', {
          maxPrice: 'maxPrice must be a non-negative integer in paise',
        });
      }
      priceFilter.$lte = max;
    }
    if (
      priceFilter.$gte !== undefined &&
      priceFilter.$lte !== undefined &&
      priceFilter.$gte > priceFilter.$lte
    ) {
      throw new ApiError(400, 'VALIDATION_ERROR', 'minPrice cannot exceed maxPrice', {
        minPrice: 'minPrice cannot exceed maxPrice',
      });
    }
    filter.pricePaise = priceFilter;
  }

  if (query.days !== undefined && query.days !== '') {
    const days = Number(query.days);
    if (!Number.isInteger(days) || days < 1 || days > 30) {
      throw new ApiError(400, 'VALIDATION_ERROR', 'Invalid days filter', {
        days: 'days must be an integer between 1 and 30',
      });
    }
    filter.days = days;
  }

  if (query.q && String(query.q).trim()) {
    const regex = new RegExp(escapeRegex(String(query.q).trim()), 'i');
    const matchingDestIds = await Destination.find({
      active: true,
      $or: [{ name: regex }, { state: regex }],
    }).distinct('_id');

    const orClauses = [{ title: regex }, { description: regex }];
    if (matchingDestIds.length > 0 && !query.destinationId) {
      orClauses.push({ destinationId: { $in: matchingDestIds } });
    }
    filter.$or = orClauses;
  }

  const [docs, total] = await Promise.all([
    Package.find(filter)
      .populate('destinationId')
      .populate('vehicleId')
      .sort({ createdAt: -1 })
      .skip(pagination.skip)
      .limit(pagination.limit),
    Package.countDocuments(filter),
  ]);

  return buildPaginationResult(
    docs.map((doc) => formatPackage(doc, { publicView: true })),
    total,
    pagination
  );
}

export async function getPublicPackageById(id) {
  const pkg = await Package.findOne({ _id: id, active: true })
    .populate('destinationId')
    .populate('vehicleId');

  if (!pkg || !pkg.destinationId?.active || !pkg.vehicleId?.active) {
    throw new ApiError(404, 'NOT_FOUND', 'Package not found');
  }

  return formatPackage(pkg, { publicView: true });
}

export async function listAdminPackages(query = {}) {
  const pagination = parsePagination(query);
  const filter = {};

  if (query.q && String(query.q).trim()) {
    const regex = new RegExp(escapeRegex(String(query.q).trim()), 'i');
    filter.$or = [{ title: regex }, { slug: regex }, { description: regex }];
  }

  const [docs, total] = await Promise.all([
    Package.find(filter)
      .populate('destinationId')
      .populate('vehicleId')
      .sort({ createdAt: -1 })
      .skip(pagination.skip)
      .limit(pagination.limit),
    Package.countDocuments(filter),
  ]);

  return buildPaginationResult(
    docs.map((doc) => formatPackage(doc, { publicView: false })),
    total,
    pagination
  );
}

export async function getAdminPackageById(id) {
  const pkg = await Package.findById(id)
    .populate('destinationId')
    .populate('vehicleId');

  if (!pkg) {
    throw new ApiError(404, 'NOT_FOUND', 'Package not found');
  }

  return formatPackage(pkg, { publicView: false });
}

export async function createPackage(payload) {
  const slug = payload.slug.trim().toLowerCase();
  const existingSlug = await Package.findOne({ slug });
  if (existingSlug) {
    throw new ApiError(409, 'CONFLICT', 'Package slug already exists', {
      slug: 'Slug must be unique',
    });
  }

  const destinationId = assertValidObjectId(payload.destinationId, 'destinationId');
  const vehicleId = assertValidObjectId(payload.vehicleId, 'vehicleId');

  const [destination, vehicle] = await Promise.all([
    Destination.findById(destinationId),
    Vehicle.findById(vehicleId),
  ]);

  if (!destination) {
    throw new ApiError(404, 'NOT_FOUND', 'Referenced destination not found');
  }
  if (!destination.active) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'Referenced destination is inactive', {
      destinationId: 'Destination must be active',
    });
  }
  if (!vehicle) {
    throw new ApiError(404, 'NOT_FOUND', 'Referenced vehicle not found');
  }
  if (!vehicle.active) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'Referenced vehicle is inactive', {
      vehicleId: 'Vehicle must be active',
    });
  }

  const seenDates = new Set();
  const normalizedDepartures = (payload.departures || []).map((dep, idx) => {
    if (!isFutureDateIST(dep.date)) {
      throw new ApiError(400, 'VALIDATION_ERROR', 'Departure dates must be in the future', {
        [`departures.${idx}.date`]: 'Departure date must be strictly after today',
      });
    }
    if (seenDates.has(dep.date)) {
      throw new ApiError(409, 'CONFLICT', `Duplicate departure date: ${dep.date}`);
    }
    seenDates.add(dep.date);

    if (dep.capacity > vehicle.capacity) {
      throw new ApiError(
        400,
        'VALIDATION_ERROR',
        `Departure capacity (${dep.capacity}) exceeds vehicle capacity (${vehicle.capacity})`,
        { [`departures.${idx}.capacity`]: `Cannot exceed vehicle capacity (${vehicle.capacity})` }
      );
    }

    return {
      date: dep.date,
      capacity: dep.capacity,
      bookedSeats: 0,
    };
  });

  const willBeActive = payload.active ?? false;
  if (willBeActive) {
    await assertNoVehicleOverlap({
      vehicleId,
      candidateDepartures: normalizedDepartures,
      candidateDays: payload.days,
    });
  }

  const created = await Package.create({
    title: payload.title,
    slug,
    destinationId,
    vehicleId,
    description: payload.description,
    imageUrl: payload.imageUrl,
    days: payload.days,
    nights: payload.nights,
    pricePaise: payload.pricePaise,
    pickupPoints: payload.pickupPoints,
    facilities: payload.facilities || [],
    itinerary: payload.itinerary || [],
    departures: normalizedDepartures,
    active: willBeActive,
  });

  return getAdminPackageById(created._id);
}

export async function updatePackage(id, payload) {
  const pkg = await Package.findById(id);
  if (!pkg) {
    throw new ApiError(404, 'NOT_FOUND', 'Package not found');
  }

  if (payload.slug !== undefined) {
    const slug = payload.slug.trim().toLowerCase();
    const conflict = await Package.findOne({ slug, _id: { $ne: id } });
    if (conflict) {
      throw new ApiError(409, 'CONFLICT', 'Package slug already exists', {
        slug: 'Slug must be unique',
      });
    }
    pkg.slug = slug;
  }

  let targetDestinationId = pkg.destinationId;
  if (payload.destinationId !== undefined) {
    const destId = assertValidObjectId(payload.destinationId, 'destinationId');
    const destination = await Destination.findById(destId);
    if (!destination) {
      throw new ApiError(404, 'NOT_FOUND', 'Referenced destination not found');
    }
    if (!destination.active) {
      throw new ApiError(400, 'VALIDATION_ERROR', 'Referenced destination is inactive', {
        destinationId: 'Destination must be active',
      });
    }
    targetDestinationId = destId;
  }

  let targetVehicleId = pkg.vehicleId;
  let targetVehicle = await Vehicle.findById(targetVehicleId);
  if (payload.vehicleId !== undefined) {
    const newVehId = assertValidObjectId(payload.vehicleId, 'vehicleId');
    if (!newVehId.equals(pkg.vehicleId)) {
      const hasFutureConfirmedBookings = await Booking.exists({
        packageId: pkg._id,
        status: 'confirmed',
        travelDate: { $gte: todayIST() },
      });
      if (hasFutureConfirmedBookings) {
        throw new ApiError(
          409,
          'CONFLICT',
          'Cannot change vehicle when future confirmed bookings exist for this package'
        );
      }

      const newVehicle = await Vehicle.findById(newVehId);
      if (!newVehicle) {
        throw new ApiError(404, 'NOT_FOUND', 'Referenced vehicle not found');
      }
      if (!newVehicle.active) {
        throw new ApiError(400, 'VALIDATION_ERROR', 'Referenced vehicle is inactive', {
          vehicleId: 'Vehicle must be active',
        });
      }

      for (const dep of pkg.departures) {
        if (dep.capacity > newVehicle.capacity) {
          throw new ApiError(
            409,
            'CONFLICT',
            `Existing departure capacity (${dep.capacity}) exceeds selected vehicle capacity (${newVehicle.capacity})`
          );
        }
      }

      targetVehicleId = newVehId;
      targetVehicle = newVehicle;
    }
  }

  const nextDays = payload.days !== undefined ? payload.days : pkg.days;
  const nextActive = payload.active !== undefined ? payload.active : pkg.active;

  if (nextActive) {
    const [destCheck, vehCheck] = await Promise.all([
      Destination.findById(targetDestinationId),
      targetVehicle ? Promise.resolve(targetVehicle) : Vehicle.findById(targetVehicleId),
    ]);
    if (!destCheck?.active || !vehCheck?.active) {
      throw new ApiError(
        409,
        'CONFLICT',
        'Cannot activate package while destination or vehicle is inactive'
      );
    }

    await assertNoVehicleOverlap({
      vehicleId: targetVehicleId,
      candidateDepartures: pkg.departures,
      candidateDays: nextDays,
      excludePackageId: pkg._id,
    });
  }

  pkg.destinationId = targetDestinationId;
  pkg.vehicleId = targetVehicleId;

  for (const field of [
    'title',
    'description',
    'imageUrl',
    'days',
    'nights',
    'pricePaise',
    'pickupPoints',
    'facilities',
    'itinerary',
    'active',
  ]) {
    if (payload[field] !== undefined) {
      pkg[field] = payload[field];
    }
  }

  await pkg.save();
  return getAdminPackageById(pkg._id);
}

export async function deactivatePackage(id) {
  const pkg = await Package.findById(id);
  if (!pkg) {
    throw new ApiError(404, 'NOT_FOUND', 'Package not found');
  }

  pkg.active = false;
  await pkg.save();
  return getAdminPackageById(pkg._id);
}

export async function addDeparture(packageId, { date, capacity }) {
  const pkg = await Package.findById(packageId);
  if (!pkg) {
    throw new ApiError(404, 'NOT_FOUND', 'Package not found');
  }

  if (!isFutureDateIST(date)) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'Departure date must be in the future', {
      date: 'Departure date must be strictly after today',
    });
  }

  if (pkg.departures.some((dep) => dep.date === date)) {
    throw new ApiError(409, 'CONFLICT', `Departure date ${date} already exists for this package`, {
      date: 'Departure date already exists',
    });
  }

  const vehicle = await Vehicle.findById(pkg.vehicleId);
  if (!vehicle) {
    throw new ApiError(404, 'NOT_FOUND', 'Linked vehicle not found');
  }
  if (capacity > vehicle.capacity) {
    throw new ApiError(
      400,
      'VALIDATION_ERROR',
      `Departure capacity (${capacity}) exceeds vehicle capacity (${vehicle.capacity})`,
      { capacity: `Cannot exceed vehicle capacity (${vehicle.capacity})` }
    );
  }

  if (pkg.active) {
    await assertNoVehicleOverlap({
      vehicleId: pkg.vehicleId,
      candidateDepartures: [...pkg.departures, { date, capacity }],
      candidateDays: pkg.days,
      excludePackageId: pkg._id,
    });
  }

  pkg.departures.push({ date, capacity, bookedSeats: 0 });
  await pkg.save();
  return getAdminPackageById(pkg._id);
}

export async function updateDeparture(packageId, departureId, { capacity }) {
  const pkg = await Package.findById(packageId);
  if (!pkg) {
    throw new ApiError(404, 'NOT_FOUND', 'Package not found');
  }

  const dep = pkg.departures.id(departureId);
  if (!dep) {
    throw new ApiError(404, 'NOT_FOUND', 'Departure not found');
  }

  if (capacity < dep.bookedSeats) {
    throw new ApiError(
      409,
      'CONFLICT',
      `Capacity (${capacity}) cannot be lower than already booked seats (${dep.bookedSeats})`,
      { capacity: `Must be at least ${dep.bookedSeats}` }
    );
  }

  const vehicle = await Vehicle.findById(pkg.vehicleId);
  if (!vehicle) {
    throw new ApiError(404, 'NOT_FOUND', 'Linked vehicle not found');
  }
  if (capacity > vehicle.capacity) {
    throw new ApiError(
      400,
      'VALIDATION_ERROR',
      `Departure capacity (${capacity}) exceeds vehicle capacity (${vehicle.capacity})`,
      { capacity: `Cannot exceed vehicle capacity (${vehicle.capacity})` }
    );
  }

  dep.capacity = capacity;
  await pkg.save();
  return getAdminPackageById(pkg._id);
}

export async function deleteDeparture(packageId, departureId) {
  const pkg = await Package.findById(packageId);
  if (!pkg) {
    throw new ApiError(404, 'NOT_FOUND', 'Package not found');
  }

  const dep = pkg.departures.id(departureId);
  if (!dep) {
    throw new ApiError(404, 'NOT_FOUND', 'Departure not found');
  }

  const hasBooking = await Booking.exists({
    packageId: pkg._id,
    departureId: dep._id,
  });
  if (hasBooking) {
    throw new ApiError(
      409,
      'CONFLICT',
      'Cannot delete departure because bookings reference it'
    );
  }

  dep.deleteOne();
  await pkg.save();
  return getAdminPackageById(pkg._id);
}
