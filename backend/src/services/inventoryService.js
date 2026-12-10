const Product = require('../models/Product');
const Transaction = require('../models/Transaction');
const Alert = require('../models/Alert');
const Approval = require('../models/Approval');

/**
 * Core stock validation & transaction processing
 */
exports.processTransaction = async ({
  productId,
  type,
  quantity,
  userId,
  storeId,
  reference = '',
  notes = '',
  unitCost = 0,
  requiresApproval = false,
  locationFrom = '',
  locationTo = '',
  batchNumber = '',
  expiryDate = null,
}) => {
  const product = await Product.findOne({ _id: productId, ...(storeId ? { store: storeId } : {}) });
  if (!product || !product.isActive) {
    throw new Error('Product not found or inactive');
  }

  const qty = Math.abs(Number(quantity));
  if (qty <= 0) throw new Error('Quantity must be positive');

  let previousQuantity = product.quantity;
  let newQuantity = product.quantity;
  let signedQty = qty;

  switch (type) {
    case 'in':
    case 'return':
      newQuantity = previousQuantity + qty;
      signedQty = qty;
      break;
    case 'out':
    case 'damage':
      if (product.availableQuantity < qty) {
        throw new Error(
          `Insufficient stock. Available: ${product.availableQuantity}, Requested: ${qty}`
        );
      }
      newQuantity = previousQuantity - qty;
      signedQty = -qty;
      break;
    case 'adjustment':
      // quantity here is the new absolute quantity
      newQuantity = qty;
      signedQty = newQuantity - previousQuantity;
      break;
    case 'transfer':
      if (product.availableQuantity < qty) {
        throw new Error(`Insufficient stock for transfer. Available: ${product.availableQuantity}`);
      }
      newQuantity = previousQuantity - qty; // simplified single-location for demo
      signedQty = -qty;
      break;
    default:
      throw new Error('Invalid transaction type');
  }

  // Determine if approval is needed (large adjustments, high value, damage, etc.)
  const highValue = Math.abs(signedQty) * (unitCost || product.costPrice) > 5000;
  const largeAdjustment = type === 'adjustment' && Math.abs(signedQty) > product.reorderPoint * 2;
  const needsApproval = requiresApproval || highValue || largeAdjustment || type === 'damage';

  const status = needsApproval ? 'pending' : 'completed';

  // Create transaction record
  const transaction = await Transaction.create({
    store: product.store,
    type,
    product: productId,
    quantity: Math.abs(signedQty),
    previousQuantity,
    newQuantity: needsApproval ? previousQuantity : newQuantity, // don't change stock yet if pending
    unitCost: unitCost || product.costPrice,
    totalValue: Math.abs(signedQty) * (unitCost || product.costPrice),
    reference,
    notes,
    locationFrom,
    locationTo,
    batchNumber,
    expiryDate,
    status,
    requiresApproval: needsApproval,
    performedBy: userId,
  });

  if (needsApproval) {
    await Approval.create({
      store: product.store,
      type: 'transaction',
      title: `${type.toUpperCase()} approval needed for ${product.name}`,
      description: `Qty: ${qty}, Value: ${transaction.totalValue.toFixed(2)}. ${notes}`,
      relatedId: transaction._id,
      relatedModel: 'Transaction',
      requestedBy: userId,
      priority: highValue ? 'high' : 'medium',
      data: { productId, type, quantity: qty, previousQuantity, proposedNewQuantity: newQuantity },
    });
    return { transaction, requiresApproval: true, message: 'Transaction submitted for approval' };
  }

  // Apply stock change immediately
  product.quantity = newQuantity;
  if (type === 'out' && newQuantity === 0) {
    product.lastStockoutDate = new Date();
  }
  await product.save();

  // Generate alerts if needed
  await this.checkStockLevels(product);

  return { transaction, requiresApproval: false, product };
};

