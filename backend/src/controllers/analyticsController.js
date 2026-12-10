const analyticsService = require('../services/analyticsService');
const Product = require('../models/Product');
const Alert = require('../models/Alert');
const Approval = require('../models/Approval');
const AuditLog = require('../models/AuditLog');

exports.getDashboard = async (req, res, next) => {
  try {
    const stats = await analyticsService.getDashboardStats(req.store._id);
    res.json({ success: true, data: stats });
  } catch (error) {
    next(error);
  }
};

exports.getHealthScores = async (req, res, next) => {
  try {
    if (req.params.id) {
      const owned = await Product.exists({ _id: req.params.id, store: req.store._id });
      if (!owned) return res.status(404).json({ success: false, message: 'Product not found' });
      const result = await analyticsService.calculateHealthScore(req.params.id);
      return res.json({ success: true, data: result });
    }
    const results = await analyticsService.calculateAllHealthScores(req.store._id);
    res.json({ success: true, data: results });
  } catch (error) {
    next(error);
  }
};

exports.getReorderRecommendations = async (req, res, next) => {
  try {
    const data = await analyticsService.getReorderRecommendations(req.store._id);
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

exports.getForecast = async (req, res, next) => {
  try {
    const days = Number(req.query.days) || 14;
    const owned = await Product.exists({ _id: req.params.productId, store: req.store._id });
    if (!owned) return res.status(404).json({ success: false, message: 'Product not found' });
    const data = await analyticsService.generateForecast(req.params.productId, days);
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
};


exports.getDemandForecastSummary = async (req, res, next) => {
  try {
    const days = Number(req.query.days) || 14;
    const owned = await Product.exists({ _id: req.params.productId, store: req.store._id });
    if (!owned) return res.status(404).json({ success: false, message: 'Product not found' });
    const data = await analyticsService.getDemandForecastSummary(req.params.productId, days);
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

exports.getStoreDemandForecasts = async (req, res, next) => {
  try {
    const days = Number(req.query.days) || 14;
    const data = await analyticsService.getStoreDemandForecasts(req.store._id, days);
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

exports.getStockoutPredictions = async (req, res, next) => {
  try {
    const days = Number(req.query.days) || 14;
    const data = await analyticsService.predictStockouts(req.store._id, days);
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

exports.detectAnomalies = async (req, res, next) => {
  try {
    const days = Number(req.query.days) || 7;
    const data = await analyticsService.detectAnomalies(days, req.store._id);
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

exports.getAlerts = async (req, res, next) => {
  try {
    const { resolved } = req.query;
    const query = { store: req.store._id };
    if (resolved === 'false') query.isResolved = false;
    if (resolved === 'true') query.isResolved = true;

    const alerts = await Alert.find(query)
      .populate('product', 'name sku')
      .sort('-createdAt')
      .limit(50);
    res.json({ success: true, data: alerts });
  } catch (error) {
    next(error);
  }
};

exports.resolveAlert = async (req, res, next) => {
  try {
    const alert = await Alert.findOneAndUpdate(
      { _id: req.params.id, store: req.store._id },
      { isResolved: true, resolvedBy: req.user.id, resolvedAt: new Date(), isRead: true },
      { new: true }
    );
    if (!alert) return res.status(404).json({ success: false, message: 'Alert not found' });
    res.json({ success: true, data: alert });
  } catch (error) {
    next(error);
  }
};

exports.getApprovals = async (req, res, next) => {
  try {
    const { status = 'pending' } = req.query;
    const query = status === 'all' ? { store: req.store._id } : { store: req.store._id, status };
    const approvals = await Approval.find(query)
      .populate('requestedBy', 'name email')
      .populate('decidedBy', 'name')
      .sort('-createdAt')
      .limit(50);
    res.json({ success: true, data: approvals });
  } catch (error) {
    next(error);
  }
};

exports.getAuditLogs = async (req, res, next) => {
  try {
    const { page = 1, limit = 30, entity, action } = req.query;
    const query = { store: req.store._id };
    if (entity) query.entity = entity;
    if (action) query.action = action;

    const skip = (Number(page) - 1) * Number(limit);
    const [data, total] = await Promise.all([
      AuditLog.find(query)
        .populate('user', 'name email')
        .sort('-createdAt')
        .skip(skip)
        .limit(Number(limit)),
      AuditLog.countDocuments(query),
    ]);
    res.json({
      success: true,
      data,
      pagination: { page: Number(page), limit: Number(limit), total },
    });
  } catch (error) {
    next(error);
  }
};

// Simple AI assistant endpoint (rule-based for demo)
exports.aiAssistant = async (req, res, next) => {
  try {
    const { message } = req.body;
    if (!message) return res.status(400).json({ success: false, message: 'Message required' });

    const lower = message.toLowerCase();
    let reply = '';
    let data = null;

    if (lower.includes('low stock') || lower.includes('reorder')) {
      data = await analyticsService.getReorderRecommendations(req.store._id);
      reply = `I found ${data.length} products that need attention. The most urgent are listed below.`;
    } else if (lower.includes('stockout') || lower.includes('out of stock')) {
      data = await analyticsService.predictStockouts(req.store._id, 14);
      reply = `Here are predicted stockouts in the next 14 days (${data.length} items).`;
    } else if (lower.includes('health') || lower.includes('score')) {
      const stats = await analyticsService.getDashboardStats(req.store._id);
      reply = `Overall inventory health: ${stats.totalProducts} active products, ${stats.lowStockCount} low stock, ${stats.outOfStockCount} out of stock. Inventory value: $${Number(stats.inventoryValue).toLocaleString()}.`;
      data = stats;
    } else if (lower.includes('anomaly') || lower.includes('unusual')) {
      data = await analyticsService.detectAnomalies(7, req.store._id);
      reply = data.length
        ? `Detected ${data.length} anomalies in the last 7 days.`
        : 'No significant anomalies detected in the last 7 days.';
    } else if (lower.includes('value') || lower.includes('worth')) {
      const stats = await analyticsService.getDashboardStats(req.store._id);
      reply = `Total inventory value at cost is approximately $${Number(stats.inventoryValue).toLocaleString()}.`;
      data = { inventoryValue: stats.inventoryValue };
    } else {
      reply =
        `I'm your StockWise AI assistant for ${req.store.name}. You can ask me about:\n• Low stock / reorder recommendations\n• Stockout predictions\n• Inventory health scores\n• Anomaly detection\n• Total inventory value\n\nTry: \"Show me low stock items\" or \"Any predicted stockouts?\"`;
    }

    res.json({ success: true, reply, data });
  } catch (error) {
    next(error);
  }
};
