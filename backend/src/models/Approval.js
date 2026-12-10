const mongoose = require('mongoose');

const approvalSchema = new mongoose.Schema(
  {
    store: { type: mongoose.Schema.Types.ObjectId, ref: 'Store', index: true },
    type: {
      type: String,
      enum: ['transaction', 'reorder', 'adjustment', 'user_role', 'stock_transfer'],
      required: true,
    },
    title: { type: String, required: true },
    description: { type: String, default: '' },
    relatedId: { type: mongoose.Schema.Types.ObjectId, required: true },
    relatedModel: { type: String, required: true },
    requestedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    status: {
      type: String,
      enum: ['pending', 'approved', 'rejected', 'cancelled'],
      default: 'pending',
    },
    priority: { type: String, enum: ['low', 'medium', 'high', 'urgent'], default: 'medium' },
    approvers: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    currentApprover: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    decidedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    decidedAt: { type: Date },
    comments: { type: String, default: '' },
    data: { type: mongoose.Schema.Types.Mixed }, // snapshot of the request
  },
  { timestamps: true }
);

module.exports = mongoose.model('Approval', approvalSchema);
