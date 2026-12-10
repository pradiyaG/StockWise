const Product = require('../models/Product');
const Transaction = require('../models/Transaction');
const Approval = require('../models/Approval');
const Store = require('../models/Store');
const Alert = require('../models/Alert');
const crypto = require('crypto');

const productSnapshot = (source, toStoreId, toStoreName, quantity) => ({
  store: toStoreId,
  sku: source.sku,
  name: source.name,
  description: source.description,
  category: source.category,
  supplier: source.supplier,
  barcode: source.barcode,
  unit: source.unit,
  costPrice: source.costPrice,
  sellingPrice: source.sellingPrice,
  quantity,
  reorderPoint: source.reorderPoint,
  reorderQuantity: source.reorderQuantity,
  maxStock: source.maxStock,
  location: toStoreName,
  batchTracking: source.batchTracking,
  expiryTracking: source.expiryTracking,
  expiryDate: source.expiryDate,
  isActive: true,
});

// Uses atomic single-document updates rather than MongoDB multi-document transactions.
// This works with local standalone MongoDB as well as replica sets / MongoDB Atlas.
exports.initiateTransfer = async ({
  fromStoreId, toStoreId, productId, quantity, userId, notes = '', requiresApproval = true,
}) => {
  if (String(fromStoreId) === String(toStoreId)) throw new Error('Source and destination branches must be different');
  const qty = Number(quantity);
  if (!Number.isSafeInteger(qty) || qty <= 0) throw new Error('Quantity must be a positive whole number');

  const [fromStore, toStore] = await Promise.all([Store.findById(fromStoreId), Store.findById(toStoreId)]);
  if (!fromStore || !toStore) throw new Error('Branch not found');
  if (String(fromStore.owner) !== String(toStore.owner)) throw new Error('Transfers are only allowed between branches you own');

  const sourceProduct = await Product.findOne({ _id: productId, store: fromStoreId, isActive: true });
  if (!sourceProduct) throw new Error('Product not found in source branch');

  // Reserve atomically to prevent two concurrent requests transferring the same units.
  const reservedSource = await Product.findOneAndUpdate(
    { _id: sourceProduct._id, store: fromStoreId, isActive: true,
      $expr: { $gte: [{ $subtract: ['$quantity', { $ifNull: ['$reservedQuantity', 0] }] }, qty] } },
    { $inc: { reservedQuantity: qty } },
    { new: true }
  );
  if (!reservedSource) {
    const fresh = await Product.findById(sourceProduct._id);
    const available = fresh ? Math.max(0, fresh.quantity - (fresh.reservedQuantity || 0)) : 0;
    throw new Error(`Insufficient stock at ${fromStore.name}. Available: ${available}, Requested: ${qty}`);
  }

  const transferGroupId = crypto.randomBytes(12).toString('hex');
  const reference = `TRF-${transferGroupId.slice(0, 8).toUpperCase()}`;
  const needsApproval = requiresApproval !== false;
  let destProduct = null;
  let createdDestination = false;
  let outTx = null;
  let inTx = null;
  let approval = null;
  let sourceFinalized = false;
  let destinationCredited = false;
  const sourcePrev = reservedSource.quantity;
  let destPrev = 0;

  try {
    destProduct = await Product.findOne({ store: toStoreId, sku: sourceProduct.sku, isActive: true });
    if (!destProduct) {
      try {
        destProduct = await Product.create(productSnapshot(sourceProduct, toStoreId, toStore.name, 0));
        createdDestination = true;
      } catch (err) {
        // Another request may have created the matching SKU concurrently.
        if (err.code !== 11000) throw err;
        destProduct = await Product.findOne({ store: toStoreId, sku: sourceProduct.sku, isActive: true });
        if (!destProduct) throw err;
      }
    }
    destPrev = destProduct.quantity;

    if (!needsApproval) {
      const debited = await Product.findOneAndUpdate(
        { _id: sourceProduct._id, quantity: { $gte: qty }, reservedQuantity: { $gte: qty } },
        { $inc: { quantity: -qty, reservedQuantity: -qty } }, { new: true }
      );
      if (!debited) throw new Error('Stock changed before the transfer could be completed. Refresh and try again.');
      sourceFinalized = true;

      const credited = await Product.findOneAndUpdate(
        { _id: destProduct._id, isActive: true }, { $inc: { quantity: qty } }, { new: true }
      );
      if (!credited) throw new Error('Could not update destination stock. The source update will be rolled back.');
      destinationCredited = true;
    }

    const sourceAfter = needsApproval ? sourcePrev : sourcePrev - qty;
    const destAfter = needsApproval ? destPrev : destPrev + qty;
    outTx = await Transaction.create({
      store: fromStoreId, type: 'transfer', product: sourceProduct._id, quantity: qty,
      previousQuantity: sourcePrev, newQuantity: sourceAfter, unitCost: sourceProduct.costPrice,
      totalValue: qty * sourceProduct.costPrice, reference,
      notes: notes || `Transfer to ${toStore.name}`, locationFrom: fromStore.name, locationTo: toStore.name,
      status: needsApproval ? 'pending' : 'completed', requiresApproval: needsApproval,
      performedBy: userId, transferGroupId, transferDirection: 'out', fromStore: fromStoreId, toStore: toStoreId,
    });
    inTx = await Transaction.create({
      store: toStoreId, type: 'transfer', product: destProduct._id, quantity: qty,
      previousQuantity: destPrev, newQuantity: destAfter, unitCost: sourceProduct.costPrice,
      totalValue: qty * sourceProduct.costPrice, reference,
      notes: notes || `Transfer from ${fromStore.name}`, locationFrom: fromStore.name, locationTo: toStore.name,
      status: needsApproval ? 'pending' : 'completed', requiresApproval: needsApproval,
      performedBy: userId, transferGroupId, transferDirection: 'in', fromStore: fromStoreId,
      toStore: toStoreId, relatedTransaction: outTx._id,
    });
    outTx.relatedTransaction = inTx._id;
    await outTx.save();

    if (needsApproval) {
      approval = await Approval.create({
        store: fromStoreId, type: 'stock_transfer',
        title: `Transfer ${qty} × ${sourceProduct.name} → ${toStore.name}`,
        description: `${fromStore.name} → ${toStore.name}: ${qty} units of ${sourceProduct.sku}`,
        relatedId: outTx._id, relatedModel: 'Transaction', requestedBy: userId,
        status: 'pending', priority: qty * sourceProduct.costPrice > 5000 ? 'high' : 'medium',
        data: { transferGroupId, fromStoreId, toStoreId, productId: sourceProduct._id,
          destProductId: destProduct._id, quantity: qty, outTransactionId: outTx._id,
          inTransactionId: inTx._id, productName: sourceProduct.name, sku: sourceProduct.sku,
          fromStoreName: fromStore.name, toStoreName: toStore.name },
      });
    }

    return {
      transferGroupId, status: needsApproval ? 'pending' : 'completed',
      fromStore: { _id: fromStore._id, name: fromStore.name },
      toStore: { _id: toStore._id, name: toStore.name },
      product: { _id: sourceProduct._id, name: sourceProduct.name, sku: sourceProduct.sku, quantityAfter: sourceAfter },
      destProduct: { _id: destProduct._id, name: destProduct.name, sku: destProduct.sku, quantityAfter: destAfter },
      quantity: qty, outTransaction: outTx, inTransaction: inTx, approval,
      message: needsApproval
        ? 'Transfer submitted for approval. Stock is reserved at source until approved.'
        : `Transfer complete. ${fromStore.name}: ${sourceAfter} units, ${toStore.name}: ${destAfter} units.`,
    };
  } catch (err) {
    // Best-effort compensation for standalone MongoDB, where multi-document rollback is unavailable.
    if (destinationCredited && destProduct) await Product.updateOne({ _id: destProduct._id }, { $inc: { quantity: -qty } }).catch(() => {});
    if (sourceFinalized) {
      await Product.updateOne({ _id: sourceProduct._id }, { $inc: { quantity: qty, reservedQuantity: qty } }).catch(() => {});
      await Product.updateOne({ _id: sourceProduct._id, reservedQuantity: { $gte: qty } }, { $inc: { reservedQuantity: -qty } }).catch(() => {});
    } else {
      await Product.updateOne({ _id: sourceProduct._id, reservedQuantity: { $gte: qty } }, { $inc: { reservedQuantity: -qty } }).catch(() => {});
    }
    if (approval) await Approval.deleteOne({ _id: approval._id }).catch(() => {});
    if (outTx) await Transaction.deleteOne({ _id: outTx._id }).catch(() => {});
    if (inTx) await Transaction.deleteOne({ _id: inTx._id }).catch(() => {});
    if (createdDestination && destProduct) {
      const remaining = await Transaction.countDocuments({ product: destProduct._id }).catch(() => 1);
      if (!remaining) await Product.deleteOne({ _id: destProduct._id, quantity: 0 }).catch(() => {});
    }
    throw err;
  }
};

