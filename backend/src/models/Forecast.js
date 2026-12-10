const mongoose = require('mongoose');

const forecastSchema = new mongoose.Schema(
  {
    product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
    period: { type: String, enum: ['daily', 'weekly', 'monthly'], default: 'weekly' },
    forecastDate: { type: Date, required: true },
    predictedDemand: { type: Number, required: true },
    confidenceLower: { type: Number },
    confidenceUpper: { type: Number },
    method: { type: String, default: 'moving_average' }, // moving_average, exponential, linear
    actualDemand: { type: Number }, // filled later for accuracy tracking
    accuracy: { type: Number },
  },
  { timestamps: true }
);

forecastSchema.index({ product: 1, forecastDate: 1 });

module.exports = mongoose.model('Forecast', forecastSchema);
