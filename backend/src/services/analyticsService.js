const Product = require('../models/Product');
const Transaction = require('../models/Transaction');
const Forecast = require('../models/Forecast');
const Alert = require('../models/Alert');

/**
 * Inventory Health Score (0-100)
 * Factors: stock level vs reorder, recent stockouts, demand volatility, turnover
 */
exports.calculateHealthScore = async (productId) => {
  const product = await Product.findById(productId);
  if (!product) throw new Error('Product not found');

  let score = 100;

  // 1. Stock level component (40 points)
  const stockRatio = product.reorderPoint > 0
    ? product.quantity / product.reorderPoint
    : product.quantity > 0 ? 2 : 0;

  if (product.quantity <= 0) score -= 40;
  else if (stockRatio < 0.5) score -= 30;
  else if (stockRatio < 1) score -= 20;
  else if (stockRatio < 1.5) score -= 5;
  else if (product.quantity > product.maxStock * 0.95) score -= 15; // overstock penalty

  // 2. Recent stockout penalty (20 points)
  if (product.lastStockoutDate) {
    const daysSince = (Date.now() - product.lastStockoutDate.getTime()) / (1000 * 60 * 60 * 24);
    if (daysSince < 7) score -= 20;
    else if (daysSince < 30) score -= 10;
    else if (daysSince < 90) score -= 5;
  }

  // 3. Demand volatility (20 points) - based on recent transactions
  const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
  const recentOuts = await Transaction.find({
    product: productId,
    type: 'out',
    status: { $in: ['completed', 'approved'] },
    createdAt: { $gte: thirtyDaysAgo },
  });

  if (recentOuts.length >= 3) {
    const dailyDemands = {};
    recentOuts.forEach((t) => {
      const day = t.createdAt.toISOString().slice(0, 10);
      dailyDemands[day] = (dailyDemands[day] || 0) + t.quantity;
    });
    const values = Object.values(dailyDemands);
    const mean = values.reduce((a, b) => a + b, 0) / values.length;
    const variance = values.reduce((a, b) => a + Math.pow(b - mean, 2), 0) / values.length;
    const cv = mean > 0 ? Math.sqrt(variance) / mean : 0; // coefficient of variation

    product.averageDailyDemand = mean;
    product.demandVariance = variance;

    if (cv > 1.5) score -= 20;
    else if (cv > 1) score -= 12;
    else if (cv > 0.5) score -= 5;
  }

  // 4. Turnover / movement (20 points)
  if (recentOuts.length === 0 && product.quantity > product.reorderPoint * 3) {
    score -= 15; // dead stock risk
  } else if (recentOuts.length > 10) {
    score += 5; // healthy movement (capped later)
  }

  score = Math.max(0, Math.min(100, Math.round(score)));
  product.healthScore = score;
  await product.save();

  return { productId, healthScore: score, factors: { stockRatio, recentOuts: recentOuts.length } };
};

exports.calculateAllHealthScores = async (storeId) => {
  const products = await Product.find({ isActive: true, ...(storeId ? { store: storeId } : {}) });
  const results = [];
  for (const p of products) {
    try {
      const r = await this.calculateHealthScore(p._id);
      results.push(r);
    } catch (e) {
      console.error(`Health score error for ${p._id}:`, e.message);
    }
  }
  return results;
};

/**
 * Simple Moving Average + Exponential Smoothing demand forecast
 */
