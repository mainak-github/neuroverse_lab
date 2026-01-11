const express = require('express');
const router = express.Router();
const {
  // Tests
  createHospitalTest,
  getAllHospitalTests,
  getHospitalTestById,
  updateHospitalTest,
  deleteHospitalTest,
  linkTestToLocations,
  getTestLocations,
  
  // Categories (Hierarchical)
  createTestCategory,
  getAllCategories,
  getCategoryTree,
  getSubcategories,
  updateTestCategory,
  deleteTestCategory,
  
  // Locations
  createLabLocation,
  getAllLocations,
  updateLabLocation,
  deleteLabLocation,
  
  // Test Parameters
  createTestParameter,
  getTestParameters,
  updateTestParameter,
  deleteTestParameter,
} = require('../controller/hospitalTest.controller');
const { protect, hospitalAuth } = require('../middleware/auth.middleware');

// Apply middleware to ALL routes (Hospital only)
router.use(protect, hospitalAuth);

// ==================== TEST ROUTES ====================
router.route('/tests')
  .get(getAllHospitalTests)
  .post(createHospitalTest);

router.route('/tests/:id')
  .get(getHospitalTestById)
  .put(updateHospitalTest)
  .delete(deleteHospitalTest);

// Test-Location Mapping
router.post('/tests/link-locations', linkTestToLocations);
router.get('/tests/:testId/locations', getTestLocations);

// Test Parameters
router.route('/tests/:testId/parameters')
  .get(getTestParameters)
  .post(createTestParameter);

router.route('/parameters/:id')
  .put(updateTestParameter)
  .delete(deleteTestParameter);

// ==================== CATEGORY ROUTES (HIERARCHICAL) ====================
router.route('/categories')
  .get(getAllCategories)        // Get all categories (flat or with tree)
  .post(createTestCategory);    // Create category (with parent support)

router.get('/categories/tree', getCategoryTree);  // Get category tree structure

router.get('/categories/:parentId/subcategories', getSubcategories);  // Get subcategories

router.route('/categories/:id')
  .put(updateTestCategory)      // Update category (can change parent)
  .delete(deleteTestCategory);  // Delete category (check children first)

// ==================== LOCATION ROUTES ====================
router.route('/locations')
  .get(getAllLocations)
  .post(createLabLocation);

router.route('/locations/:id')
  .put(updateLabLocation)
  .delete(deleteLabLocation);

module.exports = router;
