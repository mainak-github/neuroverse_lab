const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const {
  registerDoctor,
  getAllHospitalDoctors,
  getHospitalDoctorById,
  updateDoctor,
  deleteDoctor,
  approveDoctor,
  rejectDoctor,
  getHospitalDoctorStatistics,
} = require('../controller/hospitalDoctor.controller');
const { protect } = require('../middleware/auth.middleware');

// =============================================================================
// MULTER CONFIGURATION FOR FILE UPLOADS
// =============================================================================

// Ensure uploads directory exists
const uploadDir = path.join(__dirname, '../../uploads/doctors');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
  console.log('✅ Created uploads/doctors directory');
}

// Configure storage
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    const ext = path.extname(file.originalname);
    const fieldName = file.fieldname;
    cb(null, `${fieldName}-${uniqueSuffix}${ext}`);
  }
});

// File filter
const fileFilter = (req, file, cb) => {
  // Allow images and PDFs
  const allowedTypes = /jpeg|jpg|png|pdf/;
  const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
  const mimetype = allowedTypes.test(file.mimetype);

  if (mimetype && extname) {
    return cb(null, true);
  } else {
    cb(new Error('Only images (JPEG, JPG, PNG) and PDF files are allowed!'));
  }
};

// Configure multer
const upload = multer({
  storage: storage,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB max file size
  },
  fileFilter: fileFilter,
});

// Multiple file upload fields
const uploadFields = upload.fields([
  { name: 'profilePicture', maxCount: 1 },
  { name: 'licenseDocument', maxCount: 1 },
  { name: 'degreeDocument', maxCount: 1 },
  { name: 'idDocument', maxCount: 1 },
]);

// =============================================================================
// ROUTES
// =============================================================================

/**
 * @route   POST /api/nueroverse/hospital/doctor-management/doctors
 * @desc    Register new doctor
 * @access  Private (Hospital)
 */
router.post('/doctors', protect, uploadFields, registerDoctor);

/**
 * @route   GET /api/nueroverse/hospital/doctor-management/doctors
 * @desc    Get all doctors for hospital
 * @access  Private (Hospital)
 */
router.get('/doctors', protect, getAllHospitalDoctors);

/**
 * @route   GET /api/nueroverse/hospital/doctor-management/doctors/statistics
 * @desc    Get doctor statistics
 * @access  Private (Hospital)
 */
router.get('/doctors/statistics', protect, getHospitalDoctorStatistics);

/**
 * @route   GET /api/nueroverse/hospital/doctor-management/doctors/:id
 * @desc    Get doctor by ID
 * @access  Private (Hospital)
 */
router.get('/doctors/:id', protect, getHospitalDoctorById);

/**
 * @route   PUT /api/nueroverse/hospital/doctor-management/doctors/:id
 * @desc    Update doctor
 * @access  Private (Hospital)
 */
router.put('/doctors/:id', protect, updateDoctor);

/**
 * @route   DELETE /api/nueroverse/hospital/doctor-management/doctors/:id
 * @desc    Delete doctor
 * @access  Private (Hospital)
 */
router.delete('/doctors/:id', protect, deleteDoctor);

/**
 * @route   PUT /api/nueroverse/hospital/doctor-management/doctors/:id/approve
 * @desc    Approve doctor
 * @access  Private (Hospital)
 */
router.put('/doctors/:id/approve', protect, approveDoctor);

/**
 * @route   PUT /api/nueroverse/hospital/doctor-management/doctors/:id/reject
 * @desc    Reject doctor
 * @access  Private (Hospital)
 */
router.put('/doctors/:id/reject', protect, rejectDoctor);

// =============================================================================
// ERROR HANDLING MIDDLEWARE FOR MULTER
// =============================================================================

router.use((error, req, res, next) => {
  if (error instanceof multer.MulterError) {
    if (error.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({
        success: false,
        message: 'File too large. Maximum size is 5MB.',
      });
    }
    return res.status(400).json({
      success: false,
      message: error.message,
    });
  }
  
  if (error) {
    return res.status(400).json({
      success: false,
      message: error.message,
    });
  }
  
  next();
});

module.exports = router;
