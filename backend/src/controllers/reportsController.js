const reportsService = require('../services/reportsService');

exports.inventoryPdf = async (req, res, next) => {
  try {
    const buffer = await reportsService.generateInventoryPdf(req.store._id);
    const filename = `inventory-${req.store.name.replace(/\s+/g, '-').toLowerCase()}-${Date.now()}.pdf`;
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.send(buffer);
  } catch (error) {
    next(error);
  }
};

exports.stockMovementExcel = async (req, res, next) => {
  try {
    const buffer = await reportsService.generateStockMovementExcel(req.store._id, {
      from: req.query.from,
      to: req.query.to,
    });
    const filename = `stock-movement-${Date.now()}.xlsx`;
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.send(Buffer.from(buffer));
  } catch (error) {
    next(error);
  }
};

exports.lowStockExcel = async (req, res, next) => {
  try {
    const buffer = await reportsService.generateLowStockExcel(req.store._id);
    const filename = `low-stock-${Date.now()}.xlsx`;
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.send(Buffer.from(buffer));
  } catch (error) {
    next(error);
  }
};

exports.expiryExcel = async (req, res, next) => {
  try {
    const days = Number(req.query.days) || 30;
    const buffer = await reportsService.generateExpiryExcel(req.store._id, days);
    const filename = `expiry-${Date.now()}.xlsx`;
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.send(Buffer.from(buffer));
  } catch (error) {
    next(error);
  }
};

exports.supplierPurchaseExcel = async (req, res, next) => {
  try {
    const buffer = await reportsService.generateSupplierPurchaseExcel(req.store._id, {
      from: req.query.from,
      to: req.query.to,
    });
    const filename = `supplier-purchases-${Date.now()}.xlsx`;
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.send(Buffer.from(buffer));
  } catch (error) {
    next(error);
  }
};
