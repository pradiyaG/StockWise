const express = require('express');
const Store = require('../models/Store');
const Category = require('../models/Category');
const Product = require('../models/Product');
const templates = require('../utils/storeTemplates');
const { protect } = require('../middleware/auth');

const router = express.Router();
router.use(protect);

router.get('/types', (req, res) => {
  res.json({ success: true, data: Object.entries(templates).map(([type, t]) => ({ type, ...t })) });
});

router.get('/', async (req, res, next) => {
  try {
    const filter = { owner: req.user._id, isActive: true };
    if (req.query.type) filter.type = req.query.type;
    const stores = await Store.find(filter).sort('createdAt').lean();
    for (const s of stores) {
      const [total, low, out] = await Promise.all([
        Product.countDocuments({ store: s._id, isActive: true }),
        Product.countDocuments({ store: s._id, isActive: true, quantity: { $gt: 0 }, $expr: { $lte: ['$quantity', '$reorderPoint'] } }),
        Product.countDocuments({ store: s._id, isActive: true, quantity: 0 }),
      ]);
      s.stats = { total, low, out };
    }
    res.json({ success: true, data: stores });
  } catch (e) { next(e); }
});

router.post('/', async (req, res, next) => {
  try {
    const { name, type, address } = req.body;
    if (!templates[type]) return res.status(400).json({ success: false, message: 'Invalid store category' });
    const store = await Store.create({
      owner: req.user._id,
      name: (name || templates[type].label).trim(),
      type,
      address,
    });
    await Category.insertMany(templates[type].categories.map((c) => ({ name: c, store: store._id })));
    res.status(201).json({ success: true, data: store });
  } catch (e) { next(e); }
});

router.put('/:id', async (req, res, next) => {
  try {
    const store = await Store.findOneAndUpdate(
      { _id: req.params.id, owner: req.user._id },
      { name: req.body.name, address: req.body.address },
      { new: true, runValidators: true }
    );
    if (!store) return res.status(404).json({ success: false, message: 'Store not found' });
    res.json({ success: true, data: store });
  } catch (e) { next(e); }
});

module.exports = router;
