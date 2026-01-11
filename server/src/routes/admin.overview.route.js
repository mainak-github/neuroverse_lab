const express = require('express');
const router = express.Router();
const { getAdminOverview } = require('../controller/admin.overview.controller');
// const { verifyAdmin } = require('../middleware/auth.middleware'); // if you have auth middleware

// GET /api/nueroverse/admin/overview
router.get('/overview', /*verifyAdmin,*/ getAdminOverview);

module.exports = router;
