const PDFDocument = require('pdfkit');
const ExcelJS = require('exceljs');
const Product = require('../models/Product');
const Transaction = require('../models/Transaction');
const Supplier = require('../models/Supplier');
const Store = require('../models/Store');

function formatDate(d) {
  if (!d) return '—';
  return new Date(d).toLocaleDateString('en-IN', { year: 'numeric', month: 'short', day: 'numeric' });
}

function money(n) {
  return Number(n || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

/**
 * Inventory valuation PDF report
 */
exports.generateInventoryPdf = async (storeId) => {
  const store = await Store.findById(storeId);
  const products = await Product.find({ store: storeId, isActive: true })
    .populate('category', 'name')
    .populate('supplier', 'name')
    .sort('name');

  const doc = new PDFDocument({ margin: 50, size: 'A4' });
  const chunks = [];
  doc.on('data', (c) => chunks.push(c));

  const done = new Promise((resolve) => {
    doc.on('end', () => resolve(Buffer.concat(chunks)));
  });

  // Header
  doc.fontSize(20).fillColor('#1e293b').text('StockWise — Inventory Report', { align: 'left' });
  doc.fontSize(11).fillColor('#64748b').text(store?.name || 'Store', { align: 'left' });
  doc.text(`Generated: ${formatDate(new Date())}`, { align: 'left' });
  doc.moveDown();

  // Summary
  const totalQty = products.reduce((s, p) => s + (p.quantity || 0), 0);
  const totalValue = products.reduce((s, p) => s + (p.quantity || 0) * (p.costPrice || 0), 0);
  const lowStock = products.filter((p) => p.quantity > 0 && p.quantity <= p.reorderPoint).length;
  const outOfStock = products.filter((p) => p.quantity <= 0).length;

  doc.fontSize(12).fillColor('#0f172a').text('Summary', { underline: true });
  doc.fontSize(10).fillColor('#334155');
  doc.text(`Active products: ${products.length}`);
  doc.text(`Total units on hand: ${totalQty}`);
  doc.text(`Inventory value (cost): ₹${money(totalValue)}`);
  doc.text(`Low stock items: ${lowStock}  |  Out of stock: ${outOfStock}`);
  doc.moveDown();

  // Table header
  const startY = doc.y;
  const cols = [50, 160, 230, 280, 340, 400, 480];
  doc.fontSize(9).fillColor('#0f172a');
  doc.text('SKU', cols[0], startY, { width: 100 });
  doc.text('Product', cols[1], startY, { width: 70 });
  doc.text('Qty', cols[2], startY, { width: 40 });
  doc.text('Reorder', cols[3], startY, { width: 50 });
  doc.text('Cost', cols[4], startY, { width: 50 });
  doc.text('Value', cols[5], startY, { width: 60 });
  doc.text('Category', cols[6], startY, { width: 80 });
  doc.moveTo(50, doc.y + 4).lineTo(545, doc.y + 4).stroke('#cbd5e1');
  doc.moveDown(0.6);

  doc.fontSize(8).fillColor('#334155');
  for (const p of products) {
    if (doc.y > 750) {
      doc.addPage();
      doc.fontSize(8).fillColor('#334155');
    }
    const y = doc.y;
    const value = (p.quantity || 0) * (p.costPrice || 0);
    doc.text(p.sku || '', cols[0], y, { width: 100 });
    doc.text((p.name || '').slice(0, 18), cols[1], y, { width: 70 });
    doc.text(String(p.quantity ?? 0), cols[2], y, { width: 40 });
    doc.text(String(p.reorderPoint ?? 0), cols[3], y, { width: 50 });
    doc.text(money(p.costPrice), cols[4], y, { width: 50 });
    doc.text(money(value), cols[5], y, { width: 60 });
    doc.text(p.category?.name || '—', cols[6], y, { width: 80 });
    doc.moveDown(0.5);
  }

  doc.moveDown();
  doc.fontSize(8).fillColor('#94a3b8').text('StockWise Intelligent Inventory — Confidential', 50, 780, { align: 'center' });
  doc.end();
  return done;
};

/**
 * Stock movement Excel report
 */
exports.generateStockMovementExcel = async (storeId, { from, to } = {}) => {
  const query = { store: storeId };
  if (from || to) {
    query.createdAt = {};
    if (from) query.createdAt.$gte = new Date(from);
    if (to) query.createdAt.$lte = new Date(to);
  }

  const txs = await Transaction.find(query)
    .populate('product', 'name sku')
    .populate('performedBy', 'name')
    .populate('approvedBy', 'name')
    .sort('-createdAt')
    .limit(5000);

  const wb = new ExcelJS.Workbook();
  wb.creator = 'StockWise';
  wb.created = new Date();
  const ws = wb.addWorksheet('Stock Movements');

  ws.columns = [
    { header: 'Date', key: 'date', width: 14 },
    { header: 'Type', key: 'type', width: 12 },
    { header: 'SKU', key: 'sku', width: 16 },
    { header: 'Product', key: 'product', width: 28 },
    { header: 'Qty', key: 'qty', width: 10 },
    { header: 'Prev Qty', key: 'prev', width: 10 },
    { header: 'New Qty', key: 'next', width: 10 },
    { header: 'Status', key: 'status', width: 12 },
    { header: 'Reference', key: 'ref', width: 16 },
    { header: 'From → To', key: 'route', width: 22 },
    { header: 'Performed By', key: 'by', width: 18 },
    { header: 'Notes', key: 'notes', width: 30 },
  ];

  ws.getRow(1).font = { bold: true };
  ws.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE2E8F0' } };

  for (const t of txs) {
    ws.addRow({
      date: formatDate(t.createdAt),
      type: t.type,
      sku: t.product?.sku || '',
      product: t.product?.name || '',
      qty: t.quantity,
      prev: t.previousQuantity,
      next: t.newQuantity,
      status: t.status,
      ref: t.reference || '',
      route: [t.locationFrom, t.locationTo].filter(Boolean).join(' → ') || '',
      by: t.performedBy?.name || '',
      notes: t.notes || '',
    });
  }

  return wb.xlsx.writeBuffer();
};

/**
 * Low stock Excel report
 */
exports.generateLowStockExcel = async (storeId) => {
  const products = await Product.find({
    store: storeId,
    isActive: true,
    $expr: { $lte: ['$quantity', '$reorderPoint'] },
  })
    .populate('category', 'name')
    .populate('supplier', 'name')
    .sort('quantity');

  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet('Low Stock');
  ws.columns = [
    { header: 'SKU', key: 'sku', width: 16 },
    { header: 'Product', key: 'name', width: 28 },
    { header: 'Current Qty', key: 'qty', width: 12 },
    { header: 'Reorder Point', key: 'rop', width: 14 },
    { header: 'Suggested Order', key: 'order', width: 14 },
    { header: 'Avg Daily Demand', key: 'demand', width: 16 },
    { header: 'Supplier', key: 'supplier', width: 22 },
    { header: 'Category', key: 'category', width: 16 },
    { header: 'Cost Price', key: 'cost', width: 12 },
  ];
  ws.getRow(1).font = { bold: true };
  ws.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFEE2E2' } };

  for (const p of products) {
    const suggested = Math.max(p.reorderQuantity || 0, Math.ceil((p.averageDailyDemand || 0) * 14) - (p.quantity || 0));
    ws.addRow({
      sku: p.sku,
      name: p.name,
      qty: p.quantity,
      rop: p.reorderPoint,
      order: Math.max(0, suggested),
      demand: p.averageDailyDemand || 0,
      supplier: p.supplier?.name || '',
      category: p.category?.name || '',
      cost: p.costPrice,
    });
  }

  return wb.xlsx.writeBuffer();
};

/**
 * Expiry Excel report
 */
exports.generateExpiryExcel = async (storeId, daysAhead = 30) => {
  const until = new Date(Date.now() + daysAhead * 24 * 60 * 60 * 1000);
  const products = await Product.find({
    store: storeId,
    isActive: true,
    expiryDate: { $ne: null, $lte: until },
    quantity: { $gt: 0 },
  })
    .populate('category', 'name')
    .sort('expiryDate');

  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet('Expiry');
  ws.columns = [
    { header: 'SKU', key: 'sku', width: 16 },
    { header: 'Product', key: 'name', width: 28 },
    { header: 'Qty', key: 'qty', width: 10 },
    { header: 'Expiry Date', key: 'expiry', width: 14 },
    { header: 'Days Left', key: 'days', width: 12 },
    { header: 'Status', key: 'status', width: 12 },
    { header: 'Category', key: 'category', width: 16 },
    { header: 'Est. Value at Risk', key: 'value', width: 16 },
  ];
  ws.getRow(1).font = { bold: true };
  ws.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFEF3C7' } };

  const now = Date.now();
  for (const p of products) {
    const daysLeft = Math.ceil((new Date(p.expiryDate).getTime() - now) / (24 * 60 * 60 * 1000));
    ws.addRow({
      sku: p.sku,
      name: p.name,
      qty: p.quantity,
      expiry: formatDate(p.expiryDate),
      days: daysLeft,
      status: daysLeft < 0 ? 'EXPIRED' : daysLeft <= 7 ? 'Critical' : 'Soon',
      category: p.category?.name || '',
      value: money((p.quantity || 0) * (p.costPrice || 0)),
    });
  }

  return wb.xlsx.writeBuffer();
};

/**
 * Supplier purchase (stock-in) Excel report
 */
exports.generateSupplierPurchaseExcel = async (storeId, { from, to } = {}) => {
  const query = {
    store: storeId,
    type: { $in: ['in', 'return'] },
    status: { $in: ['completed', 'approved'] },
  };
  if (from || to) {
    query.createdAt = {};
    if (from) query.createdAt.$gte = new Date(from);
    if (to) query.createdAt.$lte = new Date(to);
  }

  const txs = await Transaction.find(query)
    .populate({
      path: 'product',
      select: 'name sku supplier costPrice',
      populate: { path: 'supplier', select: 'name' },
    })
    .populate('performedBy', 'name')
    .sort('-createdAt')
    .limit(5000);

  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet('Supplier Purchases');
  ws.columns = [
    { header: 'Date', key: 'date', width: 14 },
    { header: 'Supplier', key: 'supplier', width: 24 },
    { header: 'SKU', key: 'sku', width: 16 },
    { header: 'Product', key: 'product', width: 28 },
    { header: 'Qty In', key: 'qty', width: 10 },
    { header: 'Unit Cost', key: 'cost', width: 12 },
    { header: 'Total Value', key: 'total', width: 14 },
    { header: 'Reference / PO', key: 'ref', width: 16 },
    { header: 'Received By', key: 'by', width: 18 },
    { header: 'Notes', key: 'notes', width: 28 },
  ];
  ws.getRow(1).font = { bold: true };
  ws.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFDCFCE7' } };

  for (const t of txs) {
    const unitCost = t.unitCost || t.product?.costPrice || 0;
    ws.addRow({
      date: formatDate(t.createdAt),
      supplier: t.product?.supplier?.name || '—',
      sku: t.product?.sku || '',
      product: t.product?.name || '',
      qty: t.quantity,
      cost: unitCost,
      total: unitCost * t.quantity,
      ref: t.reference || '',
      by: t.performedBy?.name || '',
      notes: t.notes || '',
    });
  }

  // Summary sheet by supplier
  const bySupplier = {};
  for (const t of txs) {
    const name = t.product?.supplier?.name || 'Unknown';
    if (!bySupplier[name]) bySupplier[name] = { qty: 0, value: 0, lines: 0 };
    const unitCost = t.unitCost || t.product?.costPrice || 0;
    bySupplier[name].qty += t.quantity;
    bySupplier[name].value += unitCost * t.quantity;
    bySupplier[name].lines += 1;
  }
  const summary = wb.addWorksheet('By Supplier');
  summary.columns = [
    { header: 'Supplier', key: 'name', width: 28 },
    { header: 'Line Items', key: 'lines', width: 12 },
    { header: 'Total Qty', key: 'qty', width: 12 },
    { header: 'Total Value', key: 'value', width: 14 },
  ];
  summary.getRow(1).font = { bold: true };
  Object.entries(bySupplier)
    .sort((a, b) => b[1].value - a[1].value)
    .forEach(([name, s]) => summary.addRow({ name, lines: s.lines, qty: s.qty, value: s.value }));

  return wb.xlsx.writeBuffer();
};
