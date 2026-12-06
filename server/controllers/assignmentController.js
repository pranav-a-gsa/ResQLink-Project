const VolunteerAssignment = require('../models/VolunteerAssignment');
const VolunteerProfile = require('../models/VolunteerProfile');
const AssistanceRequest = require('../models/AssistanceRequest');

// @desc    Create a volunteer assignment
// @route   POST /api/assignments
const createAssignment = async (req, res) => {
  try {
    const { volunteerId, requestId, taskDescription, priority } = req.body;

    // Check if volunteer exists and is available
    const volunteer = await VolunteerProfile.findOne({ user: volunteerId });
    if (!volunteer) {
      return res.status(404).json({ message: 'Volunteer profile not found' });
    }
    if (volunteer.availability !== 'Available' || !volunteer.isActive) {
      return res.status(409).json({ message: 'Volunteer is not currently available' });
    }

    const request = await AssistanceRequest.findById(requestId);
    if (!request) {
      return res.status(404).json({ message: 'Assistance request not found' });
    }
    if (!['Pending', 'Verified'].includes(request.status) || request.assignedVolunteer) {
      return res.status(409).json({ message: 'Assistance request has already been assigned or is no longer available' });
    }

    // Create assignment
    const assignment = await VolunteerAssignment.create({
      volunteer: volunteerId,
      request: requestId,
      taskDescription,
      assignedBy: req.user._id,
      priority: priority || 'Normal'
    });

    // Update volunteer availability
    volunteer.availability = 'Assigned';
    await volunteer.save();

    // Update request status and append its lifecycle event.
    request.status = 'Assigned';
    request.assignedVolunteer = volunteerId;
    request.statusHistory.push({ status: 'Assigned', changedBy: req.user._id, note: 'Volunteer assigned by an administrator' });
    await request.save();

    const populated = await assignment.populate([
      { path: 'volunteer', select: 'name email phone' },
      { path: 'request' },
      { path: 'assignedBy', select: 'name' }
    ]);

    res.status(201).json(populated);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

// @desc    Atomically claim an available request as the signed-in volunteer
// @route   POST /api/assignments/accept
const acceptAssignment = async (req, res) => {
  let profileClaimed = false;
  let requestClaimed = false;
  let previousRequestStatus;
  let createdAssignment;
  let assignmentTime;
  try {
    const { requestId } = req.body;
    if (!requestId) return res.status(400).json({ message: 'Request ID is required' });

    const profile = await VolunteerProfile.findOneAndUpdate(
      { user: req.user._id, availability: 'Available', isActive: true },
      { $set: { availability: 'Assigned' } },
      { new: true }
    );
    if (!profile) return res.status(409).json({ message: 'Your volunteer profile is not available for a new assignment' });
    profileClaimed = true;

    const existingRequest = await AssistanceRequest.findById(requestId).select('status');
    if (!existingRequest) {
      await VolunteerProfile.updateOne({ user: req.user._id, availability: 'Assigned' }, { $set: { availability: 'Available' } });
      return res.status(404).json({ message: 'Assistance request not found' });
    }
    previousRequestStatus = existingRequest.status;

    const request = await AssistanceRequest.findOneAndUpdate(
      { _id: requestId, status: { $in: ['Pending', 'Verified'] }, assignedVolunteer: { $in: [null] } },
      { $set: { status: 'Assigned', assignedVolunteer: req.user._id } },
      { new: true }
    );
    if (!request) {
      await VolunteerProfile.updateOne({ user: req.user._id, availability: 'Assigned' }, { $set: { availability: 'Available' } });
      return res.status(409).json({ message: 'This request has already been assigned or is no longer available' });
    }
    requestClaimed = true;

    const assignment = await VolunteerAssignment.create({
      volunteer: req.user._id,
      request: request._id,
      taskDescription: `Handle ${request.requestType} request: ${request.description}`,
      assignedBy: req.user._id,
      priority: request.priority || 'Normal'
    });
    createdAssignment = assignment;
    assignmentTime = assignment.assignedDate || new Date();
    await AssistanceRequest.updateOne(
      { _id: request._id, assignedVolunteer: req.user._id, status: 'Assigned' },
      { $push: { statusHistory: { status: 'Assigned', changedAt: assignmentTime, changedBy: req.user._id, note: 'Task accepted by a volunteer' } } }
    );
    const populated = await assignment.populate([
      { path: 'volunteer', select: 'name email phone' },
      { path: 'request' },
      { path: 'assignedBy', select: 'name' }
    ]);
    return res.status(201).json(populated);
  } catch (error) {
    if (createdAssignment) await VolunteerAssignment.deleteOne({ _id: createdAssignment._id });
    if (requestClaimed) {
      await AssistanceRequest.updateOne(
        { _id: req.body.requestId, assignedVolunteer: req.user._id, status: 'Assigned' },
        { $set: { status: previousRequestStatus, assignedVolunteer: null }, $pull: { statusHistory: { status: 'Assigned', changedBy: req.user._id, changedAt: assignmentTime, note: 'Task accepted by a volunteer' } } }
      );
    }
    if (profileClaimed) {
      await VolunteerProfile.updateOne({ user: req.user._id, availability: 'Assigned' }, { $set: { availability: 'Available' } });
    }
    return res.status(400).json({ message: error.message });
  }
};

// @desc    Get assignments (filtered by role)
// @route   GET /api/assignments
const getAssignments = async (req, res) => {
  try {
    const { status, volunteerId, page = 1, limit = 20 } = req.query;
    const query = {};

    if (req.user.role === 'volunteer') {
      // The caller cannot widen their own results by supplying another ID.
      query.volunteer = req.user._id;
    } else {
      if (status) query.status = status;
      if (volunteerId) query.volunteer = volunteerId;
    }

    const total = await VolunteerAssignment.countDocuments(query);
    const assignments = await VolunteerAssignment.find(query)
      .populate('volunteer', 'name email phone')
      .populate('request')
      .populate('assignedBy', 'name')
      .sort({ assignedDate: -1 })
      .skip((page - 1) * limit)
      .limit(parseInt(limit));

    res.json({
      assignments,
      total,
      page: parseInt(page),
      pages: Math.ceil(total / limit)
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Update assignment status
// @route   PUT /api/assignments/:id
const updateAssignment = async (req, res) => {
  try {
    const assignment = await VolunteerAssignment.findById(req.params.id);
    if (!assignment) {
      return res.status(404).json({ message: 'Assignment not found' });
    }

    const oldStatus = assignment.status;

    // Volunteers can only update their own assignments (and only status)
    if (req.user.role === 'volunteer') {
      if (assignment.volunteer.toString() !== req.user._id.toString()) {
        return res.status(403).json({ message: 'Not authorized to update this assignment' });
      }
      const nextStatus = req.body.status;
      const validTransition =
        (oldStatus === 'Assigned' && nextStatus === 'In Progress') ||
        (oldStatus === 'In Progress' && nextStatus === 'Completed');
      if (Object.keys(req.body).some(field => field !== 'status') || !validTransition) {
        return res.status(400).json({ message: 'Volunteers may only move their own assignments from Assigned to In Progress, then Completed' });
      }
      assignment.status = nextStatus;
    } else {
      Object.assign(assignment, req.body);
    }

    if (req.body.status === 'Completed') {
      assignment.completionDate = new Date();
    }

    const updated = await assignment.save();
    if (req.body.status && req.body.status !== oldStatus) {
      const request = await AssistanceRequest.findById(assignment.request);
      if (request && request.status !== req.body.status) {
        request.status = req.body.status;
        if (req.body.status === 'Completed') request.resolvedAt = new Date();
        request.statusHistory.push({
          status: req.body.status,
          changedBy: req.user._id,
          note: req.body.status === 'In Progress' ? 'Volunteer started work on the assignment' : req.body.status === 'Completed' ? 'Volunteer completed the assignment' : `Request status changed to ${req.body.status}`
        });
        await request.save();
      }
      if (req.body.status === 'Completed') {
        const profile = await VolunteerProfile.findOne({ user: assignment.volunteer });
        if (profile) {
          profile.completedAssignments += 1;
          profile.availability = 'Available';
          await profile.save();
        }
      }
    }
    const populated = await updated.populate([
      { path: 'volunteer', select: 'name email phone' },
      { path: 'request' },
      { path: 'assignedBy', select: 'name' }
    ]);

    res.json(populated);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

// @desc    Get volunteer task statistics
// @route   GET /api/assignments/stats
const getVolunteerStats = async (req, res) => {
  try {
    const volunteerId = req.user._id;

    const assigned = await VolunteerAssignment.countDocuments({ volunteer: volunteerId, status: 'Assigned' });
    const inProgress = await VolunteerAssignment.countDocuments({ volunteer: volunteerId, status: 'In Progress' });
    const completed = await VolunteerAssignment.countDocuments({ volunteer: volunteerId, status: 'Completed' });

    res.json({ assigned, inProgress, completed, total: assigned + inProgress + completed });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = { createAssignment, acceptAssignment, getAssignments, updateAssignment, getVolunteerStats };
