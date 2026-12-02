import { z } from 'zod';
import { PAYMENT_METHODS } from '../models/index.js';
import * as bookingService from '../services/booking.service.js';
import {
  assertValidObjectId,
  asyncHandler,
  parseWithSchema,
} from '../utils/request.js';
import { sendSuccess } from '../utils/response.js';
import { PHONE_DIGITS_REGEX } from '../utils/validators.js';

const travellerInputSchema = z
  .object({
    name: z.string().trim().min(2, 'Traveller name must be at least 2 characters').max(80),
    age: z.number().int('Traveller age must be an integer').min(0).max(120),
  })
  .strict();

const createBookingSchema = z
  .object({
    packageId: z.string().trim().min(1),
    departureId: z.string().trim().min(1),
    travellers: z
      .array(travellerInputSchema)
      .min(1, 'At least one traveller is required')
      .max(10, 'Maximum 10 travellers allowed per booking'),
    contactName: z.string().trim().min(2).max(80),
    contactEmail: z.string().trim().email('Valid contact email is required'),
    contactPhone: z
      .string()
      .trim()
      .regex(PHONE_DIGITS_REGEX, 'Contact phone must be 7 to 15 digits'),
    pickupPoint: z.string().trim().min(1, 'Pickup point is required'),
    method: z.enum(PAYMENT_METHODS),
    checkoutKey: z.string().trim().min(8, 'checkoutKey must be at least 8 characters').max(120),
  })
  .strict();

export const createCustomerBooking = asyncHandler(async (req, res) => {
  const input = parseWithSchema(createBookingSchema, req.body);
  const { booking, payment, idempotentReplay } =
    await bookingService.createBookingWithPayment(req.userId, input);

  return sendSuccess(
    res,
    { booking, payment },
    idempotentReplay ? 200 : 201
  );
});

export const listCustomerBookings = asyncHandler(async (req, res) => {
  const data = await bookingService.listCustomerBookings(req.userId, req.query);
  return sendSuccess(res, data, 200);
});

export const getCustomerBookingById = asyncHandler(async (req, res) => {
  const id = assertValidObjectId(req.params.id, 'bookingId');
  const data = await bookingService.getCustomerBookingDetail(req.userId, id);
  return sendSuccess(res, data, 200);
});

export const listAdminBookings = asyncHandler(async (req, res) => {
  const data = await bookingService.listAdminBookings(req.query);
  return sendSuccess(res, data, 200);
});

export const getAdminBookingById = asyncHandler(async (req, res) => {
  const id = assertValidObjectId(req.params.id, 'bookingId');
  const data = await bookingService.getAdminBookingDetail(id);
  return sendSuccess(res, data, 200);
});
