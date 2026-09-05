const express = require('express');
const router = express.Router();
const { getReport } = require('../controllers/reportController');
const { protect, authorize } = require('../middleware/auth');

router.get('/:reportType', protect, authorize('admin', 'finance', 'officer'), getReport);

module.exports = router;
