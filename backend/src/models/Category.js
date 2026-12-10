const mongoose = require('mongoose');

const categorySchema = new mongoose.Schema(
  {
    store: { type: mongoose.Schema.Types.ObjectId, ref: 'Store', index: true },
    name: { type: String, required: true, trim: true },
    description: { type: String, default: '' },
    parent: { type: mongoose.Schema.Types.ObjectId, ref: 'Category', default: null },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

categorySchema.index({ store: 1, name: 1 }, { unique: true });

module.exports = mongoose.model('Category', categorySchema);
