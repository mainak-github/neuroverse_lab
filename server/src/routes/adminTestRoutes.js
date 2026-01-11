const express = require('express');
const router = express.Router();
const {
  createTest,
  getAllTests,
  getTestById,
  updateTest,
  deleteTest,
  linkTestToLocations,
  getTestLocations,
  createTestCategory,
  getAllCategories,
  updateTestCategory,
  deleteTestCategory,
  createLabLocation,
  getAllLocations,
  deleteLabLocation,
  createTestParameter,
  getTestParameters,
} = require('../controller/test.controller');
const { protect, adminAuth } = require('../middleware/auth.middleware');

// Apply middleware to ALL routes
router.use(protect, adminAuth);

// Test Routes
router.get('/tests', getAllTests);
router.get('/tests/:id', getTestById);
router.post('/tests', createTest);
router.put('/tests/:id', updateTest);
router.delete('/tests/:id', deleteTest);

// ⭐ Test-Location Mapping
router.post('/tests/:testId/locations', linkTestToLocations);
router.get('/tests/:testId/locations', getTestLocations);

// Test Parameters
router.get('/tests/:testId/parameters', getTestParameters);
router.post('/tests/:testId/parameters', createTestParameter);

// Category Routes
router.get('/categories', getAllCategories);
router.post('/categories', createTestCategory);
router.put('/categories/:id', updateTestCategory);
router.delete('/categories/:id', deleteTestCategory);

// Location Routes
router.get('/locations', getAllLocations);
router.post('/locations', createLabLocation);
router.delete('/locations/:id', deleteLabLocation); // ⭐ NEW

module.exports = router;