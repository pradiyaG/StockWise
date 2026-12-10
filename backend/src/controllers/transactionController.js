const Transaction = require('../models/Transaction');
const inventoryService = require('../services/inventoryService');
const transferService = require('../services/transferService');

exports.getTransactions = async (req, res, next) => {
  try {
    const { page = 1, limit = 20, product, type, status, from, to } = req.query;
    const query = { store: req.store._id };
    if (product) query.product = product;
    if (type) query.type = type;
    if (status) query.status = status;
    if (from || to) {
      query.createdAt = {};
      if (from) query.createdAt.$gte = new Date(from);
      if (to) query.createdAt.$lte = new Date(to);
    }

    const skip = (Number(page) - 1) * Number(limit);
    const [data, total] = await Promise.all([
      Transaction.find(query)
        .populate('product', 'name sku unit')
        .populate('performedBy', 'name email')
        .populate('approvedBy', 'name')
        .sort('-createdAt')
        .skip(skip)
        .limit(Number(limit)),
      Transaction.countDocuments(query),
    ]);

    res.json({
      success: true,
      data,
      pagination: { page: Number(page), limit: Number(limit), total, pages: Math.ceil(total / Number(limit)) },
    });
  } catch (error) {
    next(error);
  }
};

exports.createTransaction = async (req, res, next) => {
  try {
    const result = await inventoryService.processTransaction({
      ...req.body,
      userId: req.user.id,
      storeId: req.store._id,
    });
    res.status(201).json({ success: true, ...result });
  } catch (error) {
    next(error);
  }
};

exports.approveTransaction = async (req, res, next) => {
  try {
    const { approved = true, comments = '' } = req.body;
    const result = await inventoryService.approveTransaction(
      req.params.id,
      req.user.id,
      req.store._id,
      approved,
      comments
    );
    res.json({ success: true, ...result });
  } catch (error) {
    next(error);
  }
};

exports.getTransaction = async (req, res, next) => {
  try {
    const tx = await Transaction.findOne({ _id: req.params.id, store: req.store._id })
      .populate('product')
      .populate('performedBy', 'name email')
      .populate('approvedBy', 'name');
    if (!tx) return res.status(404).json({ success: false, message: 'Transaction not found' });
    res.json({ success: true, data: tx });
  } catch (error) {
    next(error);
  }
};


exports.initiateTransfer = async (req, res, next) => {
  try {
    const { toStoreId, productId, quantity, notes, requiresApproval } = req.body;
    if (!toStoreId || !productId || !quantity) {
      return res.status(400).json({ success: false, message: 'toStoreId, productId and quantity are required' });
    }
    const result = await transferService.initiateTransfer({
      fromStoreId: req.store._id,
      toStoreId,
      productId,
      quantity,
      userId: req.user.id,
      notes,
      requiresApproval: requiresApproval !== false,
    });
    res.status(201).json({ success: true, ...result });
  } catch (error) {
    next(error);
  }
};

exports.decideTransfer = async (req, res, next) => {
  try {
    const { approved = true, comments = '' } = req.body;
    const result = await transferService.decideTransfer(
      req.params.id,
      req.user.id,
      approved,
      comments
    );
    res.json({ success: true, ...result });
  } catch (error) {
    next(error);
  }
};

exports.getTransferHistory = async (req, res, next) => {
  try {
    const result = await transferService.getTransferHistory(req.store._id, {
      page: req.query.page,
      limit: req.query.limit,
      status: req.query.status,
    });
    res.json({ success: true, ...result });
  } catch (error) {
    next(error);
  }
};

exports.getTransferGroup = async (req, res, next) => {
  try {
    const data = await transferService.getTransferGroup(req.params.groupId);
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
};
