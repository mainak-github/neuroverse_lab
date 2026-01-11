const express = require('express');
const router = express.Router();
const {
  getUserTests,
  getUserTestDetails,
  getUserCategories,
  getUserLocations,
} = require('../controller/userTests.controller');

// ⭐ FIXED ROUTES - Remove '/tests' prefix
// These are already mounted at /api/nueroverse/users/tests

router.get('/categories', getUserCategories);     // /api/nueroverse/users/tests/categories
router.get('/locations', getUserLocations);       // /api/nueroverse/users/tests/locations  
router.get('/:testId', getUserTestDetails);       // /api/nueroverse/users/tests/123
router.get('/', getUserTests);                    // /api/nueroverse/users/tests

module.exports = router;