exports.decideTransfer = async (outTransactionId, userId, approved = true, comments = '') => {
  // Atomically claim the pending request so two managers cannot approve it twice.
  const outTx = await Transaction.findOneAndUpdate(
    { _id: outTransactionId, type: 'transfer', transferDirection: 'out', status: 'pending' },
    { $set: { status: 'approved', approvedBy: userId, approvedAt: new Date() } },
    { new: true }
  );
  if (!outTx) {
    const existing = await Transaction.findById(outTransactionId);
    if (!existing || existing.type !== 'transfer' || existing.transferDirection !== 'out') throw new Error('Transfer outbound transaction not found');
    throw new Error(`Transfer is already ${existing.status}`);
  }

  const inTx = await Transaction.findById(outTx.relatedTransaction);
  const sourceProduct = await Product.findById(outTx.product);
  const destProduct = inTx ? await Product.findById(inTx.product) : null;
  if (!inTx || !sourceProduct || !destProduct) {
    await Transaction.updateOne({ _id: outTx._id }, { $set: { status: 'pending' }, $unset: { approvedBy: 1, approvedAt: 1 } });
    throw new Error('Linked transfer records or products are missing');
  }

  const qty = outTx.quantity;
  let sourceChanged = false;
  let destChanged = false;
  try {
    if (approved) {
      const source = await Product.findOneAndUpdate(
        { _id: sourceProduct._id, quantity: { $gte: qty }, reservedQuantity: { $gte: qty } },
        { $inc: { quantity: -qty, reservedQuantity: -qty } }, { new: true }
      );
      if (!source) throw new Error('Cannot approve: reserved stock is no longer available.');
      sourceChanged = true;
      const dest = await Product.findOneAndUpdate({ _id: destProduct._id, isActive: true }, { $inc: { quantity: qty } }, { new: true });
      if (!dest) throw new Error('Destination product could not be updated.');
      destChanged = true;

      outTx.previousQuantity = source.quantity + qty;
      outTx.newQuantity = source.quantity;
      outTx.status = 'completed';
      inTx.previousQuantity = dest.quantity - qty;
      inTx.newQuantity = dest.quantity;
      inTx.status = 'completed';
      inTx.approvedBy = userId;
      inTx.approvedAt = new Date();
      await Promise.all([outTx.save(), inTx.save()]);

      if (source.quantity <= 0 || source.quantity <= source.reorderPoint) {
        await Alert.create({
          type: source.quantity <= 0 ? 'stockout' : 'low_stock',
          severity: source.quantity <= 0 ? 'critical' : 'warning',
          title: source.quantity <= 0 ? `Stockout after transfer: ${source.name}` : `Low stock after transfer: ${source.name}`,
          message: `${source.sku} has ${source.quantity} units left after transfer.`,
          product: source._id, store: source.store,
        });
      }
    } else {
      const released = await Product.updateOne(
        { _id: sourceProduct._id, reservedQuantity: { $gte: qty } }, { $inc: { reservedQuantity: -qty } }
      );
      if (!released.modifiedCount) throw new Error('Could not release the reserved stock.');
      outTx.status = 'rejected';
      inTx.status = 'rejected';
      outTx.notes = `${outTx.notes || ''}\nRejected: ${comments}`.trim();
      inTx.notes = `${inTx.notes || ''}\nRejected: ${comments}`.trim();
      outTx.approvedBy = userId;
      outTx.approvedAt = new Date();
      inTx.approvedBy = userId;
      inTx.approvedAt = new Date();
      await Promise.all([outTx.save(), inTx.save()]);
    }

    await Approval.findOneAndUpdate(
      { type: 'stock_transfer', relatedId: outTx._id, status: 'pending' },
      { status: approved ? 'approved' : 'rejected', decidedBy: userId, decidedAt: new Date(), comments }
    );

    return {
      transferGroupId: outTx.transferGroupId, status: approved ? 'completed' : 'rejected',
      fromStore: outTx.fromStore, toStore: outTx.toStore, quantity: qty,
      sourceQuantity: approved ? outTx.newQuantity : sourceProduct.quantity,
      destQuantity: approved ? inTx.newQuantity : destProduct.quantity,
      outTransaction: outTx, inTransaction: inTx,
      message: approved
        ? `Transfer approved. Source now ${outTx.newQuantity} units, destination ${inTx.newQuantity} units.`
        : 'Transfer rejected. Reserved stock released at source.',
    };
  } catch (err) {
    // Restore the claim and any stock changes if a later step fails.
    if (destChanged) await Product.updateOne({ _id: destProduct._id }, { $inc: { quantity: -qty } }).catch(() => {});
    if (sourceChanged) await Product.updateOne({ _id: sourceProduct._id }, { $inc: { quantity: qty, reservedQuantity: qty } }).catch(() => {});
    await Transaction.updateOne({ _id: outTx._id }, { $set: { status: 'pending' }, $unset: { approvedBy: 1, approvedAt: 1 } }).catch(() => {});
    await Transaction.updateOne({ _id: inTx._id }, { $set: { status: 'pending' }, $unset: { approvedBy: 1, approvedAt: 1 } }).catch(() => {});
    throw err;
  }
};