exports.generateForecast = async (productId, days = 14) => {
  const product = await Product.findById(productId);
  if (!product) throw new Error('Product not found');

  const historyDays = 60;
  const start = new Date(Date.now() - historyDays * 24 * 60 * 60 * 1000);

  const transactions = await Transaction.find({
    product: productId,
    type: 'out',
    status: { $in: ['completed', 'approved'] },
    createdAt: { $gte: start },
  }).sort('createdAt');

  // Aggregate daily demand
  const daily = {};
  for (let i = 0; i < historyDays; i++) {
    const d = new Date(start.getTime() + i * 24 * 60 * 60 * 1000);
    daily[d.toISOString().slice(0, 10)] = 0;
  }
  transactions.forEach((t) => {
    const key = t.createdAt.toISOString().slice(0, 10);
    if (daily[key] !== undefined) daily[key] += t.quantity;
  });

  const values = Object.values(daily);
  const avg = values.length ? values.reduce((a, b) => a + b, 0) / values.length : 0;

  // Simple exponential smoothing
  let forecast = avg;
  const alpha = 0.3;
  values.forEach((v) => {
    forecast = alpha * v + (1 - alpha) * forecast;
  });

  // Generate daily forecasts (deterministic from smoothed demand)
  // Clear prior open forecasts for this product/horizon window to avoid duplicates
  await Forecast.deleteMany({
    product: productId,
    forecastDate: { $gte: new Date() },
  });

  const forecasts = [];
  for (let i = 1; i <= days; i++) {
    const date = new Date(Date.now() + i * 24 * 60 * 60 * 1000);
    // slight weekday-style modulation without randomness: mid-week higher
    const dow = date.getDay();
    const weekdayFactor = dow === 0 || dow === 6 ? 0.85 : dow === 3 || dow === 4 ? 1.08 : 1.0;
    const predicted = Math.max(0, Math.round(forecast * weekdayFactor));
    const conf = Math.max(0.45, 1 - i * 0.025); // decreasing confidence farther out

    const f = await Forecast.create({
      product: productId,
      period: 'daily',
      forecastDate: date,
      predictedDemand: predicted,
      confidenceLower: Math.max(0, Math.round(predicted * conf)),
      confidenceUpper: Math.round(predicted * (2 - conf)),
      method: 'exponential_smoothing',
    });
    forecasts.push(f);
  }

  // Update product average
  product.averageDailyDemand = Math.round(forecast * 100) / 100;
  await product.save();

  return { productId, averageDailyDemand: forecast, forecasts };
};

/**
 * Smart reorder recommendations
 */
exports.getReorderRecommendations = async (storeId) => {
  const products = await Product.find({ isActive: true, store: storeId }).populate('supplier category');

  const recommendations = [];
  for (const p of products) {
    const available = p.quantity - p.reservedQuantity;
    const daysOfCover = p.averageDailyDemand > 0
      ? available / p.averageDailyDemand
      : available > 0 ? 999 : 0;

    const leadTime = p.supplier?.leadTimeDays || 7;
    const safetyStock = Math.ceil((p.averageDailyDemand || 1) * leadTime * 0.5);
    const reorderQty = Math.max(
      p.reorderQuantity,
      Math.ceil((p.averageDailyDemand || 1) * leadTime + safetyStock - available)
    );

    if (available <= p.reorderPoint || daysOfCover < leadTime + 3) {
      const urgency =
        available <= 0 ? 'critical' :
        daysOfCover < leadTime ? 'high' :
        daysOfCover < leadTime + 5 ? 'medium' : 'low';

      recommendations.push({
        product: {
          _id: p._id,
          sku: p.sku,
          name: p.name,
          quantity: p.quantity,
          available,
          reorderPoint: p.reorderPoint,
          averageDailyDemand: p.averageDailyDemand,
          healthScore: p.healthScore,
        },
        supplier: p.supplier,
        category: p.category,
        recommendedQty: reorderQty,
        daysOfCover: Math.round(daysOfCover * 10) / 10,
        leadTimeDays: leadTime,
        urgency,
        estimatedCost: reorderQty * p.costPrice,
        reason:
          available <= 0
            ? 'Currently out of stock'
            : `Only ${Math.round(daysOfCover)} days of cover remaining (lead time ${leadTime}d)`,
      });
    }
  }

  // Sort by urgency
  const order = { critical: 0, high: 1, medium: 2, low: 3 };
  recommendations.sort((a, b) => order[a.urgency] - order[b.urgency]);

  return recommendations;
};

/**
 * Stockout prediction
 */
