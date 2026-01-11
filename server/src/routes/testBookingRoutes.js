const express = require('express');
const router = express.Router();
const {
  createTestBooking,
  getUserBookings,
  getBookingDetails,
  cancelBooking,
  getAllBookings,
  updateBookingStatus,
  uploadReport,
  getBookingStats,getTodaysTestBookings
} = require('../controller/testBookingController');

// Import middleware (adjust paths as needed)
const { protect,userAuth } = require('../middleware/auth.middleware'); // User auth


// ==================== USER ROUTES ==================== 

// Create booking (optional auth - guests can book too)
router.post('/bookings', protect,userAuth, createTestBooking);

// Get user's bookings (requires auth)
router.get('/bookings/my-bookings', protect,userAuth, getUserBookings);

// Get booking details (optional auth)
router.get('/bookings/:bookingId', protect,userAuth,(req, res, next) => {
  if (req.headers.authorization) {
    return protect(req, res, next);
  }
  next();
}, getBookingDetails);

// Cancel booking (requires auth)
router.put('/bookings/:bookingId/cancel', protect,userAuth, cancelBooking);



//todays test bookings
router.get('/bookings/my-bookings/today', protect,userAuth, getTodaysTestBookings);

// ==================== ADMIN ROUTES ====================

// Get all bookings
router.get('/admin/bookings', protect,userAuth, getAllBookings);

// Get booking statistics
router.get('/admin/bookings/stats', protect,userAuth, getBookingStats);

// Update booking status
router.put('/admin/bookings/:bookingId/status', protect,userAuth, updateBookingStatus);

// Upload report
router.put('/admin/bookings/:bookingId/report', protect,userAuth, uploadReport);

module.exports = router;
