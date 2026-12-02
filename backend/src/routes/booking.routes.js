import { Router } from 'express';
import * as bookingController from '../controllers/booking.controller.js';
import * as requestController from '../controllers/request.controller.js';
import { authenticate, requireRole } from '../middleware/auth.js';

const router = Router();

router.use(authenticate, requireRole('customer'));

router.post('/', bookingController.createCustomerBooking);
router.get('/', bookingController.listCustomerBookings);
router.get('/:id', bookingController.getCustomerBookingById);
router.post('/:id/requests', requestController.createCustomerRequest);
router.get('/:id/requests', requestController.listCustomerRequests);

export default router;
