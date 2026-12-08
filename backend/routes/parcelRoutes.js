const express = require('express');
const {
  createParcel,
  getMyParcels,
  cancelParcel,
  updateParcelStatus
} = require('../controllers/parcelController');
const authGuard = require('../middleware/authGuard');
const authorize = require('../middleware/authorize');
const validateParcel = require('../middleware/validateParcel');

const router = express.Router();

router.post('/', authGuard, authorize('customer'), validateParcel, createParcel);
router.get('/my', authGuard, authorize('customer'), getMyParcels);
router.patch('/:id/cancel', authGuard, authorize('customer'), cancelParcel);
router.patch('/:id/status', authGuard, authorize('agent'), updateParcelStatus);

module.exports = router;
