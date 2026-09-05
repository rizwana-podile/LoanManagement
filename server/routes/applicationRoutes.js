const express = require('express');
const router = express.Router();
const {
  applyLoan,
  getApplications,
  getApplicationById,
  assignOfficer,
  addVerificationNote,
  verifyApplicationDocument,
  requestDocuments,
  approveApplication,
  rejectApplication
} = require('../controllers/applicationController');
const { protect, authorize } = require('../middleware/auth');

router.post('/', protect, applyLoan);
router.get('/', protect, getApplications);
router.get('/:id', protect, getApplicationById);

// Review actions
router.post('/:id/assign', protect, authorize('admin'), assignOfficer);
router.post('/:id/notes', protect, authorize('admin', 'officer'), addVerificationNote);
router.put('/:id/documents/:docId', protect, authorize('admin', 'officer'), verifyApplicationDocument);
router.post('/:id/request-documents', protect, authorize('admin', 'officer'), requestDocuments);
router.post('/:id/approve', protect, authorize('admin', 'officer'), approveApplication);
router.post('/:id/reject', protect, authorize('admin', 'officer'), rejectApplication);

module.exports = router;
