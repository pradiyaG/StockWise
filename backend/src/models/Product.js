const mongoose = require('mongoose');

const productSchema = new mongoose.Schema(
  {
    store: { type: mongoose.Schema.Types.ObjectId, ref: 'Store', index: true },
    sku: { type: String, required: true, uppercase: true, trim: true },
    expiryDate: { type: Date },
    name: { type: String, required: true, trim: true },
    description: { type: String, default: '' },
    category: { type: mongoose.Schema.Types.ObjectId, ref: 'Category' },
    supplier: { type: mongoose.Schema.Types.ObjectId, ref: 'Supplier' },
    barcode: { type: String, default: '', index: true },
    qrCode: { type: String, default: '' },
    unit: { type: String, default: 'pcs' },
    costPrice: { type: Number, required: true, min: 0 },
    sellingPrice: { type: Number, required: true, min: 0 },
    quantity: { type: Number, default: 0, min: 0 },
    reservedQuantity: { type: Number, default: 0, min: 0 },
    reorderPoint: { type: Number, default: 10, min: 0 },
    reorderQuantity: { type: Number, default: 50, min: 1 },
    maxStock: { type: Number, default: 1000 },
    location: { type: String, default: 'Main Warehouse' },
    batchTracking: { type: Boolean, default: false },
    expiryTracking: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true },
    // Health score components (computed)
    healthScore: { type: Number, default: 100, min: 0, max: 100 },
    lastStockoutDate: { type: Date },
    averageDailyDemand: { type: Number, default: 0 },
    demandVariance: { type: Number, default: 0 },
    images: [{ type: String }],
  },
  { timestamps: true }
);

// Virtual for available stock
productSchema.virtual('availableQuantity').get(function () {
  return Math.max(0, this.quantity - this.reservedQuantity);
});

productSchema.set('toJSON', { virtuals: true });
productSchema.set('toObject', { virtuals: true });

productSchema.index({ store: 1, sku: 1 }, { unique: true });

// Index for search
productSchema.index({ name: 'text', sku: 'text', barcode: 'text' });

module.exports = mongoose.model('Product', productSchema);
