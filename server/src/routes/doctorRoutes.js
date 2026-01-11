const express = require('express');
const router = express.Router();
const { body, validationResult } = require('express-validator');
const {
  registerDoctor,
  loginDoctor,
  getDoctorProfile,
  updateDoctorProfile,
  changePassword,
  getDoctorStats,
  downloadDocument,
  verifyDoctorAccount,
  updateActivity,
} = require('../controller/doctor.controller');
const { protect, doctorAuth } = require('../middleware/auth.middleware');
const upload = require('../middleware/upload');

// =============================================================================
// VALIDATION MIDDLEWARE
// =============================================================================

/**
 * Middleware to handle validation errors
 */
const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    // Clean up uploaded files if validation fails
    if (req.files) {
      const fs = require('fs');
      Object.values(req.files).forEach(fileArray => {
        fileArray.forEach(file => {
          if (fs.existsSync(file.path)) {
            fs.unlinkSync(file.path);
          }
        });
      });
    }
    
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors: errors.array().map(err => ({
        field: err.path,
        message: err.msg,
        value: err.value,
      })),
    });
  }
  next();
};

// =============================================================================
// VALIDATION RULES
// =============================================================================

/**
 * Registration Validation Rules
 */
const registerValidation = [
  body('firstName')
    .trim()
    .notEmpty().withMessage('First name is required')
    .isLength({ min: 2, max: 50 }).withMessage('First name must be between 2 and 50 characters')
    .matches(/^[a-zA-Z\s]+$/).withMessage('First name can only contain letters'),
  
  body('lastName')
    .trim()
    .notEmpty().withMessage('Last name is required')
    .isLength({ min: 2, max: 50 }).withMessage('Last name must be between 2 and 50 characters')
    .matches(/^[a-zA-Z\s]+$/).withMessage('Last name can only contain letters'),
  
  body('email')
    .trim()
    .notEmpty().withMessage('Email is required')
    .isEmail().withMessage('Please enter a valid email address')
    .normalizeEmail(),
  
  body('phone')
    .trim()
    .notEmpty().withMessage('Phone number is required')
    .matches(/^[+]?[(]?[0-9]{1,4}[)]?[-\s.]?[(]?[0-9]{1,4}[)]?[-\s.]?[0-9]{1,9}$/)
    .withMessage('Please enter a valid phone number'),
  
  body('dateOfBirth')
    .notEmpty().withMessage('Date of birth is required')
    .isISO8601().withMessage('Please enter a valid date')
    .custom((value) => {
      const age = Math.floor((new Date() - new Date(value)) / 31557600000);
      if (age < 21) {
        throw new Error('Doctor must be at least 21 years old');
      }
      if (age > 100) {
        throw new Error('Please enter a valid date of birth');
      }
      return true;
    }),
  
  body('gender')
    .notEmpty().withMessage('Gender is required')
    .isIn(['male', 'female', 'other']).withMessage('Gender must be male, female, or other'),
  
  body('address')
    .trim()
    .notEmpty().withMessage('Address is required')
    .isLength({ min: 10, max: 500 }).withMessage('Address must be between 10 and 500 characters'),
  
  body('medicalLicenseNumber')
    .trim()
    .notEmpty().withMessage('Medical license number is required')
    .isLength({ min: 5, max: 50 }).withMessage('License number must be between 5 and 50 characters')
    .matches(/^[A-Z0-9-]+$/i).withMessage('License number can only contain letters, numbers, and hyphens'),
  
  body('specialization')
    .trim()
    .notEmpty().withMessage('Specialization is required')
    .isLength({ min: 2, max: 100 }).withMessage('Specialization must be between 2 and 100 characters'),
  
  body('yearsOfExperience')
    .notEmpty().withMessage('Years of experience is required')
    .isInt({ min: 0, max: 60 }).withMessage('Years of experience must be between 0 and 60'),
  
  body('qualification')
    .trim()
    .notEmpty().withMessage('Qualification is required')
    .isLength({ min: 2, max: 100 }).withMessage('Qualification must be between 2 and 100 characters'),
  
  body('hospital')
    .trim()
    .notEmpty().withMessage('Hospital/Clinic name is required')
    .isLength({ min: 2, max: 200 }).withMessage('Hospital name must be between 2 and 200 characters'),
  
  body('department')
    .trim()
    .notEmpty().withMessage('Department is required')
    .isLength({ min: 2, max: 100 }).withMessage('Department must be between 2 and 100 characters'),
  
  body('password')
    .notEmpty().withMessage('Password is required')
    .isLength({ min: 8, max: 128 }).withMessage('Password must be between 8 and 128 characters')
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/).withMessage('Password must contain at least one uppercase letter, one lowercase letter, and one number'),
  
  body('confirmPassword')
    .notEmpty().withMessage('Please confirm your password')
    .custom((value, { req }) => {
      if (value !== req.body.password) {
        throw new Error('Passwords do not match');
      }
      return true;
    }),
];

/**
 * Login Validation Rules
 */
const loginValidation = [
  body('email')
    .trim()
    .notEmpty().withMessage('Email is required')
    .isEmail().withMessage('Please enter a valid email address')
    .normalizeEmail(),
  
  body('password')
    .notEmpty().withMessage('Password is required'),
];

/**
 * Update Profile Validation Rules
 */