exports.predictStockouts = async (storeId, horizonDays = 14) => {
  const products = await Product.find({ isActive: true, store: storeId, averageDailyDemand: { $gt: 0 } });
  const predictions = [];

  for (const p of products) {
    const available = p.quantity - p.reservedQuantity;
    if (available <= 0) {
      predictions.push({
        product: { _id: p._id, sku: p.sku, name: p.name },
        daysUntilStockout: 0,
        risk: 'already_out',
        predictedDate: new Date(),
      });
      continue;
    }
    const daysLeft = available / p.averageDailyDemand;
    if (daysLeft <= horizonDays) {
      const predictedDate = new Date(Date.now() + daysLeft * 24 * 60 * 60 * 1000);
      predictions.push({
        product: { _id: p._id, sku: p.sku, name: p.name, quantity: p.quantity },
        daysUntilStockout: Math.round(daysLeft * 10) / 10,
        risk: daysLeft < 3 ? 'critical' : daysLeft < 7 ? 'high' : 'medium',
        predictedDate,
      });
    }
  }

  predictions.sort((a, b) => a.daysUntilStockout - b.daysUntilStockout);
  return predictions;
};

/**
 * Simple anomaly detection on recent transactions
 * Flags unusually large movements or sudden demand spikes
 */
exports.detectAnomalies = async (days = 7, storeId) => {
  const start = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
  const products = await Product.find({ isActive: true, ...(storeId ? { store: storeId } : {}) });

  const anomalies = [];

  for (const p of products) {
    const txs = await Transaction.find({
      product: p._id,
      status: { $in: ['completed', 'approved'] },
      createdAt: { $gte: start },
    });

    if (txs.length < 2) continue;

    const quantities = txs.map((t) => t.quantity);
    const mean = quantities.reduce((a, b) => a + b, 0) / quantities.length;
    const std = Math.sqrt(
      quantities.reduce((a, b) => a + Math.pow(b - mean, 2), 0) / quantities.length
    );

    for (const t of txs) {
      if (std > 0 && Math.abs(t.quantity - mean) > 2.5 * std) {
        anomalies.push({
          type: 'quantity_outlier',
          product: { _id: p._id, sku: p.sku, name: p.name },
          transaction: { _id: t._id, type: t.type, quantity: t.quantity, date: t.createdAt },
          mean: Math.round(mean * 10) / 10,
          stdDev: Math.round(std * 10) / 10,
          zScore: Math.round(((t.quantity - mean) / std) * 100) / 100,
          message: `Unusual ${t.type} of ${t.quantity} units (avg ${mean.toFixed(1)} ± ${std.toFixed(1)})`,
        });

        // Create alert
        await Alert.create({
          type: 'anomaly',
          severity: 'warning',
          title: `Anomaly detected: ${p.name}`,
          message: `Unusual ${t.type} of ${t.quantity} units on ${t.createdAt.toISOString().slice(0, 10)}`,
          product: p._id,
          store: p.store,
          metadata: { transactionId: t._id, zScore: (t.quantity - mean) / std },
        });
      }
    }
  }

  return anomalies;
};

/**
 * Dashboard KPIs
 */
exports.getDashboardStats = async (storeId) => {
  const mongoose = require('mongoose');
  const Approval = require('../models/Approval');
  const sid = new mongoose.Types.ObjectId(String(storeId));
  const base = { store: sid, isActive: true };
  const soon = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

  const [totalProducts, lowStockCount, outOfStockCount, expiringCount, pendingApprovals, recentTransactions, totalValue, alerts, healthDistribution] =
    await Promise.all([
      Product.countDocuments(base),
      Product.countDocuments({ ...base, quantity: { $gt: 0 }, $expr: { $lte: ['$quantity', '$reorderPoint'] } }),
      Product.countDocuments({ ...base, quantity: { $lte: 0 } }),
      Product.countDocuments({ ...base, expiryDate: { $lte: soon } }),
      Approval.countDocuments({ store: sid, status: 'pending' }),
      Transaction.countDocuments({ store: sid, createdAt: { $gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) } }),
      Product.aggregate([
        { $match: base },
        { $group: { _id: null, value: { $sum: { $multiply: ['$quantity', '$costPrice'] } } } },
      ]),
      Alert.countDocuments({ store: sid, isResolved: false }),
      Product.aggregate([
        { $match: base },
        { $bucket: { groupBy: '$healthScore', boundaries: [0, 40, 60, 80, 101], default: 'other', output: { count: { $sum: 1 } } } },
      ]),
    ]);

  return {
    totalProducts,
    lowStockCount,
    outOfStockCount,
    expiringCount,
    pendingApprovals,
    recentTransactions,
    inventoryValue: totalValue[0]?.value || 0,
    openAlerts: alerts,
    healthDistribution,
  };
};


