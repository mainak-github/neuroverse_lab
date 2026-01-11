const express = require('express');
const router = express.Router();
const adminTestBookingController = require('../controller/adminTestBookingController');
const { protect, adminAuth } = require('../middleware/auth.middleware');
// console.log("Helo")
// All routes require admin authentication
router.use(protect);
router.use(adminAuth);

// Dashboard & Stats
router.get('/dashboard', adminTestBookingController.getAdminDashboardStats);

// Booking Lists
router.get('/today', adminTestBookingController.getAdminTodaysBookings);
router.get('/upcoming', adminTestBookingController.getAdminUpcomingBookings);
router.get('/completed', adminTestBookingController.getAdminCompletedBookings);

// Booking Management
router.put('/:bookingId/progress', adminTestBookingController.updateBookingProgress);
router.post('/:bookingId/upload-report',adminTestBookingController.uploadReportFile, adminTestBookingController.uploadTestReport);
  
router.delete('/:bookingId', adminTestBookingController.deleteBooking);

// Activity Log
router.get('/:bookingId/activity-log', adminTestBookingController.getBookingActivityLog);

module.exports = router;
