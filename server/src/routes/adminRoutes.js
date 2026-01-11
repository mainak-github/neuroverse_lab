const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const {
  registerAdmin,
  loginAdmin,
  getAdminProfile,
  getPendingDoctors,
  approveDoctor,
  rejectDoctor,
  getAllDoctors,
  getAllUsers,
  getDashboardStats,
  changePassword,
} = require('../controller/admin.controller');
const { protect, adminAuth, superAdminAuth } = require('../middleware/auth.middleware');

// Validation
const registerValidation = [
  body('email').isEmail().withMessage('Please enter a valid email'),
  body('password').isLength({ min: 8 }).withMessage('Password must be at least 8 characters'),
  body('name').notEmpty().withMessage('Name is required'),
];

// ==================== PUBLIC ROUTES ====================
// These routes DON'T require authentication
router.post('/login', loginAdmin);

// ==================== PROTECTED ROUTES (Admin Auth Required) ====================
// All routes below require authentication + admin role

// Admin profile routes
router.get('/profile', protect, adminAuth, getAdminProfile);
router.put('/change-password', protect, adminAuth, changePassword);

// Doctor management routes
router.get('/doctors/pending', protect, adminAuth, getPendingDoctors);
router.get('/doctors', protect, adminAuth, getAllDoctors);
router.put('/doctors/:id/approve', protect, adminAuth, approveDoctor);
router.put('/doctors/:id/reject', protect, adminAuth, rejectDoctor);

// User management routes
router.get('/users', protect, adminAuth, getAllUsers);

// Statistics route
router.get('/stats', protect, adminAuth, getDashboardStats);

// ==================== SUPER ADMIN ONLY ROUTES ====================
// Register new admin (only super admin can do this)
router.post('/register', protect, adminAuth, superAdminAuth, registerValidation, registerAdmin);

module.exports = router;