exports.getTransferHistory = async (storeId, { page = 1, limit = 20, status } = {}) => {
  const orQuery = { type: 'transfer', $or: [
    { store: storeId, transferDirection: 'out' }, { store: storeId, transferDirection: 'in' },
  ] };
  if (status) orQuery.status = status;
  const safePage = Math.max(1, Number(page) || 1);
  const safeLimit = Math.min(100, Math.max(1, Number(limit) || 20));
  const skip = (safePage - 1) * safeLimit;
  const [data, total] = await Promise.all([
    Transaction.find(orQuery).populate('product', 'name sku unit').populate('performedBy', 'name email')
      .populate('approvedBy', 'name').populate('fromStore', 'name').populate('toStore', 'name')
      .sort('-createdAt').skip(skip).limit(safeLimit),
    Transaction.countDocuments(orQuery),
  ]);
  const seen = new Set();
  const unique = [];
  for (const tx of data) {
    const key = tx.transferGroupId || String(tx._id);
    if (!seen.has(key)) { seen.add(key); unique.push(tx); }
  }
  return { data: unique, pagination: { page: safePage, limit: safeLimit, total, pages: Math.ceil(total / safeLimit) } };
};

exports.getTransferGroup = async (transferGroupId) => {
  const txs = await Transaction.find({ transferGroupId }).populate('product', 'name sku quantity unit')
    .populate('performedBy', 'name').populate('approvedBy', 'name')
    .populate('fromStore', 'name').populate('toStore', 'name').sort('transferDirection');
  if (!txs.length) throw new Error('Transfer not found');
  return txs;
};
