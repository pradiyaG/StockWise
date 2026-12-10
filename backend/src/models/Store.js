const mongoose = require('mongoose');

const STORE_TYPES = ['grocery', 'bakery', 'electronics', 'pharmacy', 'clothing', 'hardware', 'stationery', 'restaurant', 'other'];

const storeSchema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    name: { type: String, required: true, trim: true },
    type: { type: String, enum: STORE_TYPES, required: true },
    address: { type: String, default: '' },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

storeSchema.statics.TYPES = STORE_TYPES;
module.exports = mongoose.model('Store', storeSchema);
