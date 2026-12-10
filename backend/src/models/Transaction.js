const mongoose = require('mongoose');

const transactionSchema = new mongoose.Schema(
  {
    store: { type: mongoose.Schema.Types.ObjectId, ref: 'Store', index: true },
    type: {
      type: String,
      enum: ['in', 'out', 'adjustment', 'transfer', 'return', 'damage'],
      required: true,
    },
    product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
    quantity: { type: Number, required: true },
    previousQuantity: { type: Number, required: true },
    newQuantity: { type: Number, required: true },
    unitCost: { type: Number, default: 0 },
    totalValue: { type: Number, default: 0 },
    reference: { type: String, default: '' },
    notes: { type: String, default: '' },
    locationFrom: { type: String, default: '' },
    locationTo: { type: String, default: '' },
    batchNumber: { type: String, default: '' },
    expiryDate: { type: Date },
    status: {
      type: String,
      enum: ['pending', 'approved', 'rejected', 'completed'],
      default: 'completed',
    },
    requiresApproval: { type: Boolean, default: false },
    approvedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    approvedAt: { type: Date },
    performedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    relatedTransaction: { type: mongoose.Schema.Types.ObjectId, ref: 'Transaction' },
    // Multi-branch transfer fields
    transferGroupId: { type: String, index: true },
    transferDirection: { type: String, enum: ['in', 'out'] },
    fromStore: { type: mongoose.Schema.Types.ObjectId, ref: 'Store' },
    toStore: { type: mongoose.Schema.Types.ObjectId, ref: 'Store' },
  },
  { timestamps: true }
);

transactionSchema.index({ product: 1, createdAt: -1 });
transactionSchema.index({ type: 1, status: 1 });
transactionSchema.index({ transferGroupId: 1 });

module.exports = mongoose.model('Transaction', transactionSchema);
