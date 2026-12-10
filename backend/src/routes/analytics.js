const express = require('express');
const {
  getDashboard,
  getHealthScores,
  getReorderRecommendations,
  getForecast,
  getDemandForecastSummary,
  getStoreDemandForecasts,
  getStockoutPredictions,
  detectAnomalies,
  getAlerts,
  resolveAlert,
  getApprovals,
  getAuditLogs,
  aiAssistant,
} = require('../controllers/analyticsController');
const { protect, checkPermission } = require('../middleware/auth');

const { requireStore } = require('../middleware/store');

const router = express.Router();

router.use(protect, requireStore);

router.get('/dashboard', getDashboard);
router.get('/health', getHealthScores);
router.get('/health/:id', getHealthScores);
router.get('/reorder', getReorderRecommendations);
router.get('/forecast/:productId', getForecast);
router.get('/forecast-summary/:productId', getDemandForecastSummary);
router.get('/forecasts', getStoreDemandForecasts);
router.get('/stockouts', getStockoutPredictions);
router.get('/anomalies', detectAnomalies);
router.get('/alerts', getAlerts);
router.put('/alerts/:id/resolve', resolveAlert);
router.get('/approvals', getApprovals);
router.get('/audit-logs', checkPermission('canViewReports'), getAuditLogs);
router.post('/assistant', aiAssistant);

module.exports = router;
