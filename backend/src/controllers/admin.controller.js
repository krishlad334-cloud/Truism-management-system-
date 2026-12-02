import * as adminService from '../services/admin.service.js';
import { assertValidObjectId, asyncHandler } from '../utils/request.js';
import { sendSuccess } from '../utils/response.js';

export const getDashboard = asyncHandler(async (_req, res) => {
  const data = await adminService.getAdminDashboard();
  return sendSuccess(res, data, 200);
});

export const completeBooking = asyncHandler(async (req, res) => {
  const bookingId = assertValidObjectId(req.params.id, 'bookingId');
  const booking = await adminService.completeBooking(bookingId);
  return sendSuccess(res, { booking }, 200);
});

export const listCustomers = asyncHandler(async (req, res) => {
  const data = await adminService.listCustomers(req.query);
  return sendSuccess(res, data, 200);
});

export const getCustomerById = asyncHandler(async (req, res) => {
  const customerId = assertValidObjectId(req.params.id, 'customerId');
  const data = await adminService.getCustomerDetail(customerId);
  return sendSuccess(res, data, 200);
});
