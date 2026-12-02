import { z } from 'zod';
import { VEHICLE_TYPES } from '../models/index.js';
import * as vehicleService from '../services/vehicle.service.js';
import {
  assertValidObjectId,
  asyncHandler,
  parseWithSchema,
} from '../utils/request.js';
import { sendSuccess } from '../utils/response.js';
import { isValidImageUrl } from '../utils/validators.js';

const vehicleCreateSchema = z
  .object({
    name: z.string().trim().min(2, 'Name must be at least 2 characters').max(120),
    type: z.enum(VEHICLE_TYPES),
    registrationNo: z.string().trim().min(3).max(30),
    capacity: z.number().int('Capacity must be an integer').min(1).max(60),
    driverName: z.string().trim().min(2).max(80),
    driverPhone: z
      .string()
      .trim()
      .regex(/^[+\d\s-]{7,20}$/, 'Invalid driver phone format')
      .optional()
      .or(z.literal('')),
    imageUrl: z
      .string()
      .trim()
      .refine(isValidImageUrl, 'imageUrl must be an HTTPS URL or local asset path')
      .optional()
      .or(z.literal('')),
    active: z.boolean().optional(),
  })
  .strict();

const vehicleUpdateSchema = vehicleCreateSchema.partial();

export const listAdmin = asyncHandler(async (req, res) => {
  const data = await vehicleService.listVehicles({ query: req.query });
  return sendSuccess(res, data, 200);
});

export const createAdmin = asyncHandler(async (req, res) => {
  const input = parseWithSchema(vehicleCreateSchema, req.body);
  const vehicle = await vehicleService.createVehicle(input);
  return sendSuccess(res, { vehicle }, 201);
});

export const updateAdmin = asyncHandler(async (req, res) => {
  const id = assertValidObjectId(req.params.id, 'vehicleId');
  const input = parseWithSchema(vehicleUpdateSchema, req.body);
  const vehicle = await vehicleService.updateVehicle(id, input);
  return sendSuccess(res, { vehicle }, 200);
});

export const deactivateAdmin = asyncHandler(async (req, res) => {
  const id = assertValidObjectId(req.params.id, 'vehicleId');
  const vehicle = await vehicleService.deactivateVehicle(id);
  return sendSuccess(res, { vehicle }, 200);
});
