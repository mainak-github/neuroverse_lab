const express = require('express');
const router = express.Router();
const {
  // Tests
  createTest,
  getAllTests,
  getTestById,
  updateTest,
  deleteTest,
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
  deleteLabLocation,
  
  // Test Parameters
  createTestParameter,
  getTestParameters,
  
} = require('../controller/test.controller');
const { protect, adminAuth } = require('../middleware/auth.middleware');

// Apply middleware to ALL routes
router.use(protect, adminAuth);

// ==================== TEST ROUTES ====================
router.route('/tests')
  .get(getAllTests)
  .post(createTest);

router.route('/tests/:id')
  .get(getTestById)
  .put(updateTest)
  .delete(deleteTest);

// Test-Location Mapping
router.post('/tests/:testId/locations', linkTestToLocations);
router.get('/tests/:testId/locations', getTestLocations);

// Test Parameters
router.route('/tests/:testId/parameters')
  .get(getTestParameters)
  .post(createTestParameter);

// ==================== CATEGORY ROUTES (HIERARCHICAL) ====================
router.route('/categories')
  .get(getAllCategories)        // Get all categories (flat or with tree)
  .post(createTestCategory);    // Create category (with parent support)

router.get('/categories/tree', getCategoryTree);  // ⭐ Get category tree structure

router.get('/categories/:parentId/subcategories', getSubcategories);  // ⭐ Get subcategories

router.route('/categories/:id')
  .put(updateTestCategory)      // Update category (can change parent)
  .delete(deleteTestCategory);  // Delete category (check children first)

// ==================== LOCATION ROUTES ====================
router.route('/locations')
  .get(getAllLocations)
  .post(createLabLocation);

router.delete('/locations/:id', deleteLabLocation);  // ⭐ Delete location

module.exports = router;
