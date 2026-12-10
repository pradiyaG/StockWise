const mongoose = require('mongoose');

const auditLogSchema = new mongoose.Schema(
  {
    store: { type: mongoose.Schema.Types.ObjectId, ref: 'Store', index: true },
    action: { type: String, required: true }, // CREATE, UPDATE, DELETE, LOGIN, APPROVE, etc.
    entity: { type: String, required: true }, // Product, Transaction, User, etc.
    entityId: { type: mongoose.Schema.Types.ObjectId },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    changes: { type: mongoose.Schema.Types.Mixed }, // before/after
    ipAddress: { type: String, default: '' },
    userAgent: { type: String, default: '' },
    severity: { type: String, enum: ['info', 'warning', 'critical'], default: 'info' },
    metadata: { type: mongoose.Schema.Types.Mixed },
  },
  { timestamps: true }
);

auditLogSchema.index({ entity: 1, entityId: 1 });
auditLogSchema.index({ user: 1, createdAt: -1 });
auditLogSchema.index({ createdAt: -1 });

module.exports = mongoose.model('AuditLog', auditLogSchema);