/**
 * AI demand forecast summary for a single product (demo-ready numbers from history)
 * Returns: current stock, predicted demand over horizon, expected shortage, recommended reorder
 */
exports.getDemandForecastSummary = async (productId, horizonDays = 14) => {
  const product = await Product.findById(productId).populate('supplier category');
  if (!product) throw new Error('Product not found');

  const result = await exports.generateForecast(productId, horizonDays);
  const daily = result.averageDailyDemand || 0;
  const predictedDemand = Math.round(
    (result.forecasts || []).reduce((s, f) => s + (f.predictedDemand || 0), 0)
  );
  // Fallback if forecasts empty
  const predicted = predictedDemand > 0 ? predictedDemand : Math.round(daily * horizonDays);

  const currentStock = product.quantity || 0;
  const expectedShortage = Math.max(0, predicted - currentStock);
  // Recommend enough to cover horizon + safety (7 days) after meeting predicted demand
  const safetyDays = 7;
  const recommendedReorder =
    expectedShortage > 0
      ? Math.max(
          product.reorderQuantity || 0,
          expectedShortage + Math.ceil(daily * safetyDays)
        )
      : currentStock <= product.reorderPoint
        ? Math.max(product.reorderQuantity || 0, Math.ceil(daily * horizonDays) - currentStock)
        : 0;

  // Historical sample size for transparency
  const historyDays = 60;
  const start = new Date(Date.now() - historyDays * 24 * 60 * 60 * 1000);
  const txCount = await Transaction.countDocuments({
    product: productId,
    type: 'out',
    status: { $in: ['completed', 'approved'] },
    createdAt: { $gte: start },
  });

  return {
    product: {
      _id: product._id,
      name: product.name,
      sku: product.sku,
      unit: product.unit,
      reorderPoint: product.reorderPoint,
      reorderQuantity: product.reorderQuantity,
      supplier: product.supplier,
      category: product.category,
    },
    currentStock,
    horizonDays,
    averageDailyDemand: Math.round(daily * 100) / 100,
    predictedDemand: predicted,
    expectedShortage,
    recommendedReorder: Math.max(0, recommendedReorder),
    method: 'exponential_smoothing',
    confidence: txCount >= 10 ? 'high' : txCount >= 3 ? 'medium' : 'low',
    historyTransactions: txCount,
    historyDays,
    dailyForecasts: (result.forecasts || []).map((f) => ({
      date: f.forecastDate,
      predictedDemand: f.predictedDemand,
      confidenceLower: f.confidenceLower,
      confidenceUpper: f.confidenceUpper,
    })),
  };
};

/**
 * Demand forecast summaries for all active products in a store (for Reorder / demo views)
 */
exports.getStoreDemandForecasts = async (storeId, horizonDays = 14) => {
  const products = await Product.find({ store: storeId, isActive: true }).select('_id');
  const summaries = [];
  for (const p of products) {
    try {
      const s = await exports.getDemandForecastSummary(p._id, horizonDays);
      summaries.push(s);
    } catch (e) {
      // skip products that fail
    }
  }
  // Sort: shortages first, then low stock
  summaries.sort((a, b) => {
    if (b.expectedShortage !== a.expectedShortage) return b.expectedShortage - a.expectedShortage;
    return a.currentStock - b.currentStock;
  });
  return summaries;
};


module.exports = exports;
