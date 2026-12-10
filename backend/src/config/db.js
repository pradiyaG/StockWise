const mongoose = require('mongoose');

const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/stockwise');
    console.log(`MongoDB Connected: ${conn.connection.host}`);
    // Replace old global-unique indexes (sku, category name) with per-store ones
    await require('../models/Product').syncIndexes().catch(() => {});
    await require('../models/Category').syncIndexes().catch(() => {});
  } catch (error) {
    console.error(`MongoDB connection error: ${error.message}`);
    process.exit(1);
  }
};

module.exports = connectDB;
