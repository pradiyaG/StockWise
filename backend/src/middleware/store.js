const Store = require('../models/Store');

// Resolves the active store from the X-Store-Id header and verifies ownership.
exports.requireStore = async (req, res, next) => {
  try {
    const id = req.headers['x-store-id'];
    if (!id) return res.status(400).json({ success: false, message: 'No store selected. Choose a store first.' });
    const store = await Store.findOne({ _id: id, owner: req.user._id, isActive: true });
    if (!store) return res.status(403).json({ success: false, message: 'Store not found or not yours' });
    req.store = store;
    next();
  } catch (e) {
    return res.status(400).json({ success: false, message: 'Invalid store id' });
  }
};
