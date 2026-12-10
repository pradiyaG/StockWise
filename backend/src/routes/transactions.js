const express = require('express');
const {
  getTransactions,
  createTransaction,
  approveTransaction,
  getTransaction,
  initiateTransfer,
  decideTransfer,
  getTransferHistory,
  getTransferGroup,
} = require('../controllers/transactionController');
const { protect, checkPermission } = require('../middleware/auth');
const { requireStore } = require('../middleware/store');
const audit = require('../middleware/audit');

const router = express.Router();

router.use(protect, requireStore);

router.get('/', getTransactions);
router.get('/transfers/history', getTransferHistory);
router.get('/transfers/group/:groupId', getTransferGroup);
router.post('/transfers', checkPermission('canEditInventory'), audit('CREATE', 'Transfer'), initiateTransfer);
router.post('/transfers/:id/decide', checkPermission('canApprove'), audit('APPROVE', 'Transfer'), decideTransfer);
router.get('/:id', getTransaction);
router.post('/', checkPermission('canEditInventory'), audit('CREATE', 'Transaction'), createTransaction);
router.post('/:id/approve', checkPermission('canApprove'), audit('APPROVE', 'Transaction'), approveTransaction);

module.exports = router;
