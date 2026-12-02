import { z } from 'zod';
import * as destinationService from '../services/destination.service.js';
import {
  assertValidObjectId,
  asyncHandler,
  parseWithSchema,
} from '../utils/request.js';
import { sendSuccess } from '../utils/response.js';
import { SLUG_REGEX, isValidImageUrl } from '../utils/validators.js';

const imageUrlField = z
  .string()
  .trim()
  .refine(isValidImageUrl, 'imageUrl must be an HTTPS URL or local asset path');

const destinationCreateSchema = z
  .object({
    name: z.string().trim().min(2, 'Name must be at least 2 characters').max(100),
    slug: z.string().trim().toLowerCase().regex(SLUG_REGEX, 'Invalid slug format'),
    state: z.string().trim().min(2, 'State must be at least 2 characters').max(100),
    country: z.string().trim().min(2).max(100).optional(),
    description: z.string().trim().min(1, 'Description is required').max(2000),
    imageUrl: imageUrlField,
    active: z.boolean().optional(),
  })
  .strict();

const destinationUpdateSchema = destinationCreateSchema.partial();

export const listPublic = asyncHandler(async (req, res) => {
  const data = await destinationService.listDestinations({
    query: req.query,
    includeInactive: false,
  });
  return sendSuccess(res, data, 200);
});

export const getPublicById = asyncHandler(async (req, res) => {
  const id = assertValidObjectId(req.params.id, 'destinationId');
  const destination = await destinationService.getDestinationById(id, {
    includeInactive: false,
  });
  return sendSuccess(res, { destination }, 200);
});

export const listAdmin = asyncHandler(async (req, res) => {
  const data = await destinationService.listDestinations({
    query: req.query,
    includeInactive: true,
  });
  return sendSuccess(res, data, 200);
});

export const createAdmin = asyncHandler(async (req, res) => {
  const input = parseWithSchema(destinationCreateSchema, req.body);
  const destination = await destinationService.createDestination(input);
  return sendSuccess(res, { destination }, 201);
});

export const updateAdmin = asyncHandler(async (req, res) => {
  const id = assertValidObjectId(req.params.id, 'destinationId');
  const input = parseWithSchema(destinationUpdateSchema, req.body);
  const destination = await destinationService.updateDestination(id, input);
  return sendSuccess(res, { destination }, 200);
});

export const deactivateAdmin = asyncHandler(async (req, res) => {
  const id = assertValidObjectId(req.params.id, 'destinationId');
  const destination = await destinationService.deactivateDestination(id);
  return sendSuccess(res, { destination }, 200);
});
