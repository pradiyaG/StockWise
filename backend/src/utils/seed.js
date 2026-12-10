require('dotenv').config();
const User = require('../models/User');
const Category = require('../models/Category');
const Supplier = require('../models/Supplier');
const Product = require('../models/Product');
const Transaction = require('../models/Transaction');
const Store = require('../models/Store');
const Alert = require('../models/Alert');
const Approval = require('../models/Approval');
const AuditLog = require('../models/AuditLog');
const templates = require('./storeTemplates');
const connectDB = require('../config/db');

const day = 24 * 60 * 60 * 1000;
const inDays = (n) => new Date(Date.now() + n * day);

// [name, categoryIndex, unit, cost, price, qty, reorderPoint, dailyDemand, expiryInDays?]
const DEMO = {
  grocery: {
    name: 'Fresh Basket Grocery',
    supplier: { name: 'AgriFresh Wholesale', leadTimeDays: 2 },
    products: [
      ['Basmati Rice 5kg', 2, 'pack', 420, 520, 64, 20, 6],
      ['Toor Dal 1kg', 2, 'kg', 120, 155, 18, 20, 4],
      ['Full Cream Milk 1L', 1, 'ltr', 52, 62, 9, 30, 25, 3],
      ['Farm Eggs (Tray of 30)', 1, 'pack', 165, 195, 0, 10, 5, 12],
      ['Tomatoes', 0, 'kg', 24, 40, 42, 25, 18, 5],
      ['Bananas', 0, 'kg', 35, 55, 5, 15, 9, 2],
      ['Sunflower Oil 1L', 2, 'ltr', 118, 145, 76, 25, 5],
      ['Orange Juice 1L', 3, 'ltr', 70, 99, 33, 12, 3, 40],
      ['Potato Chips 100g', 4, 'pcs', 18, 30, 0, 40, 15, 90],
      ['Dish Wash Liquid', 5, 'pcs', 85, 120, 28, 10, 2],
    ],
  },
  bakery: {
    name: 'Golden Crust Bakery',
    supplier: { name: 'FlourMill Traders', leadTimeDays: 3 },
    products: [
      ['Sourdough Loaf', 0, 'pcs', 55, 130, 14, 8, 10, 2],
      ['Whole Wheat Bread', 0, 'pcs', 28, 55, 3, 12, 14, 2],
      ['Chocolate Truffle Cake 1kg', 1, 'pcs', 420, 850, 4, 3, 2, 3],
      ['Butter Croissant', 2, 'pcs', 22, 60, 0, 15, 12, 1],
      ['Choco Chip Cookies Box', 3, 'box', 80, 160, 36, 10, 4, 20],
      ['Maida (All-purpose Flour) 25kg', 4, 'kg', 900, 1100, 6, 5, 0.6, 120],
      ['Unsalted Butter 500g', 4, 'pcs', 270, 310, 18, 8, 2, 45],
      ['Cake Boxes 1kg', 5, 'pcs', 12, 25, 240, 60, 8],
    ],
  },
  electronics: {
    name: 'VoltMart Electronics',
    supplier: { name: 'TechSource Distributors', leadTimeDays: 6 },
    products: [
      ['Smartphone X12 128GB', 0, 'pcs', 14500, 17999, 22, 8, 1.2],
      ['Laptop Pro 14"', 1, 'pcs', 48000, 56999, 4, 5, 0.3],
      ['Wireless Earbuds', 2, 'pcs', 900, 1799, 0, 15, 2.5],
      ['USB-C Fast Charger 65W', 3, 'pcs', 450, 899, 7, 20, 3],
      ['Smart LED TV 43"', 4, 'pcs', 17500, 22999, 9, 3, 0.2],
      ['Mirrorless Camera Kit', 5, 'pcs', 38000, 45999, 2, 2, 0.1],
      ['Power Bank 20000mAh', 3, 'pcs', 750, 1399, 48, 15, 2],
    ],
  },
  pharmacy: {
    name: 'CareFirst Pharmacy',
    supplier: { name: 'MediSupply Distributors', leadTimeDays: 3 },
    products: [
      ['Paracetamol 500mg (Strip of 15)', 0, 'strip', 14, 24, 120, 40, 12, 240],
      ['Amoxicillin 250mg Capsules', 0, 'strip', 62, 95, 14, 25, 5, 20],
      ['Cough Syrup 100ml', 1, 'bottle', 48, 82, 0, 15, 3, 150],
      ['Antiseptic Solution 200ml', 2, 'bottle', 55, 90, 22, 10, 1.5, 400],
      ['Adhesive Bandages (Box of 100)', 2, 'box', 70, 120, 9, 10, 1, 700],
      ['Vitamin C 500mg Tablets', 4, 'bottle', 110, 180, 30, 12, 2, 12],
      ['Hand Sanitizer 500ml', 3, 'bottle', 95, 150, 5, 15, 3, 365],
    ],
  },
  clothing: {
    name: 'Urban Thread Boutique',
    supplier: { name: 'Textile Hub Wholesale', leadTimeDays: 7 },
    products: [
      ["Men's Slim Fit Jeans", 0, 'pcs', 650, 1499, 40, 15, 2.2],
      ["Men's Cotton Shirt", 0, 'pcs', 380, 899, 6, 12, 2.5],
      ["Women's Floral Kurti", 1, 'pcs', 340, 799, 0, 15, 3],
      ["Women's Denim Jacket", 1, 'pcs', 900, 2199, 18, 8, 0.8],
      ['Kids Graphic T-Shirt', 2, 'pcs', 150, 399, 55, 20, 2],
      ['Running Shoes', 3, 'pair', 1100, 2499, 11, 10, 1.4],
      ['Leather Belt', 4, 'pcs', 180, 499, 3, 10, 1],
    ],
  },
  hardware: {
    name: 'IronWorks Hardware',
    supplier: { name: 'BuildRight Traders', leadTimeDays: 4 },
    products: [
      ['Claw Hammer 16oz', 0, 'pcs', 220, 380, 24, 8, 0.7],
      ['PVC Pipe 1" (3m)', 1, 'pcs', 160, 260, 7, 15, 3],
      ['Copper Wire 2.5mm (90m)', 2, 'pcs', 1700, 2300, 12, 6, 0.5],
      ['Exterior Wall Paint 20L', 3, 'pcs', 3200, 4200, 0, 4, 0.3],
      ['Wood Screws Assorted (Box)', 4, 'box', 90, 160, 65, 20, 2],
      ['Cordless Drill 12V', 0, 'pcs', 2100, 3299, 5, 4, 0.2],
    ],
  },
  stationery: {
    name: 'PaperTrail Stationery',
    supplier: { name: 'OfficeWorld Supplies', leadTimeDays: 3 },
    products: [
      ['Ball Pens Blue (Pack of 10)', 0, 'pack', 45, 90, 150, 40, 8],
      ['A4 Copier Paper (500 sheets)', 1, 'ream', 210, 290, 18, 25, 6],
      ['Spiral Notebook 200pg', 1, 'pcs', 38, 75, 4, 30, 9],
      ['Acrylic Paint Set (12)', 2, 'box', 160, 320, 22, 8, 1],
      ['Stapler with Pins', 3, 'pcs', 65, 140, 0, 10, 1.2],
      ['Highlighters (Pack of 5)', 0, 'pack', 70, 140, 37, 15, 2],
    ],
  },
  restaurant: {
    name: 'Spice Route Café',
    supplier: { name: 'Daily Fresh Foods', leadTimeDays: 1 },
    products: [
      ['Tomatoes', 0, 'kg', 24, 0, 18, 15, 8, 4],
      ['Chicken Breast', 1, 'kg', 190, 0, 6, 12, 7, 2],
      ['Paneer', 2, 'kg', 260, 0, 9, 6, 3, 5],
      ['Basmati Rice 25kg', 3, 'kg', 1500, 0, 5, 3, 0.9, 200],
      ['Cold Coffee Concentrate 1L', 4, 'ltr', 320, 0, 0, 5, 1.5, 30],
      ['Cooking Oil 15L', 3, 'ltr', 1700, 0, 4, 3, 0.8, 180],
    ],
  },
};

