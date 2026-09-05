const express = require('express');
const router = express.Router();
const {
  getLoans,
  getLoanById,
  disburseLoan,
  getLoanEMISchedule,
  getClosureSummary,
  runOverdueCheck
} = require('../controllers/loanController');
const { protect, authorize } = require('../middleware/auth');

router.get('/', protect, getLoans);
router.post('/check-overdue', protect, authorize('admin', 'finance'), runOverdueCheck);
router.get('/:id', protect, getLoanById);
router.post('/:id/disburse', protect, authorize('admin', 'finance'), disburseLoan);
router.get('/:id/emi-schedule', protect, getLoanEMISchedule);
router.get('/:id/closure-summary', protect, getClosureSummary);

module.exports = router;
