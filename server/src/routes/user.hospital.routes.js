const express = require('express');
const router = express.Router();

const {
  getHospitals,
  getHospitalById,
  getHospitalCities,
  getHospitalTypes,
} = require('../controller/user.hospital.controller');

// Base path in app.js: /api/nueroverse/users/hospitals

// List with filters
router.get('/', getHospitals);

// Single hospital details
router.get('/:id', getHospitalById);

// Filters
router.get('/filters/cities', getHospitalCities); // optional alternative path
router.get('/filters/types', getHospitalTypes);

// Or if you prefer shorter paths like in frontend example:
/*
router.get('/cities', getHospitalCities);
router.get('/types', getHospitalTypes);
*/

module.exports = router;
