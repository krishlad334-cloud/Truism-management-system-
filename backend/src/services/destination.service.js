import { Destination, Package } from '../models/index.js';
import { ApiError } from '../utils/ApiError.js';
import {
  buildPaginationResult,
  escapeRegex,
  parsePagination,
} from '../utils/request.js';

export async function listDestinations({ query = {}, includeInactive = false }) {
  const pagination = parsePagination(query);
  const filter = {};
  if (!includeInactive) {
    filter.active = true;
  }

  if (query.q && String(query.q).trim()) {
    const regex = new RegExp(escapeRegex(String(query.q).trim()), 'i');
    filter.$or = [{ name: regex }, { state: regex }, { country: regex }];
  }

  const [items, total] = await Promise.all([
    Destination.find(filter)
      .sort({ createdAt: -1 })
      .skip(pagination.skip)
      .limit(pagination.limit),
    Destination.countDocuments(filter),
  ]);

  return buildPaginationResult(items, total, pagination);
}

export async function getDestinationById(id, { includeInactive = false } = {}) {
  const filter = includeInactive ? { _id: id } : { _id: id, active: true };
  const destination = await Destination.findOne(filter);
  if (!destination) {
    throw new ApiError(404, 'NOT_FOUND', 'Destination not found');
  }
  return destination;
}

export async function createDestination(payload) {
  const existing = await Destination.findOne({ slug: payload.slug.trim().toLowerCase() });
  if (existing) {
    throw new ApiError(409, 'CONFLICT', 'Destination slug already exists', {
      slug: 'Slug must be unique',
    });
  }

  const destination = await Destination.create({
    ...payload,
    slug: payload.slug.trim().toLowerCase(),
  });
  return destination;
}

export async function updateDestination(id, payload) {
  const destination = await Destination.findById(id);
  if (!destination) {
    throw new ApiError(404, 'NOT_FOUND', 'Destination not found');
  }

  if (payload.slug !== undefined) {
    const normalizedSlug = payload.slug.trim().toLowerCase();
    const conflict = await Destination.findOne({
      slug: normalizedSlug,
      _id: { $ne: id },
    });
    if (conflict) {
      throw new ApiError(409, 'CONFLICT', 'Destination slug already exists', {
        slug: 'Slug must be unique',
      });
    }
    destination.slug = normalizedSlug;
  }

  if (payload.active === false && destination.active === true) {
    const hasActivePackages = await Package.exists({ destinationId: id, active: true });
    if (hasActivePackages) {
      throw new ApiError(
        409,
        'CONFLICT',
        'Cannot deactivate destination while active packages reference it'
      );
    }
  }

  for (const field of ['name', 'state', 'country', 'description', 'imageUrl', 'active']) {
    if (payload[field] !== undefined) {
      destination[field] = payload[field];
    }
  }

  await destination.save();
  return destination;
}

export async function deactivateDestination(id) {
  const destination = await Destination.findById(id);
  if (!destination) {
    throw new ApiError(404, 'NOT_FOUND', 'Destination not found');
  }

  const hasActivePackages = await Package.exists({ destinationId: id, active: true });
  if (hasActivePackages) {
    throw new ApiError(
      409,
      'CONFLICT',
      'Cannot deactivate destination while active packages reference it'
    );
  }

  destination.active = false;
  await destination.save();
  return destination;
}
