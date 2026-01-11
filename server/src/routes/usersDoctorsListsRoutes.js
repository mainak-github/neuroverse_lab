const express = require('express');
const router = express.Router();
const {
  getUserDoctors,
  getUserDoctorDetails,
} = require('../controller/userDoctorslists.controller');

// List all active doctors (with filters)
router.get('/', getUserDoctors);

// Get doctor profile by id
router.get('/:doctorId', getUserDoctorDetails);

module.exports = router;
