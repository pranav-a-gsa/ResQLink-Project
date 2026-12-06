const ResourceDistribution = require('../models/ResourceDistribution');
const Resource = require('../models/Resource');

const updateStockStatus = [
  { $set: { status: { $switch: { branches: [
    { case: { $lte: ['$quantity', 0] }, then: 'Out of Stock' },
    { case: { $lte: ['$quantity', '$minimumStockLevel'] }, then: 'Low Stock' }
  ], default: 'Available' } } } }
];

const createDistribution = async (req, res) => {
  try {
    const { resourceId, quantityDistributed, destination, reliefCamp, emergencyArea, notes } = req.body;
    const amount = Number(quantityDistributed);
    const cleanDestination = String(destination || '').trim();
    if (!resourceId || !Number.isFinite(amount) || amount < 1 || !cleanDestination) {
      return res.status(400).json({ message: 'Choose a resource and provide a positive quantity and destination.' });
    }

    const record = new ResourceDistribution({
      resource: resourceId,
      quantityDistributed: amount,
      destination: cleanDestination,
      reliefCamp: reliefCamp || undefined,
      emergencyArea: String(emergencyArea || '').trim(),
      distributedBy: req.user._id,
      notes: String(notes || '').trim()
    });
    await record.validate();

    const updatedResource = await Resource.findOneAndUpdate(
      { _id: resourceId, quantity: { $gte: amount } },
      [
        { $set: { quantity: { $subtract: ['$quantity', amount] }, lastUpdatedBy: req.user._id } },
        ...updateStockStatus
      ],
      { new: true }
    );
    if (!updatedResource) {
      const current = await Resource.findById(resourceId).select('quantity unit');
      if (!current) return res.status(404).json({ message: 'Resource not found' });
      return res.status(400).json({ message: 'Insufficient stock. Available: ' + current.quantity + ' ' + current.unit });
    }

    record.remainingQuantity = updatedResource.quantity;
    try {
      await record.save();
    } catch (error) {
      await Resource.updateOne({ _id: resourceId }, [
        { $set: { quantity: { $add: ['$quantity', amount] } } },
        ...updateStockStatus
      ]);
      throw error;
    }

    const populated = await record.populate([
      { path: 'resource', select: 'name category unit quantity' },
      { path: 'distributedBy', select: 'name' },
      { path: 'reliefCamp', select: 'name' }
    ]);
    res.status(201).json(populated);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

const getDistributions = async (req, res) => {
  try {
    const { page = 1, limit = 20, resourceId, search } = req.query;
    const query = {};
    if (resourceId) query.resource = resourceId;
    if (search && search.trim()) {
      const escaped = search.trim().replace(/[|\\{}()[\]^$+?.]/g, '\\$&');
      const resourceIds = await Resource.find({ name: { $regex: escaped, $options: 'i' } }).distinct('_id');
      query.$or = [
        { resource: { $in: resourceIds } },
        { destination: { $regex: escaped, $options: 'i' } },
        { emergencyArea: { $regex: escaped, $options: 'i' } }
      ];
    }
    const pageNumber = Math.max(1, Number.parseInt(page, 10) || 1);
    const pageSize = Math.min(100, Math.max(1, Number.parseInt(limit, 10) || 20));
    const [total, distributions] = await Promise.all([
      ResourceDistribution.countDocuments(query),
      ResourceDistribution.find(query)
        .populate('resource', 'name category unit quantity')
        .populate('distributedBy', 'name')
        .populate('reliefCamp', 'name')
        .sort({ distributionDate: -1 })
        .skip((pageNumber - 1) * pageSize)
        .limit(pageSize)
    ]);
    res.json({ distributions, total, page: pageNumber, pages: Math.ceil(total / pageSize) });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const getDistributionStats = async (req, res) => {
  try {
    const totalDistributions = await ResourceDistribution.countDocuments();
    const byResource = await ResourceDistribution.aggregate([
      { $lookup: { from: 'resources', localField: 'resource', foreignField: '_id', as: 'resourceInfo' } },
      { $unwind: '$resourceInfo' },
      { $group: { _id: '$resourceInfo.category', totalDistributed: { $sum: '$quantityDistributed' }, count: { $sum: 1 } } }
    ]);
    const recentDistributions = await ResourceDistribution.find()
      .populate('resource', 'name category unit quantity')
      .sort({ distributionDate: -1 })
      .limit(10);
    res.json({ totalDistributions, byResource, recentDistributions });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = { createDistribution, getDistributions, getDistributionStats };
