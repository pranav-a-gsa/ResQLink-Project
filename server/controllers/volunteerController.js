const VolunteerProfile = require('../models/VolunteerProfile');
const User = require('../models/User');

// @desc    Create/Update volunteer profile
// @route   POST /api/volunteers/profile
const createOrUpdateProfile = async (req, res) => {
  try {
    const allowed = ['skills', 'location', 'latitude', 'longitude', 'experience'];
    const updates = Object.fromEntries(allowed.filter(field => req.body[field] !== undefined).map(field => [field, req.body[field]]));
    let profile = await VolunteerProfile.findOne({ user: req.user._id });

    if (profile) {
      // Update
      Object.assign(profile, updates);
      await profile.save();
    } else {
      // Create
      profile = await VolunteerProfile.create({
        ...updates,
        user: req.user._id
      });
    }

    const populated = await profile.populate('user', 'name email phone location');
    res.status(201).json(populated);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

// @desc    Get volunteer profile
// @route   GET /api/volunteers/profile
const getMyProfile = async (req, res) => {
  try {
    const profile = await VolunteerProfile.findOne({ user: req.user._id })
      .populate('user', 'name email phone location');
    if (!profile) {
      return res.status(404).json({ message: 'Volunteer profile not found' });
    }
    res.json(profile);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get all volunteers (admin)
// @route   GET /api/volunteers
const getVolunteers = async (req, res) => {
  try {
    const { availability, skill, search, page = 1, limit = 20 } = req.query;
    const query = {};

    if (availability) query.availability = availability;
    if (req.query.isActive === 'true') query.isActive = true;
    if (req.query.isActive === 'false') query.isActive = false;
    if (skill) query.skills = { $in: Array.isArray(skill) ? skill : [skill] };
    if (search) {
      const escapedSearch = search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const matchingUsers = await User.find({ name: { $regex: escapedSearch, $options: 'i' } }).select('_id');
      query.$or = [
        { location: { $regex: escapedSearch, $options: 'i' } },
        { user: { $in: matchingUsers.map(user => user._id) } }
      ];
    }

    const pageNumber = Math.max(1, Number.parseInt(page, 10) || 1);
    const pageSize = Math.min(100, Math.max(1, Number.parseInt(limit, 10) || 20));
    const total = await VolunteerProfile.countDocuments(query);
    const volunteers = await VolunteerProfile.find(query)
      .populate('user', 'name email phone')
      .sort({ createdAt: -1 })
      .skip((pageNumber - 1) * pageSize)
      .limit(pageSize);

    res.json({
      volunteers,
      total,
      page: pageNumber,
      pages: Math.ceil(total / pageSize)
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get available volunteers
// @route   GET /api/volunteers/available
const getAvailableVolunteers = async (req, res) => {
  try {
    const volunteers = await VolunteerProfile.find({ availability: 'Available', isActive: true })
      .populate('user', 'name email phone location');
    res.json(volunteers);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get single volunteer profile
// @route   GET /api/volunteers/:id
const getVolunteerById = async (req, res) => {
  try {
    const profile = await VolunteerProfile.findById(req.params.id)
      .populate('user', 'name email phone location');
    if (!profile) {
      return res.status(404).json({ message: 'Volunteer not found' });
    }
    res.json(profile);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Update volunteer availability
// @route   PUT /api/volunteers/availability
const updateAvailability = async (req, res) => {
  try {
    const profile = await VolunteerProfile.findOne({ user: req.user._id });
    if (!profile) {
      return res.status(404).json({ message: 'Volunteer profile not found' });
    }
    if (!['Available', 'Busy', 'Offline'].includes(req.body.availability)) {
      return res.status(400).json({ message: 'Availability must be Available, Busy, or Offline' });
    }
    if (profile.availability === 'Assigned') {
      return res.status(409).json({ message: 'Complete your current assignment before changing availability' });
    }
    profile.availability = req.body.availability;
    await profile.save();
    res.json(profile);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

// @desc    Update an existing volunteer profile (Admin)
// @route   PUT /api/volunteers/:id
const updateVolunteerProfile = async (req, res) => {
  try {
    const profile = await VolunteerProfile.findById(req.params.id);
    if (!profile) return res.status(404).json({ message: 'Volunteer profile not found' });
    const allowed = ['skills', 'location', 'latitude', 'longitude', 'experience', 'isActive'];
    const updates = Object.fromEntries(allowed.filter(field => req.body[field] !== undefined).map(field => [field, req.body[field]]));
    Object.assign(profile, updates);
    await profile.save();
    const populated = await profile.populate('user', 'name email phone');
    res.json(populated);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

module.exports = { createOrUpdateProfile, getMyProfile, getVolunteers, getAvailableVolunteers, getVolunteerById, updateVolunteerProfile, updateAvailability };
