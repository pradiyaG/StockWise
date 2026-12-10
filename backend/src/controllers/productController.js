const Product = require('../models/Product');
const Category = require('../models/Category');
const Supplier = require('../models/Supplier');
const inventoryService = require('../services/inventoryService');
const analyticsService = require('../services/analyticsService');

exports.getProducts = async (req, res, next) => {
  try {
    const {
      page = 1,
      limit = 20,
      search,
      category,
      supplier,
      lowStock,
      status,
      sort = '-updatedAt',
    } = req.query;

    const query = { isActive: true, store: req.store._id };
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { sku: { $regex: search, $options: 'i' } },
        { barcode: { $regex: search, $options: 'i' } },
      ];
    }
    if (category) query.category = category;
    if (supplier) query.supplier = supplier;
    if (lowStock === 'true') {
      query.$expr = { $lte: ['$quantity', '$reorderPoint'] };
    }

    const soon = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    if (status === 'out') query.quantity = { $lte: 0 };
    else if (status === 'low') { query.quantity = { $gt: 0 }; query.$expr = { $lte: ['$quantity', '$reorderPoint'] }; }
    else if (status === 'in') query.$expr = { $gt: ['$quantity', '$reorderPoint'] };
    else if (status === 'expiring') query.expiryDate = { $lte: soon };

    const skip = (Number(page) - 1) * Number(limit);
    const [products, total] = await Promise.all([
      Product.find(query)
        .populate('category', 'name')
        .populate('supplier', 'name')
        .sort(sort)
        .skip(skip)
        .limit(Number(limit)),
      Product.countDocuments(query),
    ]);

    res.json({
      success: true,
      data: products,
      pagination: {
        page: Number(page),
        limit: Number(limit),
        total,
        pages: Math.ceil(total / Number(limit)),
      },
    });
  } catch (error) {
    next(error);
  }
};

exports.getProduct = async (req, res, next) => {
  try {
    const product = await Product.findOne({ _id: req.params.id, store: req.store._id })
      .populate('category')
      .populate('supplier');
    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }
    res.json({ success: true, data: product });
  } catch (error) {
    next(error);
  }
};

exports.createProduct = async (req, res, next) => {
  try {
    const product = await Product.create({ ...req.body, store: req.store._id });
    // Initial health score
    await analyticsService.calculateHealthScore(product._id);
    res.status(201).json({ success: true, data: product });
  } catch (error) {
    next(error);
  }
};

exports.updateProduct = async (req, res, next) => {
  try {
    const { store, ...body } = req.body;
    const product = await Product.findOneAndUpdate({ _id: req.params.id, store: req.store._id }, body, {
      new: true,
      runValidators: true,
    });
    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }
    await analyticsService.calculateHealthScore(product._id);
    res.json({ success: true, data: product });
  } catch (error) {
    next(error);
  }
};

exports.deleteProduct = async (req, res, next) => {
  try {
    const product = await Product.findOneAndUpdate(
      { _id: req.params.id, store: req.store._id },
      { isActive: false },
      { new: true }
    );
    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }
    res.json({ success: true, message: 'Product deactivated', data: product });
  } catch (error) {
    next(error);
  }
};

exports.getByBarcode = async (req, res, next) => {
  try {
    const product = await Product.findOne({
      $or: [{ barcode: req.params.code }, { sku: req.params.code.toUpperCase() }],
      isActive: true,
      store: req.store._id,
    }).populate('category supplier');
    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found for this code' });
    }
    res.json({ success: true, data: product });
  } catch (error) {
    next(error);
  }
};

exports.reconcile = async (req, res, next) => {
  try {
    const { physicalCount, notes } = req.body;
    const result = await inventoryService.reconcile(
      req.params.id,
      Number(physicalCount),
      req.user.id,
      notes,
      req.store._id
    );
    res.json({ success: true, ...result });
  } catch (error) {
    next(error);
  }
};

exports.getCounts = async (req, res, next) => {
  try {
    const base = { store: req.store._id, isActive: true };
    const soon = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    const [all, out, low, expiring] = await Promise.all([
      Product.countDocuments(base),
      Product.countDocuments({ ...base, quantity: { $lte: 0 } }),
      Product.countDocuments({ ...base, quantity: { $gt: 0 }, $expr: { $lte: ['$quantity', '$reorderPoint'] } }),
      Product.countDocuments({ ...base, expiryDate: { $lte: soon } }),
    ]);
    res.json({ success: true, data: { all, out, low, in: all - out - low, expiring } });
  } catch (error) { next(error); }
};
