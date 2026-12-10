// Per-category defaults applied when an owner creates a store.
module.exports = {
  grocery: {
    label: 'Grocery Store', skuPrefix: 'GR', perishable: true, units: ['kg', 'g', 'ltr', 'pcs', 'pack'],
    categories: ['Fruits & Vegetables', 'Dairy & Eggs', 'Staples & Grains', 'Beverages', 'Snacks', 'Household'],
  },
  bakery: {
    label: 'Bakery', skuPrefix: 'BK', perishable: true, units: ['pcs', 'kg', 'box', 'dozen'],
    categories: ['Breads', 'Cakes', 'Pastries', 'Cookies & Biscuits', 'Baking Ingredients', 'Packaging'],
  },
  electronics: {
    label: 'Electronics Store', skuPrefix: 'EL', perishable: false, units: ['pcs', 'box', 'set'],
    categories: ['Mobiles', 'Laptops & Computers', 'Audio', 'Accessories', 'Home Appliances', 'Cameras'],
  },
  pharmacy: {
    label: 'Pharmacy', skuPrefix: 'PH', perishable: true, units: ['strip', 'bottle', 'box', 'pcs'],
    categories: ['Tablets', 'Syrups', 'First Aid', 'Personal Care', 'Supplements'],
  },
  clothing: {
    label: 'Clothing Store', skuPrefix: 'CL', perishable: false, units: ['pcs', 'set', 'pair'],
    categories: ['Men', 'Women', 'Kids', 'Footwear', 'Accessories'],
  },
  hardware: {
    label: 'Hardware Store', skuPrefix: 'HW', perishable: false, units: ['pcs', 'kg', 'box', 'm'],
    categories: ['Tools', 'Plumbing', 'Electrical', 'Paint', 'Fasteners'],
  },
  stationery: {
    label: 'Stationery Store', skuPrefix: 'ST', perishable: false, units: ['pcs', 'pack', 'box', 'ream'],
    categories: ['Writing', 'Paper & Notebooks', 'Art Supplies', 'Office Supplies'],
  },
  restaurant: {
    label: 'Restaurant / Café', skuPrefix: 'RS', perishable: true, units: ['kg', 'ltr', 'pcs', 'pack'],
    categories: ['Produce', 'Meat & Seafood', 'Dairy', 'Dry Goods', 'Beverages'],
  },
  other: {
    label: 'Other', skuPrefix: 'GN', perishable: false, units: ['pcs', 'kg', 'box'],
    categories: ['General'],
  },
};
