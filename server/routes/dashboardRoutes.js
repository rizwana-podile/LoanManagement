const express = require('express');
const router = express.Router();
const {
  getAdminDashboard,
  getCustomerDashboard,
  getOfficerDashboard,
  getFinanceDashboard
} = require('../controllers/dashboardController');
const { protect, authorize } = require('../middleware/auth');

router.get('/admin', protect, authorize('admin'), getAdminDashboard);
router.get('/customer', protect, authorize('customer'), getCustomerDashboard);
router.get('/officer', protect, authorize('officer', 'admin'), getOfficerDashboard);
router.get('/finance', protect, authorize('finance', 'admin'), getFinanceDashboard);

module.exports = router;
