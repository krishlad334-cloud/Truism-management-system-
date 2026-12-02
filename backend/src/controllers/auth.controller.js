import { z } from 'zod';
import * as authService from '../services/auth.service.js';
import { asyncHandler, parseWithSchema } from '../utils/request.js';
import { sendSuccess } from '../utils/response.js';
import { PHONE_DIGITS_REGEX } from '../utils/validators.js';

const registerSchema = z
  .object({
    name: z.string().trim().min(2, 'Name must be at least 2 characters').max(80, 'Name must be at most 80 characters'),
    email: z.string().trim().email('Valid email is required'),
    password: z.string().min(8, 'Password must be at least 8 characters').max(128, 'Password is too long'),
    phone: z
      .string()
      .trim()
      .regex(PHONE_DIGITS_REGEX, 'Phone must be 7 to 15 digits')
      .optional()
      .or(z.literal('')),
  })
  .strict();

const loginSchema = z
  .object({
    email: z.string().trim().email('Valid email is required'),
    password: z.string().min(1, 'Password is required'),
  })
  .strict();

const updateMeSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, 'Name must be at least 2 characters')
      .max(80, 'Name must be at most 80 characters')
      .optional(),
    phone: z
      .string()
      .trim()
      .regex(PHONE_DIGITS_REGEX, 'Phone must be 7 to 15 digits')
      .optional()
      .or(z.literal('')),
    address: z
      .string()
      .trim()
      .max(300, 'Address must be at most 300 characters')
      .optional(),
  })
  .strict();

const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Current password is required'),
    newPassword: z.string().min(8, 'New password must be at least 8 characters').max(128, 'Password is too long'),
  })
  .strict();

export const register = asyncHandler(async (req, res) => {
  const input = parseWithSchema(registerSchema, req.body);
  const data = await authService.registerCustomer(input);
  return sendSuccess(res, data, 201);
});

export const login = asyncHandler(async (req, res) => {
  const input = parseWithSchema(loginSchema, req.body);
  const data = await authService.loginUser(input);
  return sendSuccess(res, data, 200);
});

export const getMe = asyncHandler(async (req, res) => {
  return sendSuccess(res, { user: req.user.toJSON() }, 200);
});

export const updateMe = asyncHandler(async (req, res) => {
  const input = parseWithSchema(updateMeSchema, req.body);
  const user = await authService.updateProfile(req.userId, input);
  return sendSuccess(res, { user }, 200);
});

export const changePassword = asyncHandler(async (req, res) => {
  const input = parseWithSchema(changePasswordSchema, req.body);
  const data = await authService.changePassword(req.userId, input);
  return sendSuccess(res, data, 200);
});
