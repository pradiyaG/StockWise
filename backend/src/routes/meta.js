const express = require('express');
const Category = require('../models/Category');
const Supplier = require('../models/Supplier');
const User = require('../models/User');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();
router.use(protect);
const { requireStore } = require('../middleware/store');

// Categories
router.get('/categories', requireStore, async (req, res, next) => {
  try {
    const data = await Category.find({ isActive: true, store: req.store._id }).sort('name');
    res.json({ success: true, data });
  } catch (e) { next(e); }
});
router.post('/categories', requireStore, authorize('owner', 'admin', 'manager'), async (req, res, next) => {
  try {
    const data = await Category.create({ ...req.body, store: req.store._id });
    res.status(201).json({ success: true, data });
  } catch (e) { next(e); }
});

// Suppliers
router.get('/suppliers', requireStore, async (req, res, next) => {
  try {
    const data = await Supplier.find({ isActive: true, store: req.store._id }).sort('name');
    res.json({ success: true, data });
  } catch (e) { next(e); }
});
router.post('/suppliers', requireStore, authorize('owner', 'admin', 'manager'), async (req, res, next) => {
  try {
    const data = await Supplier.create({ ...req.body, store: req.store._id });
    res.status(201).json({ success: true, data });
  } catch (e) { next(e); }
});

// Users (admin only)
router.get('/users', authorize('admin'), async (req, res, next) => {
  try {
    const data = await User.find().select('-password').sort('name');
    res.json({ success: true, data });
  } catch (e) { next(e); }
});

module.exports = router;
