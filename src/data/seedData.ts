
import type { AppState, ShippingMethodId } from '../types/supermart';

// ------------------------------------------------------
// IMAGE PATH HELPER
// ------------------------------------------------------

const image = (filename: string): string => {
  const baseUrl = import.meta.env.BASE_URL || '/';
  return `${baseUrl.replace(/\/?$/, '/')}src/assets/images/${filename}`;
};

// ------------------------------------------------------
// IMAGE LIBRARY
// ------------------------------------------------------

export const IMG = {
  // Category images
  staples: image('prod_rice_staples_1798470488836.jpg'),
  oilFlour: image('prod_oil_flour_1798474773090.jpg'),
  spicesTea: image('prod_spices_tea_1798474793391.jpg'),
  vegetables: image('prod_fresh_tomatoes_1798470490330.jpg'),
  onionsPotatoes: image('prod_onions_potatoes_1798474770504.jpg'),
  carrotsSpinach: image('prod_carrots_spinach_1798474794943.jpg'),
  fruits: image('prod_ripe_mangoes_1798470488310.jpg'),
  applesOranges: image('prod_apples_oranges_1798474774325.jpg'),
  meatEggs: image('prod_chicken_eggs_1798470489711.jpg'),
  seafood: image('prod_seafood_mutton_1798474775488.jpg'),
  dairyBakery: image('prod_dairy_bakery_1798470489316.jpg'),
  butterCheese: image('prod_butter_cheese_1798474773141.jpg'),
  coffeeSnacks: image('prod_coffee_household_1798470487124.jpg'),
  snacksBiscuits: image('prod_snacks_biscuits_1798474793289.jpg'),
  household: image('prod_household_clean_1798474775773.jpg'),

  // Product images
  rice: image('sku_basmati_rice_1798475859322.jpg'),
  dal: image('sku_toor_dal_1798475859528.jpg'),
  oil: image('sku_groundnut_oil_1798475860362.jpg'),
  atta: image('sku_chakki_atta_1798475859946.jpg'),
  turmeric: image('sku_turmeric_powder_1798475859526.jpg'),
  chilli: image('sku_chilli_powder_1798475861127.jpg'),
  tomato: image('sku_red_tomatoes_1798475837460.jpg'),
  broccoli: image('sku_green_broccoli_1798475838370.jpg'),
  onion: image('sku_red_onions_1798475837418.jpg'),
  potato: image('sku_golden_potatoes_1798475837516.jpg'),
  carrot: image('sku_ooty_carrots_1798475837582.jpg'),
  spinach: image('sku_spinach_capsicum_1798475838408.jpg'),
  mango: image('sku_ripe_mangoes_1798475858724.jpg'),
  banana: image('sku_robusta_bananas_1798475836316.jpg'),
  apple: image('sku_red_apples_1798475836070.jpg'),
  orange: image('sku_nagpur_oranges_1798475837326.jpg'),
  grapes: image('sku_green_grapes_1798475837999.jpg'),
  chicken: image('sku_curry_chicken_1798475860620.jpg'),
  eggs: image('sku_brown_eggs_1798475860535.jpg'),
  prawns: image('sku_tiger_prawns_1798475860973.jpg'),
  salmon: image('sku_salmon_fillet_1798475882839.jpg'),
  chickenBreast: image('sku_chicken_breast_1798475884977.jpg'),
  milk: image('sku_fresh_milk_1798475883851.jpg'),
  bread: image('sku_wheat_bread_1798475884045.jpg'),
  curd: image('sku_homestyle_curd_1798475884914.jpg'),
  butter: image('sku_salted_butter_1798475884705.jpg'),
  paneer: image('sku_malai_paneer_1798475945053.jpg'),
  croissant: image('sku_croissant_honey_1798475884716.jpg'),
  coffee: image('sku_filter_coffee_1798475885012.jpg'),
  chips: image('sku_kettle_chips_1798475962353.jpg'),
  tea: image('sku_assam_tea_1798475962601.jpg'),
  nuts: image('sku_roasted_nuts_1798475962880.jpg'),
  cookies: image('sku_oat_cookies_1798475965169.jpg'),
  dishwash: image('sku_dishwash_liquid_1798475963195.jpg'),
  detergent: image('sku_laundry_detergent_1798475964089.jpg'),
  towels: image('sku_kitchen_towels_1798475963591.jpg'),
  brush: image('sku_scrub_brush_1798475963968.jpg'),
  surface: image('sku_surface_cleaner_1798475964899.jpg'),
};

// ------------------------------------------------------
// SHIPPING OPTIONS
// ------------------------------------------------------

