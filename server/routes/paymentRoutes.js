const express = require('express');
const router = express.Router();
const {
  initiatePayment,
  confirmPayment,
  getPayments,
  getPaymentById,
  getCustomerPayments
} = require('../controllers/paymentController');
const { protect, authorize } = require('../middleware/auth');

router.post('/initiate', protect, initiatePayment);
router.post('/confirm', protect, confirmPayment);
router.get('/my-history', protect, getCustomerPayments);
router.get('/', protect, authorize('admin', 'finance'), getPayments);
router.get('/:id', protect, getPaymentById);

module.exports = router;
