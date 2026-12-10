// Per-category look, wording and feature set.
// `accent` colours feed the CSS variables via <html data-store="...">; see index.css.
export const STORE_THEMES = {
  grocery: {
    label: 'Grocery Store', emoji: '🛒', tagline: 'Fresh stock, zero waste',
    blurb: 'Track produce, dairy and staples with expiry alerts.',
    item: 'Product', items: 'Products', dashTitle: 'Store Overview',
    features: ['expiry', 'scan', 'reorder'],
  },
  bakery: {
    label: 'Bakery', emoji: '🥐', tagline: 'Baked fresh, tracked daily',
    blurb: 'Daily batches, short shelf life and ingredient levels.',
    item: 'Bakery Item', items: 'Bakery Items', dashTitle: 'Bakery Counter',
    features: ['expiry', 'scan', 'reorder'],
  },
  electronics: {
    label: 'Electronics Store', emoji: '🔌', tagline: 'Every gadget accounted for',
    blurb: 'High-value devices with approvals and serial-level tracking.',
    item: 'Device', items: 'Devices', dashTitle: 'Device Inventory',
    features: ['scan', 'reorder', 'approvals'],
  },
  pharmacy: {
    label: 'Pharmacy', emoji: '💊', tagline: 'Safe stock, right on time',
    blurb: 'Medicines with expiry tracking, low-stock alerts and strict audit.',
    item: 'Medicine', items: 'Medicines', dashTitle: 'Pharmacy Overview',
    features: ['expiry', 'scan', 'reorder', 'approvals'],
  },
  clothing: {
    label: 'Clothing Store', emoji: '👗', tagline: 'Styles in, styles out',
    blurb: 'Collections, sizes and seasonal stock movement.',
    item: 'Style', items: 'Styles', dashTitle: 'Collection Overview',
    features: ['scan', 'reorder'],
  },
  hardware: {
    label: 'Hardware Store', emoji: '🔧', tagline: 'Built to keep stock solid',
    blurb: 'Tools, fittings and bulk materials by the unit.',
    item: 'Item', items: 'Items', dashTitle: 'Warehouse Overview',
    features: ['scan', 'reorder'],
  },
  stationery: {
    label: 'Stationery Store', emoji: '✏️', tagline: 'Everything in its place',
    blurb: 'Writing, paper and office supplies with fast reorder.',
    item: 'Supply', items: 'Supplies', dashTitle: 'Supply Overview',
    features: ['scan', 'reorder'],
  },
  restaurant: {
    label: 'Restaurant / Café', emoji: '🍽️', tagline: 'Kitchen stock under control',
    blurb: 'Ingredients, perishables and daily usage.',
    item: 'Ingredient', items: 'Ingredients', dashTitle: 'Kitchen Overview',
    features: ['expiry', 'reorder'],
  },
  other: {
    label: 'Other', emoji: '🏬', tagline: 'Inventory made simple',
    blurb: 'A flexible setup for any kind of shop.',
    item: 'Product', items: 'Products', dashTitle: 'Dashboard',
    features: ['scan', 'reorder'],
  },
};

export const STORE_TYPES = Object.keys(STORE_THEMES);
export const getTheme = (type) => STORE_THEMES[type] || STORE_THEMES.other;
