const express = require('express');
const {
  inventoryPdf,
  stockMovementExcel,
  lowStockExcel,
  expiryExcel,
  supplierPurchaseExcel,
} = require('../controllers/reportsController');
const { protect, checkPermission } = require('../middleware/auth');
const { requireStore } = require('../middleware/store');

const router = express.Router();

router.use(protect, requireStore);

router.get('/inventory.pdf', checkPermission('canViewReports'), inventoryPdf);
router.get('/stock-movement.xlsx', checkPermission('canViewReports'), stockMovementExcel);
router.get('/low-stock.xlsx', checkPermission('canViewReports'), lowStockExcel);
router.get('/expiry.xlsx', checkPermission('canViewReports'), expiryExcel);
router.get('/supplier-purchases.xlsx', checkPermission('canViewReports'), supplierPurchaseExcel);

module.exports = router;
