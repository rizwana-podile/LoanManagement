const express = require('express');
const router = express.Router();
const {
  getProfile,
  updateProfile,
  uploadDocument,
  getAllCustomers,
  getCustomerById,
  verifyKycDocument
} = require('../controllers/customerController');
const { protect, authorize } = require('../middleware/auth');

router.get('/profile', protect, getProfile);
router.put('/profile', protect, updateProfile);
router.post('/documents', protect, uploadDocument);

// Admin & Staff operations
router.get('/', protect, authorize('admin', 'officer', 'finance'), getAllCustomers);
router.get('/:id', protect, authorize('admin', 'officer', 'finance'), getCustomerById);
router.put('/:id/documents/:docId', protect, authorize('admin', 'officer'), verifyKycDocument);

module.exports = router;