const seed = async () => {
  await connectDB();
  console.log('Clearing existing data...');
  await Promise.all([User, Category, Supplier, Product, Transaction, Store, Alert, Approval, AuditLog].map((m) => m.deleteMany({})));
  await Promise.all([Product, Category].map((m) => m.syncIndexes().catch(() => {})));

  const ownerPerms = { canApprove: true, canManageUsers: false, canViewReports: true, canEditInventory: true };
  // One demo owner account per store category: <type>@stockwise.com / <type>123
  const owners = {};
  for (const type of Object.keys(DEMO)) {
    owners[type] = await User.create({
      name: `${templates[type].label} Owner`, email: `${type}@stockwise.com`, password: `${type}123`, role: 'owner', permissions: ownerPerms,
    });
  }
  await User.create({ name: 'Admin User', email: 'admin@stockwise.com', password: 'admin123', role: 'admin', permissions: { ...ownerPerms, canManageUsers: true } });

  const analyticsService = require('../services/analyticsService');
  const inventoryService = require('../services/inventoryService');

  for (const [type, demo] of Object.entries(DEMO)) {
    const tpl = templates[type];
    console.log(`Creating ${tpl.label}...`);
    const owner = owners[type];
    const store = await Store.create({ owner: owner._id, name: demo.name, type });
    const cats = await Category.insertMany(tpl.categories.map((name) => ({ name, store: store._id })));
    const supplier = await Supplier.create({ ...demo.supplier, store: store._id });

    const products = await Product.insertMany(
      demo.products.map(([name, ci, unit, cost, price, qty, rp, demand, exp], i) => ({
        store: store._id,
        sku: `${tpl.skuPrefix}-${String(i + 1).padStart(3, '0')}`,
        name,
        category: cats[ci]._id,
        supplier: supplier._id,
        unit,
        costPrice: cost,
        sellingPrice: price,
        quantity: qty,
        reorderPoint: rp,
        reorderQuantity: rp * 4,
        averageDailyDemand: demand,
        expiryTracking: exp !== undefined,
        expiryDate: exp !== undefined ? inDays(exp) : undefined,
        barcode: `89${type.length}${String(Date.now()).slice(-5)}${i}${i}`,
        lastStockoutDate: qty === 0 ? new Date() : undefined,
      }))
    );

    for (let i = 0; i < 50; i++) {
      const p = products[Math.floor(Math.random() * products.length)];
      const t = ['in', 'out', 'out', 'out'][Math.floor(Math.random() * 4)];
      const qty = Math.floor(Math.random() * 6) + 1;
      const date = inDays(-Math.floor(Math.random() * 40));
      await Transaction.create({
        store: store._id, type: t, product: p._id, quantity: qty,
        previousQuantity: p.quantity, newQuantity: t === 'in' ? p.quantity + qty : Math.max(0, p.quantity - qty),
        unitCost: p.costPrice, totalValue: qty * p.costPrice, status: 'completed',
        performedBy: owner._id, createdAt: date, updatedAt: date,
      });
    }

    await analyticsService.calculateAllHealthScores(store._id);
    for (const p of await Product.find({ store: store._id })) await inventoryService.checkStockLevels(p);
  }

  console.log('\n✅ Seed completed! One login per store category:');
  Object.keys(DEMO).forEach((t) => console.log(`  ${templates[t].label.padEnd(18)} ${t}@stockwise.com / ${t}123`));
  console.log('');
  process.exit(0);
};

seed().catch((e) => { console.error(e); process.exit(1); });
