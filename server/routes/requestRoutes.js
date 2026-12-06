const express = require('express');
const router = express.Router();
const { createRequest, getRequests, getRequestById, updateRequest, getVolunteerRequests } = require('../controllers/requestController');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');

router.route('/')
  .get(protect, getRequests)
  .post(protect, authorize('citizen'), createRequest);

router.get('/volunteer/my', protect, authorize('volunteer'), getVolunteerRequests);

router.route('/:id')
  .get(protect, getRequestById)
  .put(protect, authorize('citizen', 'admin'), updateRequest);

module.exports = router;
