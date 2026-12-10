const jwt = require('jsonwebtoken');
const User = require('../models/User');
const config = require('../config');
const AuditLog = require('../models/AuditLog');
const Store = require('../models/Store');
const Category = require('../models/Category');
const Product = require('../models/Product');
const templates = require('../utils/storeTemplates');

const generateToken = (id) => {
  return jwt.sign({ id }, config.jwtSecret, { expiresIn: config.jwtExpire });
};

exports.register = async (req, res, next) => {
  try {
    const { name, email, password, storeType, storeName, products } = req.body;
    if (!templates[storeType]) {
      return res.status(400).json({ success: false, message: 'Please choose a store category' });
    }

    const exists = await User.findOne({ email });
    if (exists) {
      return res.status(400).json({ success: false, message: 'Email already registered' });
    }

    // Public sign-up creates a store owner
    const finalRole = 'owner';

    const user = await User.create({
      name,
      email,
      password,
      role: finalRole,
      permissions: {
        canApprove: true,
        canManageUsers: false,
        canViewReports: true,
        canEditInventory: true,
      },
    });

    // Each registration opens one store of the chosen category, with its starter categories
    const store = await Store.create({
      owner: user._id,
      name: (storeName || '').trim() || templates[storeType].label,
      type: storeType,
    });
    const cats = await Category.insertMany(templates[storeType].categories.map((c) => ({ name: c, store: store._id })));

    // Optional starter products (used by the custom "Other" category dialog)
    if (Array.isArray(products) && products.length) {
      const prefix = templates[storeType].skuPrefix;
      const clean = [...new Set(products.map((n) => String(n).trim()).filter(Boolean))].slice(0, 100);
      await Product.insertMany(clean.map((n, i) => ({
        store: store._id,
        sku: `${prefix}-${String(i + 1).padStart(4, '0')}`,
        name: n,
        category: cats[0]?._id,
        unit: 'pcs',
        costPrice: 0,
        sellingPrice: 0,
        quantity: 0,
        reorderPoint: 5,
        reorderQuantity: 20,
      })));
    }

    const token = generateToken(user._id);

    await AuditLog.create({
      action: 'REGISTER',
      entity: 'User',
      entityId: user._id,
      user: user._id,
      ipAddress: req.ip,
    });

    res.status(201).json({
      success: true,
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        permissions: user.permissions,
      },
      stores: [store],
    });
  } catch (error) {
    next(error);
  }
};

exports.login = async (req, res, next) => {
  try {
    const { email, password, storeType } = req.body;
    if (!email || !password) {
      return res.status(400).json({ success: false, message: 'Please provide email and password' });
    }

    const user = await User.findOne({ email }).select('+password');
    if (!user || !(await user.matchPassword(password))) {
      return res.status(401).json({ success: false, message: 'Invalid credentials' });
    }
    if (!user.isActive) {
      return res.status(401).json({ success: false, message: 'Account is deactivated' });
    }

    // Login is per store category: the account must own a store of that category
    let stores = [];
    if (storeType) {
      if (!templates[storeType]) {
        return res.status(400).json({ success: false, message: 'Unknown store category' });
      }
      stores = await Store.find({ owner: user._id, type: storeType, isActive: true }).sort('createdAt');
      if (!stores.length) {
        return res.status(403).json({
          success: false,
          message: `This account has no ${templates[storeType].label}. Pick the right category or create a new account.`,
        });
      }
    }

    user.lastLogin = new Date();
    await user.save({ validateBeforeSave: false });

    const token = generateToken(user._id);

    await AuditLog.create({
      action: 'LOGIN',
      entity: 'User',
      entityId: user._id,
      user: user._id,
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
    });

    res.json({
      success: true,
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        permissions: user.permissions,
        avatar: user.avatar,
      },
      stores,
    });
  } catch (error) {
    next(error);
  }
};

exports.getMe = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id);
    res.json({ success: true, user });
  } catch (error) {
    next(error);
  }
};

exports.updateProfile = async (req, res, next) => {
  try {
    const fields = ['name', 'avatar'];
    const updates = {};
    fields.forEach((f) => {
      if (req.body[f] !== undefined) updates[f] = req.body[f];
    });

    const user = await User.findByIdAndUpdate(req.user.id, updates, {
      new: true,
      runValidators: true,
    });
    res.json({ success: true, user });
  } catch (error) {
    next(error);
  }
};

exports.changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;
    const user = await User.findById(req.user.id).select('+password');

    if (!(await user.matchPassword(currentPassword))) {
      return res.status(400).json({ success: false, message: 'Current password is incorrect' });
    }

    user.password = newPassword;
    await user.save();
    res.json({ success: true, message: 'Password updated successfully' });
  } catch (error) {
    next(error);
  }
};
