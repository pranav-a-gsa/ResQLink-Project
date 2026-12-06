const express = require('express');
const router = express.Router();
const { createOrUpdateProfile, getMyProfile, getVolunteers, getAvailableVolunteers, getVolunteerById, updateVolunteerProfile, updateAvailability } = require('../controllers/volunteerController');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');

router.get('/available', protect, authorize('admin'), getAvailableVolunteers);
router.get('/profile', protect, authorize('volunteer'), getMyProfile);
router.post('/profile', protect, authorize('volunteer'), createOrUpdateProfile);
router.put('/availability', protect, authorize('volunteer'), updateAvailability);
router.get('/', protect, authorize('admin'), getVolunteers);
router.put('/:id', protect, authorize('admin'), updateVolunteerProfile);
router.get('/:id', protect, authorize('admin'), getVolunteerById);

module.exports = router;
