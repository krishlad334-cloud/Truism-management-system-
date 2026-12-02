import { Router } from 'express';
import * as adminController from '../controllers/admin.controller.js';
import * as bookingController from '../controllers/booking.controller.js';
import * as destinationController from '../controllers/destination.controller.js';
import * as packageController from '../controllers/package.controller.js';
import * as requestController from '../controllers/request.controller.js';
import * as vehicleController from '../controllers/vehicle.controller.js';
import { authenticate, requireRole } from '../middleware/auth.js';

const router = Router();

router.use(authenticate, requireRole('admin'));

// Dashboard
router.get('/dashboard', adminController.getDashboard);

// Admin destinations
router.get('/destinations', destinationController.listAdmin);
router.post('/destinations', destinationController.createAdmin);
router.patch('/destinations/:id', destinationController.updateAdmin);
router.delete('/destinations/:id', destinationController.deactivateAdmin);

// Admin vehicles
router.get('/vehicles', vehicleController.listAdmin);
router.post('/vehicles', vehicleController.createAdmin);
router.patch('/vehicles/:id', vehicleController.updateAdmin);
router.delete('/vehicles/:id', vehicleController.deactivateAdmin);

// Admin packages & departures
router.get('/packages', packageController.listAdmin);
router.get('/packages/:id', packageController.getAdminById);
router.post('/packages', packageController.createAdmin);
router.patch('/packages/:id', packageController.updateAdmin);
router.delete('/packages/:id', packageController.deactivateAdmin);
router.post('/packages/:id/departures', packageController.addDepartureAdmin);
router.patch('/packages/:id/departures/:departureId', packageController.updateDepartureAdmin);
router.delete('/packages/:id/departures/:departureId', packageController.deleteDepartureAdmin);

// Admin bookings
router.get('/bookings', bookingController.listAdminBookings);
router.get('/bookings/:id', bookingController.getAdminBookingById);
router.patch('/bookings/:id/complete', adminController.completeBooking);

// Admin customers
router.get('/customers', adminController.listCustomers);
router.get('/customers/:id', adminController.getCustomerById);

// Admin requests
router.get('/requests', requestController.listAdminRequests);
router.patch('/requests/:id/decision', requestController.decideAdminRequest);

export default router;
