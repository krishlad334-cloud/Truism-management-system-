import { z } from 'zod';
import { REQUEST_TYPES } from '../models/index.js';
import * as requestService from '../services/request.service.js';
import {
  assertValidObjectId,
  asyncHandler,
  parseWithSchema,
} from '../utils/request.js';
import { sendSuccess } from '../utils/response.js';

const createRequestSchema = z
  .object({
    type: z.enum(REQUEST_TYPES),
    reason: z
      .string()
      .trim()
      .min(5, 'Reason must be at least 5 characters')
      .max(500, 'Reason must be at most 500 characters'),
    newDepartureId: z.string().trim().min(1).nullable().optional(),
  })
  .strict();

const decisionSchema = z
  .object({
    decision: z.enum(['approve', 'reject']),
    adminNote: z.string().trim().max(500).optional(),
  })
  .strict();

export const createCustomerRequest = asyncHandler(async (req, res) => {
  const bookingId = assertValidObjectId(req.params.id, 'bookingId');
  const input = parseWithSchema(createRequestSchema, req.body);
  const created = await requestService.createBookingRequest(
    req.userId,
    bookingId,
    input
  );
  return sendSuccess(res, { request: created }, 201);
});

export const listCustomerRequests = asyncHandler(async (req, res) => {
  const bookingId = assertValidObjectId(req.params.id, 'bookingId');
  const data = await requestService.listBookingRequestsForCustomer(
    req.userId,
    bookingId
  );
  return sendSuccess(res, data, 200);
});

export const listAdminRequests = asyncHandler(async (req, res) => {
  const data = await requestService.listAdminRequests(req.query);
  return sendSuccess(res, data, 200);
});

export const decideAdminRequest = asyncHandler(async (req, res) => {
  const requestId = assertValidObjectId(req.params.id, 'requestId');
  const input = parseWithSchema(decisionSchema, req.body);
  const data = await requestService.decideAdminRequest(
    requestId,
    req.userId,
    input
  );
  return sendSuccess(res, data, 200);
});
