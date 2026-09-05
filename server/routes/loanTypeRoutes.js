const express = require('express');
const router = express.Router();
const {
  getLoanTypes,
  getLoanTypeById,
  createLoanType,
  updateLoanType,
  deleteLoanType
} = require('../controllers/loanTypeController');
const { protect, authorize } = require('../middleware/auth');

router.get('/', getLoanTypes);
router.get('/:id', getLoanTypeById);
router.post('/', protect, authorize('admin'), createLoanType);
router.put('/:id', protect, authorize('admin'), updateLoanType);
router.delete('/:id', protect, authorize('admin'), deleteLoanType);

module.exports = router;