interface ShippingOption {
  id: ShippingMethodId;
  title: string;
  label: string;
  description: string;
  eta: string;
  baseFee: number;
  freeAbove: number;
}

export const SHIPPING_OPTIONS: ShippingOption[] = [
  {
    id: 'standard',
    title: 'Standard Delivery',
    label: 'Standard Delivery',
    description: 'Affordable standard delivery',
    eta: 'Delivery within 2–3 days',
    baseFee: 40,
    freeAbove: 500,
  },
  {
    id: 'express',
    title: 'Express Delivery',
    label: 'Express Delivery',
    description: 'Fast delivery',
    eta: 'Same day / next day',
    baseFee: 60,
    freeAbove: 1000,
  },
  {
    id: 'scheduled',
    title: 'Scheduled Delivery',
    label: 'Scheduled Delivery',
    description: 'Choose your preferred delivery slot',
    eta: 'Choose a delivery time',
    baseFee: 30,
    freeAbove: 750,
  },
  {
    id: 'pickup',
    title: 'Store Pickup',
    label: 'Store Pickup',
    description: 'Collect your order from the store',
    eta: 'Collect from store',
    baseFee: 0,
    freeAbove: 0,
  },
];

// ------------------------------------------------------
// STUDIO IMAGE GALLERY
// ------------------------------------------------------

export const STUDIO_GALLERY = [
  { id: 'rice', label: 'Basmati Rice', url: IMG.rice },
  { id: 'dal', label: 'Toor Dal', url: IMG.dal },
  { id: 'oil', label: 'Groundnut Oil', url: IMG.oil },
  { id: 'atta', label: 'Chakki Atta', url: IMG.atta },
  { id: 'turmeric', label: 'Turmeric Powder', url: IMG.turmeric },
  { id: 'chilli', label: 'Chilli Powder', url: IMG.chilli },
  { id: 'tomato', label: 'Tomatoes', url: IMG.tomato },
  { id: 'broccoli', label: 'Broccoli', url: IMG.broccoli },
  { id: 'onion', label: 'Red Onions', url: IMG.onion },
  { id: 'potato', label: 'Potatoes', url: IMG.potato },
  { id: 'carrot', label: 'Carrots', url: IMG.carrot },
  { id: 'spinach', label: 'Spinach', url: IMG.spinach },
  { id: 'mango', label: 'Mangoes', url: IMG.mango },
  { id: 'banana', label: 'Bananas', url: IMG.banana },
  { id: 'apple', label: 'Apples', url: IMG.apple },
  { id: 'orange', label: 'Oranges', url: IMG.orange },
  { id: 'grapes', label: 'Grapes', url: IMG.grapes },
  { id: 'chicken', label: 'Chicken', url: IMG.chicken },
  { id: 'eggs', label: 'Eggs', url: IMG.eggs },
  { id: 'prawns', label: 'Prawns', url: IMG.prawns },
  { id: 'salmon', label: 'Salmon', url: IMG.salmon },
  { id: 'chickenBreast', label: 'Chicken Breast', url: IMG.chickenBreast },
  { id: 'milk', label: 'Milk', url: IMG.milk },
  { id: 'bread', label: 'Bread', url: IMG.bread },
  { id: 'curd', label: 'Curd', url: IMG.curd },
  { id: 'butter', label: 'Butter', url: IMG.butter },
  { id: 'paneer', label: 'Paneer', url: IMG.paneer },
  { id: 'croissant', label: 'Croissant', url: IMG.croissant },
  { id: 'coffee', label: 'Coffee', url: IMG.coffee },
  { id: 'chips', label: 'Chips', url: IMG.chips },
  { id: 'tea', label: 'Tea', url: IMG.tea },
  { id: 'nuts', label: 'Nuts', url: IMG.nuts },
  { id: 'cookies', label: 'Cookies', url: IMG.cookies },
  { id: 'dishwash', label: 'Dishwash Liquid', url: IMG.dishwash },
  { id: 'detergent', label: 'Detergent', url: IMG.detergent },
  { id: 'towels', label: 'Kitchen Towels', url: IMG.towels },
  { id: 'brush', label: 'Scrub Brush', url: IMG.brush },
  { id: 'surface', label: 'Surface Cleaner', url: IMG.surface },
];

// ------------------------------------------------------
// INITIAL APPLICATION STATE
// ------------------------------------------------------

// Starter state. Replace with your original catalogue data
// when restoring the original 38-product demo dataset.

