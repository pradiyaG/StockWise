const express = require('express');
const {
  getProducts,
  getProduct,
  createProduct,
  updateProduct,
  deleteProduct,
  getByBarcode,
  reconcile,
  getCounts,
} = require('../controllers/productController');
const { protect, authorize, checkPermission } = require('../middleware/auth');
const { requireStore } = require('../middleware/store');
const audit = require('../middleware/audit');

const router = express.Router();

router.use(protect, requireStore);

router.get('/', getProducts);
router.get('/counts', getCounts);
router.get('/barcode/:code', getByBarcode);
router.get('/:id', getProduct);
router.post('/', checkPermission('canEditInventory'), audit('CREATE', 'Product'), createProduct);
router.put('/:id', checkPermission('canEditInventory'), audit('UPDATE', 'Product'), updateProduct);
router.delete('/:id', authorize('owner', 'admin', 'manager'), audit('DELETE', 'Product'), deleteProduct);
router.post('/:id/reconcile', checkPermission('canEditInventory'), audit('RECONCILE', 'Product'), reconcile);

module.exports = router;
