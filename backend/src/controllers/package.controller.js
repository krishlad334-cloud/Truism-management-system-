import { z } from 'zod';
import * as packageService from '../services/package.service.js';
import {
  assertValidObjectId,
  asyncHandler,
  parseWithSchema,
} from '../utils/request.js';
import { sendSuccess } from '../utils/response.js';
import {
  SLUG_REGEX,
  isValidDateOnly,
  isValidImageUrl,
} from '../utils/validators.js';

const itineraryItemInputSchema = z
  .object({
    day: z.number().int().min(1).max(30),
    stops: z.array(z.string().trim().min(1)).default([]),
    description: z.string().trim().min(1).max(2000),
  })
  .strict();

const departureInputSchema = z
  .object({
    date: z.string().trim().refine(isValidDateOnly, 'Date must be YYYY-MM-DD'),
    capacity: z.number().int().min(1).max(60),
  })
  .strict();

const packageBaseSchema = z
  .object({
    title: z.string().trim().min(3, 'Title must be at least 3 characters').max(120),
    slug: z.string().trim().toLowerCase().regex(SLUG_REGEX, 'Invalid slug format'),
    destinationId: z.string().trim().min(1),
    vehicleId: z.string().trim().min(1),
    description: z.string().trim().min(1).max(3000),
    imageUrl: z
      .string()
      .trim()
      .refine(isValidImageUrl, 'imageUrl must be an HTTPS URL or local asset path'),
    days: z.number().int().min(1).max(30),
    nights: z.number().int().min(0).max(29),
    pricePaise: z.number().int().min(1, 'pricePaise must be a positive integer'),
    pickupPoints: z
      .array(z.string().trim().min(1, 'Pickup point cannot be empty'))
      .min(1, 'At least one pickup point is required'),
    facilities: z.array(z.string().trim().min(1)).optional(),
    itinerary: z.array(itineraryItemInputSchema).optional(),
    departures: z.array(departureInputSchema).optional(),
    active: z.boolean().optional(),
  })
  .strict();

const packageCreateSchema = packageBaseSchema.superRefine((val, ctx) => {
  if (val.nights > val.days - 1) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['nights'],
      message: 'Nights must be between 0 and days - 1',
    });
  }
  if (val.itinerary) {
    const seen = new Set();
    for (let i = 0; i < val.itinerary.length; i += 1) {
      const item = val.itinerary[i];
      if (item.day > val.days) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['itinerary', i, 'day'],
          message: `Itinerary day cannot exceed ${val.days}`,
        });
      }
      if (seen.has(item.day)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['itinerary', i, 'day'],
          message: `Duplicate itinerary day ${item.day}`,
        });
      }
      seen.add(item.day);
    }
  }
});

const packageUpdateSchema = packageBaseSchema.omit({ departures: true }).partial();

const departureUpdateSchema = z
  .object({
    capacity: z.number().int().min(1).max(60),
  })
  .strict();

export const listPublic = asyncHandler(async (req, res) => {
  const data = await packageService.listPublicPackages(req.query);
  return sendSuccess(res, data, 200);
});

export const getPublicById = asyncHandler(async (req, res) => {
  const id = assertValidObjectId(req.params.id, 'packageId');
  const pkg = await packageService.getPublicPackageById(id);
  return sendSuccess(res, { package: pkg }, 200);
});

export const listAdmin = asyncHandler(async (req, res) => {
  const data = await packageService.listAdminPackages(req.query);
  return sendSuccess(res, data, 200);
});

export const getAdminById = asyncHandler(async (req, res) => {
  const id = assertValidObjectId(req.params.id, 'packageId');
  const pkg = await packageService.getAdminPackageById(id);
  return sendSuccess(res, { package: pkg }, 200);
});

export const createAdmin = asyncHandler(async (req, res) => {
  const input = parseWithSchema(packageCreateSchema, req.body);
  const pkg = await packageService.createPackage(input);
  return sendSuccess(res, { package: pkg }, 201);
});

export const updateAdmin = asyncHandler(async (req, res) => {
  const id = assertValidObjectId(req.params.id, 'packageId');
  const input = parseWithSchema(packageUpdateSchema, req.body);
  const pkg = await packageService.updatePackage(id, input);
  return sendSuccess(res, { package: pkg }, 200);
});

export const deactivateAdmin = asyncHandler(async (req, res) => {
  const id = assertValidObjectId(req.params.id, 'packageId');
  const pkg = await packageService.deactivatePackage(id);
  return sendSuccess(res, { package: pkg }, 200);
});

export const addDepartureAdmin = asyncHandler(async (req, res) => {
  const id = assertValidObjectId(req.params.id, 'packageId');
  const input = parseWithSchema(departureInputSchema, req.body);
  const pkg = await packageService.addDeparture(id, input);
  return sendSuccess(res, { package: pkg }, 201);
});

export const updateDepartureAdmin = asyncHandler(async (req, res) => {
  const id = assertValidObjectId(req.params.id, 'packageId');
  const departureId = assertValidObjectId(req.params.departureId, 'departureId');
  const input = parseWithSchema(departureUpdateSchema, req.body);
  const pkg = await packageService.updateDeparture(id, departureId, input);
  return sendSuccess(res, { package: pkg }, 200);
});

export const deleteDepartureAdmin = asyncHandler(async (req, res) => {
  const id = assertValidObjectId(req.params.id, 'packageId');
  const departureId = assertValidObjectId(req.params.departureId, 'departureId');
  const pkg = await packageService.deleteDeparture(id, departureId);
  return sendSuccess(res, { package: pkg }, 200);
});
