const express = require('express');
const router = express.Router();
const { createDistribution, getDistributions, getDistributionStats } = require('../controllers/distributionController');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');

router.get('/stats', protect, authorize('admin'), getDistributionStats);
router.route('/')
  .get(protect, authorize('admin'), getDistributions)
  .post(protect, authorize('admin'), createDistribution);

module.exports = router;
