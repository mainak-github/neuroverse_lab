const express = require('express');
const router = express.Router();
const {
  registerHospital,
  loginHospital,
  getHospitalProfile,
  updateHospitalProfile,
  getAllHospitals,
  getPendingHospitals,
  approveHospital,
  rejectHospital,
  deleteHospital,
} = require('../controller/hospital.controller');
const { protect, adminAuth, hospitalAuth } = require('../middleware/auth.middleware');

// Public routes
router.post('/register', registerHospital);
router.post('/login', loginHospital);

// Hospital protected routes
router.get('/profile', protect, hospitalAuth, getHospitalProfile);
router.put('/profile', protect, hospitalAuth, updateHospitalProfile);

// Admin routes
router.get('/all', protect, adminAuth, getAllHospitals);
router.get('/pending', protect, adminAuth, getPendingHospitals);
router.put('/:id/approve', protect, adminAuth, approveHospital);
router.put('/:id/reject', protect, adminAuth, rejectHospital);
router.delete('/:id', protect, adminAuth, deleteHospital);

module.exports = router;