const updateProfileValidation = [
  body('phone')
    .optional()
    .trim()
    .matches(/^[+]?[(]?[0-9]{1,4}[)]?[-\s.]?[(]?[0-9]{1,4}[)]?[-\s.]?[0-9]{1,9}$/)
    .withMessage('Please enter a valid phone number'),
  
  body('address')
    .optional()
    .trim()
    .isLength({ min: 10, max: 500 }).withMessage('Address must be between 10 and 500 characters'),
  
  body('hospital')
    .optional()
    .trim()
    .isLength({ min: 2, max: 200 }).withMessage('Hospital name must be between 2 and 200 characters'),
  
  body('department')
    .optional()
    .trim()
    .isLength({ min: 2, max: 100 }).withMessage('Department must be between 2 and 100 characters'),
  
  body('emailNotifications')
    .optional()
    .isBoolean().withMessage('Email notifications must be true or false'),
  
  body('smsNotifications')
    .optional()
    .isBoolean().withMessage('SMS notifications must be true or false'),
];

/**
 * Change Password Validation Rules
 */
const changePasswordValidation = [
  body('currentPassword')
    .notEmpty().withMessage('Current password is required'),
  
  body('newPassword')
    .notEmpty().withMessage('New password is required')
    .isLength({ min: 8, max: 128 }).withMessage('New password must be between 8 and 128 characters')
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/).withMessage('New password must contain at least one uppercase letter, one lowercase letter, and one number')
    .custom((value, { req }) => {
      if (value === req.body.currentPassword) {
        throw new Error('New password must be different from current password');
      }
      return true;
    }),
  
  body('confirmPassword')
    .notEmpty().withMessage('Please confirm your new password')
    .custom((value, { req }) => {
      if (value !== req.body.newPassword) {
        throw new Error('Passwords do not match');
      }
      return true;
    }),
];

// =============================================================================
// PUBLIC ROUTES
// =============================================================================

/**
 * @route   POST /api/doctors/register
 * @desc    Register a new doctor with documents and profile picture
 * @access  Public
 */
router.post(
  '/register',
  upload.fields([
    { name: 'profilePicture', maxCount: 1 },
    { name: 'licenseDocument', maxCount: 1 },
    { name: 'degreeDocument', maxCount: 1 },
    { name: 'idDocument', maxCount: 1 },
  ]),
  registerValidation,
  handleValidationErrors,
  registerDoctor
);

/**
 * @route   POST /api/doctors/login
 * @desc    Login doctor and get JWT token
 * @access  Public
 */
router.post(
  '/login',
  loginValidation,
  handleValidationErrors,
  loginDoctor
);

// =============================================================================
// PROTECTED ROUTES (DOCTOR ONLY)
// =============================================================================

/**
 * @route   GET /api/doctors/profile
 * @desc    Get current doctor profile
 * @access  Private (Doctor)
 */
router.get(
  '/profile',
  protect,
  doctorAuth,
  getDoctorProfile
);

/**
 * @route   PUT /api/doctors/profile
 * @desc    Update doctor profile
 * @access  Private (Doctor)
 */
router.put(
  '/profile',
  protect,
  doctorAuth,
  updateProfileValidation,
  handleValidationErrors,
  updateDoctorProfile
);

/**
 * @route   PUT /api/doctors/change-password
 * @desc    Change doctor password
 * @access  Private (Doctor)
 */
router.put(
  '/change-password',
  protect,
  doctorAuth,
  changePasswordValidation,
  handleValidationErrors,
  changePassword
);

/**
 * @route   GET /api/doctors/stats
 * @desc    Get doctor statistics
 * @access  Private (Doctor)
 */
router.get(
  '/stats',
  protect,
  doctorAuth,
  getDoctorStats
);

/**
 * @route   GET /api/doctors/documents/:type
 * @desc    Download doctor document (license, degree, id, profile)
 * @access  Private (Doctor)
 * @param   {string} type - Document type (license, degree, id, profile)
 */
router.get(
  '/documents/:type',
  protect,
  doctorAuth,
  downloadDocument
);

/**
 * @route   PUT /api/doctors/update-activity
 * @desc    Update last active timestamp
 * @access  Private (Doctor)
 */
router.put(
  '/update-activity',
  protect,
  doctorAuth,
  updateActivity
);

// =============================================================================
// ADMIN ROUTES (Optional - for admin to verify doctors)
// =============================================================================

/**
 * @route   PUT /api/doctors/verify/:id
 * @desc    Verify doctor account (Admin only)
 * @access  Private (Admin)
 */
router.put(
  '/verify/:id',
  protect,
  // adminAuth, // Uncomment when you have admin auth middleware
  verifyDoctorAccount
);

// =============================================================================
// ERROR HANDLING FOR INVALID ROUTES
// =============================================================================

router.use((req, res) => {
  res.status(404).json({
    success: false,
    message: 'Doctor API route not found',
    availableRoutes: {
      public: [
        'POST /api/doctors/register',
        'POST /api/doctors/login',
      ],
      protected: [
        'GET /api/doctors/profile',
        'PUT /api/doctors/profile',
        'PUT /api/doctors/change-password',
        'GET /api/doctors/stats',
        'GET /api/doctors/documents/:type',
        'PUT /api/doctors/update-activity',
      ],
    },
  });
});

module.exports = router;