exports.approveTransaction = async (transactionId, approverId, storeId, approved = true, comments = '') => {
  const transaction = await Transaction.findOne({ _id: transactionId, store: storeId }).populate('product');
  if (!transaction) throw new Error('Transaction not found');
  if (transaction.status !== 'pending') throw new Error('Transaction is not pending approval');

  const approval = await Approval.findOne({ relatedId: transactionId, status: 'pending' });

  if (!approved) {
    transaction.status = 'rejected';
    await transaction.save();
    if (approval) {
      approval.status = 'rejected';
      approval.decidedBy = approverId;
      approval.decidedAt = new Date();
      approval.comments = comments;
      await approval.save();
    }
    return { transaction, message: 'Transaction rejected' };
  }

  // Apply the stock change
  const product = transaction.product;
  const delta = transaction.type === 'in' || transaction.type === 'return'
    ? transaction.quantity
    : transaction.type === 'adjustment'
    ? transaction.newQuantity - transaction.previousQuantity
    : -transaction.quantity;

  // Re-validate stock for outbound
  if (delta < 0 && product.availableQuantity < Math.abs(delta)) {
    throw new Error('Insufficient stock at time of approval');
  }

  product.quantity = transaction.previousQuantity + delta;
  transaction.newQuantity = product.quantity;
  transaction.status = 'approved';
  transaction.approvedBy = approverId;
  transaction.approvedAt = new Date();

  await product.save();
  await transaction.save();

  if (approval) {
    approval.status = 'approved';
    approval.decidedBy = approverId;
    approval.decidedAt = new Date();
    approval.comments = comments;
    await approval.save();
  }

  await this.checkStockLevels(product);

  return { transaction, product, message: 'Transaction approved and applied' };
};

exports.checkStockLevels = async (product) => {
  const alerts = [];

  if (product.quantity <= 0) {
    alerts.push({
      type: 'stockout',
      severity: 'critical',
      title: `Stockout: ${product.name}`,
      message: `${product.sku} is out of stock`,
      product: product._id,
      store: product.store,
    });
  } else if (product.quantity <= product.reorderPoint) {
    alerts.push({
      type: 'low_stock',
      severity: 'warning',
      title: `Low Stock: ${product.name}`,
      message: `${product.sku} has only ${product.quantity} units left (reorder point: ${product.reorderPoint})`,
      product: product._id,
      store: product.store,
    });
  } else if (product.quantity > product.maxStock * 0.9) {
    alerts.push({
      type: 'overstock',
      severity: 'info',
      title: `Overstock risk: ${product.name}`,
      message: `${product.sku} is near max capacity (${product.quantity}/${product.maxStock})`,
      product: product._id,
      store: product.store,
    });
  }

  if (product.expiryDate && product.quantity > 0 && product.expiryDate <= new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)) {
    alerts.push({
      type: 'expiry',
      severity: product.expiryDate < new Date() ? 'critical' : 'warning',
      title: `Expiry: ${product.name}`,
      message: `${product.sku} expires on ${product.expiryDate.toISOString().slice(0, 10)}`,
      product: product._id,
      store: product.store,
    });
  }

  for (const a of alerts) {
    // Avoid duplicate open alerts
    const existing = await Alert.findOne({
      product: a.product,
      type: a.type,
      isResolved: false,
    });
    if (!existing) await Alert.create(a);
  }
};

exports.reconcile = async (productId, physicalCount, userId, notes = '', storeId) => {
  const product = await Product.findOne({ _id: productId, store: storeId });
  if (!product) throw new Error('Product not found');

  const variance = physicalCount - product.quantity;
  if (variance === 0) {
    return { message: 'No variance found. Stock matches physical count.', variance: 0 };
  }

  // Create adjustment transaction
  const result = await this.processTransaction({
    productId,
    type: 'adjustment',
    quantity: physicalCount,
    userId,
    storeId,
    notes: `Reconciliation: ${notes || 'Physical count variance'}`,
    requiresApproval: Math.abs(variance) > product.reorderPoint,
  });

  return { ...result, variance, previousQuantity: product.quantity, physicalCount };
};

module.exports = exports;
