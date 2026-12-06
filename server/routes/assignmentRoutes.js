const express = require('express');
const router = express.Router();
const { createAssignment, acceptAssignment, getAssignments, updateAssignment, getVolunteerStats } = require('../controllers/assignmentController');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');

router.get('/stats', protect, authorize('volunteer'), getVolunteerStats);
router.post('/accept', protect, authorize('volunteer'), acceptAssignment);
router.route('/')
  .get(protect, authorize('admin', 'volunteer'), getAssignments)
  .post(protect, authorize('admin'), createAssignment);
router.put('/:id', protect, authorize('admin', 'volunteer'), updateAssignment);

module.exports = router;