export const INITIAL_STATE: AppState = {
  categories: [
    {
      id: 'cat-staples',
      name: 'Rice & Staples',
      shortName: 'Staples',
      imageUrl: IMG.staples,
      description: 'Rice, dal and everyday staples',
      accentBg: '#FEF3C7',
      accentText: '#B45309',
      sortOrder: 1,
    },
    {
      id: 'cat-oil',
      name: 'Oil & Flour',
      shortName: 'Oil & Flour',
      imageUrl: IMG.oilFlour,
      description: 'Cooking oil and flour',
      accentBg: '#FEF3C7',
      accentText: '#B45309',
      sortOrder: 2,
    },
    {
      id: 'cat-spices',
      name: 'Spices & Tea',
      shortName: 'Spices',
      imageUrl: IMG.spicesTea,
      description: 'Spices, tea and seasonings',
      accentBg: '#FCE7F3',
      accentText: '#BE185D',
      sortOrder: 3,
    },
    {
      id: 'cat-vegetables',
      name: 'Fresh Vegetables',
      shortName: 'Vegetables',
      imageUrl: IMG.vegetables,
      description: 'Fresh vegetables',
      accentBg: '#DCFCE7',
      accentText: '#15803D',
      sortOrder: 4,
    },
    {
      id: 'cat-fruits',
      name: 'Fresh Fruits',
      shortName: 'Fruits',
      imageUrl: IMG.fruits,
      description: 'Fresh seasonal fruits',
      accentBg: '#FFEDD5',
      accentText: '#C2410C',
      sortOrder: 5,
    },
    {
      id: 'cat-meat',
      name: 'Meat & Eggs',
      shortName: 'Meat',
      imageUrl: IMG.meatEggs,
      description: 'Meat and eggs',
      accentBg: '#FEE2E2',
      accentText: '#B91C1C',
      sortOrder: 6,
    },
    {
      id: 'cat-seafood',
      name: 'Seafood',
      shortName: 'Seafood',
      imageUrl: IMG.seafood,
      description: 'Fresh seafood',
      accentBg: '#DBEAFE',
      accentText: '#1D4ED8',
      sortOrder: 7,
    },
    {
      id: 'cat-dairy',
      name: 'Dairy & Bakery',
      shortName: 'Dairy',
      imageUrl: IMG.dairyBakery,
      description: 'Dairy and bakery products',
      accentBg: '#F3E8FF',
      accentText: '#7E22CE',
      sortOrder: 8,
    },
    {
      id: 'cat-snacks',
      name: 'Coffee & Snacks',
      shortName: 'Snacks',
      imageUrl: IMG.coffeeSnacks,
      description: 'Coffee, snacks and biscuits',
      accentBg: '#FFEDD5',
      accentText: '#9A3412',
      sortOrder: 9,
    },
    {
      id: 'cat-household',
      name: 'Household',
      shortName: 'Household',
      imageUrl: IMG.household,
      description: 'Household cleaning products',
      accentBg: '#E0F2FE',
      accentText: '#0369A1',
      sortOrder: 10,
    },
  ],

  // Original 38-product catalogue was not supplied.
  products: [],

  addresses: [
    {
      id: 'addr-demo',
      label: 'Home',
      recipient: 'Demo Customer',
      phone: '9876543210',
      line1: 'Main Road',
      area: 'Salem',
      pincode: '636001',
      serviceable: true,
      isDefault: true,
    },
  ],

  customers: [
    {
      id: 'cust-demo',
      name: 'Demo Customer',
      phone: '9876543210',
      email: 'customer@supermart.in',
      tier: 'Silver',
      loyaltyPoints: 50,
      walletBalance: 0,
      totalOrders: 0,
      lifetimeSpend: 0,
      memberSince: new Date().toISOString().slice(0, 10),
    },
  ],

  activeCustomerId: 'cust-demo',
  customerLoggedIn: false,

  coupons: [
    {
      code: 'WELCOME50',
      title: 'Welcome Offer',
      description: 'Save ₹50 on your order',
      discountAmount: 50,
      minOrder: 500,
      tag: 'WELCOME',
    },
  ],

  recentSearches: [],
  salesTrend: [],
  orders: [],
  posBills: [],
  heldBills: [],
  partners: [],
  stockMovements: [],
  commissions: [],
  settlements: [],
  auditLogs: [],
  staff: [],

  shift: {
    isOpen: false,
    cashierName: 'Demo Cashier',
    cashierUsername: 'cashier',
    openedAt: '',
    openingFloat: 2000,
    cashSales: 0,
    upiSales: 0,
    cardSales: 0,
    billsCount: 0,
  },

  wishlist: [],
  customerCart: [],

  activePartnerId: '',
  partnerLoggedIn: false,

  commissionPerDelivery: 25,
  pointsPerDelivery: 10,
  freeDeliveryThreshold: 500,
  deliveryFee: 40,
};
