const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const path = require('path');
require('dotenv').config();

const connectDB = require('./config/db');
const errorHandler = require('./middleware/errorHandler');
const config = require('./config');

// Routes
const authRoutes = require('./routes/auth');
const productRoutes = require('./routes/products');
const transactionRoutes = require('./routes/transactions');
const analyticsRoutes = require('./routes/analytics');
const metaRoutes = require('./routes/meta');
const storeRoutes = require('./routes/stores');
const reportRoutes = require('./routes/reports');

// Jobs
const cron = require('node-cron');
const analyticsService = require('./services/analyticsService');

connectDB();

const app = express();

// Security & parsing
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(cors({ origin: config.clientUrl, credentials: true }));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(morgan(config.nodeEnv === 'development' ? 'dev' : 'combined'));

// API routes
app.use('/api/auth', authRoutes);
app.use('/api/products', productRoutes);
app.use('/api/transactions', transactionRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/meta', metaRoutes);
app.use('/api/stores', storeRoutes);
app.use('/api/reports', reportRoutes);

// Health check
app.get('/api/health', (req, res) => {
  res.json({
    success: true,
    message: 'StockWise API is running',
    version: '1.0.0',
    timestamp: new Date().toISOString(),
  });
});

// API docs summary
app.get('/api/docs', (req, res) => {
  res.json({
    name: 'StockWise API',
    version: '1.0.0',
    endpoints: {
      auth: ['POST /api/auth/register', 'POST /api/auth/login', 'GET /api/auth/me'],
      products: ['GET/POST /api/products', 'GET/PUT/DELETE /api/products/:id', 'GET /api/products/barcode/:code', 'POST /api/products/:id/reconcile'],
      transactions: ['GET/POST /api/transactions', 'POST /api/transactions/:id/approve'],
      analytics: [
        'GET /api/analytics/dashboard',
        'GET /api/analytics/health',
        'GET /api/analytics/reorder',
        'GET /api/analytics/forecast/:productId',
        'GET /api/analytics/stockouts',
        'GET /api/analytics/anomalies',
        'GET /api/analytics/alerts',
        'GET /api/analytics/approvals',
        'GET /api/analytics/audit-logs',
        'POST /api/analytics/assistant',
      ],
      stores: ['GET /api/stores/types', 'GET/POST /api/stores', 'PUT /api/stores/:id', '(all other routes need header X-Store-Id)'],
      reports: [
        'GET /api/reports/inventory.pdf',
        'GET /api/reports/stock-movement.xlsx',
        'GET /api/reports/low-stock.xlsx',
        'GET /api/reports/expiry.xlsx',
        'GET /api/reports/supplier-purchases.xlsx',
      ],
      transfers: [
        'POST /api/transactions/transfers',
        'GET /api/transactions/transfers/history',
        'POST /api/transactions/transfers/:id/decide',
      ],
      meta: ['GET/POST /api/meta/categories', 'GET/POST /api/meta/suppliers', 'GET /api/meta/users'],
    },
  });
});

app.use(errorHandler);

// Scheduled jobs: health scores every 6 hours, anomaly check daily
cron.schedule('0 */6 * * *', async () => {
  console.log('[CRON] Recalculating inventory health scores...');
  try {
    await analyticsService.calculateAllHealthScores();
  } catch (e) {
    console.error('[CRON] Health score error:', e.message);
  }
});

cron.schedule('0 2 * * *', async () => {
  console.log('[CRON] Running anomaly detection...');
  try {
    await analyticsService.detectAnomalies(1);
  } catch (e) {
    console.error('[CRON] Anomaly error:', e.message);
  }
});

const PORT = config.port;
app.listen(PORT, () => {
  console.log(`\n🚀 StockWise API running on port ${PORT}`);
  console.log(`📚 API docs: http://localhost:${PORT}/api/docs`);
  console.log(`❤️  Health: http://localhost:${PORT}/api/health\n`);
});

module.exports = app;
