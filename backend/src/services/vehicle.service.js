import { Package, Vehicle } from '../models/index.js';
import { ApiError } from '../utils/ApiError.js';
import {
  buildPaginationResult,
  escapeRegex,
  parsePagination,
} from '../utils/request.js';

export async function listVehicles({ query = {} }) {
  const pagination = parsePagination(query);
  const filter = {};

  if (query.q && String(query.q).trim()) {
    const regex = new RegExp(escapeRegex(String(query.q).trim()), 'i');
    filter.$or = [
      { name: regex },
      { registrationNo: regex },
      { driverName: regex },
      { type: regex },
    ];
  }

  const [items, total] = await Promise.all([
    Vehicle.find(filter)
      .sort({ createdAt: -1 })
      .skip(pagination.skip)
      .limit(pagination.limit),
    Vehicle.countDocuments(filter),
  ]);

  return buildPaginationResult(items, total, pagination);
}

export async function createVehicle(payload) {
  const regNo = payload.registrationNo.trim().toUpperCase();
  const existing = await Vehicle.findOne({ registrationNo: regNo });
  if (existing) {
    throw new ApiError(409, 'CONFLICT', 'Vehicle registration number already exists', {
      registrationNo: 'Registration number must be unique',
    });
  }

  const clean = {
    ...payload,
    registrationNo: regNo,
    driverPhone: payload.driverPhone === '' ? undefined : payload.driverPhone,
    imageUrl: payload.imageUrl === '' ? undefined : payload.imageUrl,
  };

  return Vehicle.create(clean);
}

export async function updateVehicle(id, payload) {
  const vehicle = await Vehicle.findById(id);
  if (!vehicle) {
    throw new ApiError(404, 'NOT_FOUND', 'Vehicle not found');
  }

  if (payload.registrationNo !== undefined) {
    const regNo = payload.registrationNo.trim().toUpperCase();
    const conflict = await Vehicle.findOne({
      registrationNo: regNo,
      _id: { $ne: id },
    });
    if (conflict) {
      throw new ApiError(409, 'CONFLICT', 'Vehicle registration number already exists', {
        registrationNo: 'Registration number must be unique',
      });
    }
    vehicle.registrationNo = regNo;
  }

  if (payload.capacity !== undefined) {
    const linkedPackages = await Package.find({ vehicleId: id }).select('departures.capacity title');
    for (const pkg of linkedPackages) {
      for (const dep of pkg.departures) {
        if (payload.capacity < dep.capacity) {
          throw new ApiError(
            409,
            'CONFLICT',
            `Vehicle capacity (${payload.capacity}) cannot be below linked departure capacity (${dep.capacity}) on "${pkg.title}"`,
            { capacity: `Must be at least ${dep.capacity}` }
          );
        }
      }
    }
  }

  if (payload.active === false && vehicle.active === true) {
    const hasActivePackages = await Package.exists({ vehicleId: id, active: true });
    if (hasActivePackages) {
      throw new ApiError(
        409,
        'CONFLICT',
        'Cannot deactivate vehicle while active packages reference it'
      );
    }
  }

  for (const field of ['name', 'type', 'capacity', 'driverName', 'active']) {
    if (payload[field] !== undefined) {
      vehicle[field] = payload[field];
    }
  }
  if (payload.driverPhone !== undefined) {
    vehicle.driverPhone = payload.driverPhone === '' ? undefined : payload.driverPhone;
  }
  if (payload.imageUrl !== undefined) {
    vehicle.imageUrl = payload.imageUrl === '' ? undefined : payload.imageUrl;
  }

  await vehicle.save();
  return vehicle;
}

export async function deactivateVehicle(id) {
  const vehicle = await Vehicle.findById(id);
  if (!vehicle) {
    throw new ApiError(404, 'NOT_FOUND', 'Vehicle not found');
  }

  const hasActivePackages = await Package.exists({ vehicleId: id, active: true });
  if (hasActivePackages) {
    throw new ApiError(
      409,
      'CONFLICT',
      'Cannot deactivate vehicle while active packages reference it'
    );
  }

  vehicle.active = false;
  await vehicle.save();
  return vehicle;
}
