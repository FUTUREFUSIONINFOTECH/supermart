import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  Address,
  AppState,
  Category,
  CustomerProfile,
  DeliveryPartner,
  ImageCrop,
  Order,
  OrderItemSnapshot,
  OrderStatus,
  PosBill,
  PosBillItem,
  Product,
  ProductVariant,
  ShippingMethodId,
  StaffMember,
  StockMovementType,
} from '../types/supermart';
import { INITIAL_STATE, IMG, SHIPPING_OPTIONS } from '../data/seedData';
import { AppLang } from '../data/i18n';

const STORAGE_KEY = 'supermart360_demo_state_v6';
const LANG_STORAGE_KEY = 'supermart360_lang';
const THEME_STORAGE_KEY = 'supermart360_theme';

export type AppThemeId = 'forest' | 'teal' | 'cobalt' | 'terracotta';

export const THEME_OPTIONS: { id: AppThemeId; label: string; swatch: string }[] = [
  { id: 'forest', label: 'Forest Green', swatch: '#145339' },
  { id: 'teal', label: 'Fresh Teal', swatch: '#0f766e' },
  { id: 'cobalt', label: 'Royal Blue', swatch: '#1d4ed8' },
  { id: 'terracotta', label: 'Warm Terracotta', swatch: '#c2410c' },
];

interface PlaceOrderPayload {
  address: Address;
  shippingMethod?: ShippingMethodId;
  deliverySlot: string;
  paymentMethod: 'Online' | 'COD';
  couponCode?: string;
  note?: string;
}

interface ToastMessage {
  id: number;
  text: string;
  tone: 'success' | 'info' | 'error';
}

export interface AddProductPayload {
  categoryId: string;
  name: string;
  brand: string;
  description?: string;
  imageUrl: string;
  imageCrop?: ImageCrop;
  variantLabel: string;
  sku: string;
  barcode: string;
  mrp: number;
  sellingPrice: number;
  costPrice?: number;
  taxRate: number;
  onHand: number;
  reorderLevel?: number;
  expiryDate?: string;
  isBestSeller?: boolean;
}

export interface UpdateProductPayload {
  productId: string;
  name: string;
  brand: string;
  categoryId: string;
  description: string;
  imageUrl: string;
  imageCrop?: ImageCrop;
  isBestSeller?: boolean;
}

interface StoreContextValue {
  state: AppState;
  lang: AppLang;
  setLang: (lang: AppLang) => void;
  theme: AppThemeId;
  setTheme: (theme: AppThemeId) => void;
  toast: ToastMessage | null;
  clearToast: () => void;
  notify: (text: string, tone?: 'success' | 'info' | 'error') => void;
  resetDemo: () => void;

  // Customer auth & addresses
  loginCustomer: (phoneOrEmail: string, name?: string) => void;
  logoutCustomer: () => void;
  addRecentSearch: (term: string) => void;
  addAddress: (addr: Omit<Address, 'id'>) => void;
  deleteAddress: (id: string) => void;
  setDefaultAddress: (id: string) => void;

  // Cart & wishlist
  addToCart: (productId: string, variantId: string, qty?: number) => void;
  updateCartQty: (variantId: string, delta: number) => void;
  clearCart: () => void;
  toggleWishlist: (productId: string) => void;

  // Orders & lifecycle
  placeCustomerOrder: (payload: PlaceOrderPayload) => { ok: boolean; order?: Order; error?: string };
  updateOrderStatus: (orderId: string, status: OrderStatus, actor?: string, note?: string) => void;
  assignDeliveryPartner: (orderId: string, partnerId: string) => void;
  cancelOrder: (orderId: string, reason: string, actor?: string) => void;
  reorderToCart: (orderId: string) => void;

  // Delivery partner auth & actions
  setActivePartner: (partnerId: string) => void;
  loginDeliveryPartner: (username: string, password: string) => { ok: boolean; error?: string };
  logoutDeliveryPartner: () => void;
  addDeliveryPartner: (payload: {
    name: string;
    phone: string;
    username: string;
    password: string;
    vehicle: string;
    vehicleNumber: string;
  }) => { ok: boolean; error?: string };
  togglePartnerActive: (partnerId: string) => void;
  togglePartnerAvailability: (partnerId: string) => void;
  partnerAcceptOrder: (orderId: string) => void;
  partnerRejectOrder: (orderId: string, reason: string) => void;
  partnerConfirmPickup: (orderId: string) => void;
  partnerStartDelivery: (orderId: string) => void;
  partnerVerifyOtpAndComplete: (orderId: string, enteredOtp: string, codCollected?: number) => { ok: boolean; error?: string };

  // Staff / POS Cashier management
  addStaffMember: (payload: {
    name: string;
    phone: string;
    username: string;
    password: string;
    role: StaffMember['role'];
    permissions: string;
  }) => { ok: boolean; error?: string };
  setActiveCashier: (staffId: string) => void;

  // POS operations
  completePosBill: (payload: {
    registerMode: 'Barcode POS' | 'Touch POS';
    items: PosBillItem[];
    discount: number;
    paymentMethod: 'Cash' | 'UPI' | 'Card';
    customerPhone?: string;
    cashReceived?: number;
  }) => { ok: boolean; bill?: PosBill; error?: string };
  holdPosBill: (label: string, customerPhone: string, items: PosBillItem[], discount: number) => void;
  resumeHeldBill: (heldId: string) => { items: PosBillItem[]; discount: number; customerPhone: string } | null;
  toggleShift: (openingFloat?: number) => void;
  closeShiftWithCount: (countedCash: number) => void;

  // Inventory, catalog, variants & categories
  adjustStock: (productId: string, variantId: string, delta: number, type: StockMovementType, reason: string, actor?: string) => void;
  updateVariantPrice: (productId: string, variantId: string, sellingPrice: number) => void;
  updateVariant: (productId: string, variantId: string, patch: Partial<ProductVariant>) => void;
  addVariantToProduct: (productId: string, payload: Omit<ProductVariant, 'id' | 'productId'>) => void;
  addNewProduct: (payload: AddProductPayload) => void;
  updateProduct: (payload: UpdateProductPayload) => void;
  deleteProduct: (productId: string) => void;
  addCategory: (payload: { name: string; shortName: string; imageUrl: string; description?: string }) => void;
  updateCategory: (payload: { id: string; name: string; shortName: string; imageUrl: string; description?: string }) => void;
  deleteCategory: (categoryId: string) => void;

  // Finance & settlements
  recordCodHandover: (partnerId: string, amount: number) => void;
  settlePartnerCommission: (partnerId: string) => void;
  updateCommissionRule: (commissionPerDelivery: number, pointsPerDelivery: number) => void;

  // Helpers
  findVariant: (variantId: string) => { product: Product; variant: ProductVariant } | null;
  availableStock: (variant: ProductVariant) => number;
  calcShippingFee: (subtotal: number, method: ShippingMethodId) => number;
  calcCouponDiscount: (subtotal: number, code?: string) => { amount: number; appliedCode?: string };
  activeCustomer: CustomerProfile;
}

const StoreContext = createContext<StoreContextValue | null>(null);

// Access browser storage safely. This also prevents crashes in preview/SSR environments.
function getStorageItem(key: string): string | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function setStorageItem(key: string, value: string): boolean {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return false;
    window.localStorage.setItem(key, value);
    return true;
  } catch {
    // localStorage can fail when the browser quota is exceeded, especially
    // when product photos are stored as Base64 data URLs.
    return false;
  }
}

function removeStorageItem(key: string): void {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.removeItem(key);
    }
  } catch {
    // Ignore unavailable browser storage.
  }
}

function loadInitialState(): AppState {
  const raw = getStorageItem(STORAGE_KEY);
  if (!raw) return INITIAL_STATE;

  try {
    const parsed = JSON.parse(raw) as Partial<AppState>;

    // Validate the essential collections, then merge defaults so newly added
    // fields in later app versions do not become undefined in older saved data.
    if (
      !parsed ||
      !Array.isArray(parsed.products) ||
      !Array.isArray(parsed.customers)
    ) {
      return INITIAL_STATE;
    }

    return {
      ...INITIAL_STATE,
      ...parsed,
      // Keep user-created image URLs/data URLs exactly as saved,
      // and ensure default products appear if an older empty snapshot was cached.
      products: parsed.products.length > 0 ? parsed.products : INITIAL_STATE.products,
      customers: parsed.customers.length > 0 ? parsed.customers : INITIAL_STATE.customers,
      partners: Array.isArray(parsed.partners) && parsed.partners.length > 0 ? parsed.partners : INITIAL_STATE.partners,
      staff: Array.isArray(parsed.staff) && parsed.staff.length > 0 ? parsed.staff : INITIAL_STATE.staff,
    } as AppState;
  } catch {
    return INITIAL_STATE;
  }
}

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AppState>(loadInitialState);
  const [lang, setLangState] = useState<AppLang>(() => {
    const saved = getStorageItem(LANG_STORAGE_KEY);
    return saved === 'ta' ? 'ta' : 'en';
  });
  const [theme, setThemeState] = useState<AppThemeId>(() => {
    const saved = getStorageItem(THEME_STORAGE_KEY);
    if (saved === 'forest' || saved === 'teal' || saved === 'cobalt' || saved === 'terracotta') {
      return saved;
    }
    return 'forest';
  });
  const [toast, setToast] = useState<ToastMessage | null>(null);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  const setTheme = (next: AppThemeId) => {
    setThemeState(next);
    setStorageItem(THEME_STORAGE_KEY, next);
  };

  const setLang = (next: AppLang) => {
    setLangState(next);
    setStorageItem(LANG_STORAGE_KEY, next);
  };

  useEffect(() => {
    const saved = setStorageItem(STORAGE_KEY, JSON.stringify(state));

    if (!saved) {
      setToast({
        id: Date.now(),
        text: 'Could not save changes. Browser storage may be full; large uploaded images can exceed the local storage limit.',
        tone: 'error',
      });
    }
  }, [state]);

  const notify = (text: string, tone: 'success' | 'info' | 'error' = 'success') => {
    setToast({ id: Date.now(), text, tone });
  };

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(t);
  }, [toast]);

  const findVariant = (variantId: string) => {
    for (const product of state.products) {
      const variant = product.variants.find((v) => v.id === variantId);
      if (variant) return { product, variant };
    }
    return null;
  };

  const availableStock = (variant: ProductVariant) => Math.max(0, variant.onHand - variant.reserved);

  const calcShippingFee = (subtotal: number, method: ShippingMethodId) => {
    if (subtotal === 0) return 0;
    const opt = SHIPPING_OPTIONS.find((s) => s.id === method);
    if (!opt || opt.baseFee === 0) return 0;
    return subtotal >= opt.freeAbove ? 0 : opt.baseFee;
  };

  const calcCouponDiscount = (subtotal: number, code?: string) => {
    const clean = (code ?? '').trim().toUpperCase();
    if (!clean) return { amount: 0 };
    const found = state.coupons.find((c) => c.code === clean);
    if (!found || subtotal < found.minOrder) return { amount: 0 };
    return { amount: found.discountAmount, appliedCode: found.code };
  };

  const activeCustomer =
    state.customers.find((c) => c.id === state.activeCustomerId) ?? state.customers[0];

  const resetDemo = () => {
    removeStorageItem(STORAGE_KEY);
    setState(INITIAL_STATE);
    notify('Demo reset to full 38-product catalogue', 'info');
  };

  // Customer Auth
  const loginCustomer = (phoneOrEmail: string, name?: string) => {
    const clean = phoneOrEmail.trim();
    const existing = state.customers.find(
      (c) => c.phone.includes(clean) || c.email.toLowerCase() === clean.toLowerCase()
    );
    if (existing) {
      const providedName = name?.trim();
      const displayName = providedName || existing.name;
      setState((prev) => ({
        ...prev,
        customers: providedName
          ? prev.customers.map((c) => (c.id === existing.id ? { ...c, name: providedName } : c))
          : prev.customers,
        activeCustomerId: existing.id,
        customerLoggedIn: true,
      }));
      notify(`Welcome back, ${displayName}`);
      return;
    }
    const created: CustomerProfile = {
      id: `cust-${Date.now()}`,
      name: name?.trim() || 'SuperMart Member',
      phone: clean.includes('@') ? '+91 98400 00000' : clean,
      email: clean.includes('@') ? clean : `${clean.replace(/\D/g, '').slice(-6)}@supermart.in`,
      tier: 'Silver',
      loyaltyPoints: 50,
      walletBalance: 0,
      totalOrders: 0,
      lifetimeSpend: 0,
      memberSince: new Date().toISOString().slice(0, 10),
    };
    setState((prev) => ({
      ...prev,
      customers: [created, ...prev.customers],
      activeCustomerId: created.id,
      customerLoggedIn: true,
    }));
    notify(`Account created for ${created.name} (+50 welcome pts)`);
  };

  const logoutCustomer = () => {
    setState((prev) => ({ ...prev, customerLoggedIn: false }));
    notify('Signed out of customer account', 'info');
  };

  const addRecentSearch = (term: string) => {
    const clean = term.trim();
    if (!clean) return;
    setState((prev) => ({
      ...prev,
      recentSearches: [clean, ...prev.recentSearches.filter((t) => t.toLowerCase() !== clean.toLowerCase())].slice(0, 6),
    }));
  };

  const addToCart = (productId: string, variantId: string, qty = 1) => {
    const found = state.products.find((p) => p.id === productId)?.variants.find((v) => v.id === variantId);
    if (!found) return;
    const avail = Math.max(0, found.onHand - found.reserved);
    const existing = state.customerCart.find((c) => c.variantId === variantId);
    if ((existing?.quantity ?? 0) + qty > avail) {
      notify(`Only ${avail} unit(s) currently available`, 'error');
      return;
    }
    setState((prev) => {
      const idx = prev.customerCart.findIndex((c) => c.variantId === variantId);
      const nextCart =
        idx >= 0
          ? prev.customerCart.map((c, i) => (i === idx ? { ...c, quantity: c.quantity + qty } : c))
          : [...prev.customerCart, { productId, variantId, quantity: qty }];
      return { ...prev, customerCart: nextCart };
    });
    notify(`Added ${found.label} to cart`);
  };

  const updateCartQty = (variantId: string, delta: number) => {
    setState((prev) => {
      const target = prev.customerCart.find((c) => c.variantId === variantId);
      if (!target) return prev;
      const nextQty = target.quantity + delta;
      if (nextQty <= 0) return { ...prev, customerCart: prev.customerCart.filter((c) => c.variantId !== variantId) };
      if (delta > 0) {
        const variant = prev.products.flatMap((p) => p.variants).find((v) => v.id === variantId);
        if (variant && nextQty > Math.max(0, variant.onHand - variant.reserved)) {
          notify('Reached available stock limit', 'error');
          return prev;
        }
      }
      return { ...prev, customerCart: prev.customerCart.map((c) => (c.variantId === variantId ? { ...c, quantity: nextQty } : c)) };
    });
  };

  const clearCart = () => setState((prev) => ({ ...prev, customerCart: [] }));

  const toggleWishlist = (productId: string) => {
    setState((prev) => ({
      ...prev,
      wishlist: prev.wishlist.includes(productId) ? prev.wishlist.filter((id) => id !== productId) : [...prev.wishlist, productId],
    }));
  };

  const addAddress = (addr: Omit<Address, 'id'>) => {
    setState((prev) => {
      const newAddr: Address = { ...addr, id: `addr-${Date.now()}` };
      const list = addr.isDefault
        ? prev.addresses.map((a) => ({ ...a, isDefault: false }))
        : prev.addresses;
      return { ...prev, addresses: [...list, newAddr] };
    });
    notify('Saved new delivery address');
  };

  const deleteAddress = (id: string) => {
    setState((prev) => ({
      ...prev,
      addresses: prev.addresses.length <= 1 ? prev.addresses : prev.addresses.filter((a) => a.id !== id),
    }));
    notify('Address removed', 'info');
  };

  const setDefaultAddress = (id: string) => {
    setState((prev) => ({
      ...prev,
      addresses: prev.addresses.map((a) => ({ ...a, isDefault: a.id === id })),
    }));
    notify('Default address updated');
  };

  const placeCustomerOrder = (payload: PlaceOrderPayload) => {
    if (state.customerCart.length === 0) return { ok: false, error: 'Your cart is empty' };
    const items: OrderItemSnapshot[] = [];
    for (const entry of state.customerCart) {
      const found = findVariant(entry.variantId);
      if (!found) continue;
      const avail = Math.max(0, found.variant.onHand - found.variant.reserved);
      if (entry.quantity > avail) {
        return { ok: false, error: `${found.product.name} has only ${avail} left` };
      }
      items.push({
        productId: found.product.id,
        variantId: found.variant.id,
        name: found.product.name,
        variantLabel: found.variant.label,
        sku: found.variant.sku,
        imageUrl: found.product.imageUrl,
        imageCrop: found.product.imageCrop,
        bgTint: found.product.bgTint,
        quantity: entry.quantity,
        unitPrice: found.variant.sellingPrice,
        mrp: found.variant.mrp,
        taxRate: found.variant.taxRate,
        lineTotal: found.variant.sellingPrice * entry.quantity,
        isVariableWeight: found.product.isVariableWeight,
        estimatedWeight: found.product.isVariableWeight ? found.variant.packSize : undefined,
      });
    }

    const subtotal = items.reduce((s, i) => s + i.lineTotal, 0);
    const mrpTotal = items.reduce((s, i) => s + i.mrp * i.quantity, 0);
    const { amount: couponDiscount, appliedCode } = calcCouponDiscount(subtotal, payload.couponCode);
    const taxTotal = Math.round(items.reduce((s, i) => s + (i.lineTotal * i.taxRate) / 100, 0));
    const method: ShippingMethodId = payload.shippingMethod ?? 'express';
    const deliveryFee = calcShippingFee(subtotal, method);
    const grandTotal = Math.max(0, subtotal - couponDiscount + taxTotal + deliveryFee);

    const nextNum = 2403 + state.orders.length;
    const orderNumber = `ORD-${nextNum}`;
    const otpCode = String(Math.floor(1000 + Math.random() * 9000));
    const ts = new Date().toISOString();

    const newOrder: Order = {
      id: `ord-${Date.now()}`,
      orderNumber,
      customerId: activeCustomer.id,
      customerName: payload.address.recipient,
      customerPhone: payload.address.phone,
      address: payload.address,
      shippingMethod: method,
      deliverySlot: payload.deliverySlot,
      note: payload.note,
      items,
      subtotal,
      mrpTotal,
      discount: couponDiscount,
      couponCode: appliedCode,
      taxTotal,
      deliveryFee,
      grandTotal,
      paymentMethod: payload.paymentMethod,
      paymentStatus: payload.paymentMethod === 'Online' ? 'Paid' : 'Pending Collection',
      paymentRef: payload.paymentMethod === 'Online' ? `RZP_DEMO_${Math.floor(10000 + Math.random() * 89999)}` : undefined,
      settlementStatus: payload.paymentMethod === 'COD' ? 'Pending' : 'Not Applicable',
      status: 'Placed',
      storeLocation: method === 'pickup' ? 'Pickup Desk Bay A1' : undefined,
      otpCode,
      otpAttempts: 0,
      otpMaxAttempts: 3,
      createdAt: ts,
      updatedAt: ts,
      events: [{ status: 'Placed', timestamp: ts, note: `${method === 'pickup' ? 'Store Pickup' : payload.paymentMethod} order placed`, actor: payload.address.recipient }],
    };

    const earnedPts = Math.floor(grandTotal / 20);

    setState((prev) => {
      const qtyByVariant = new Map(items.map((i) => [i.variantId, i.quantity]));
      const nextProducts = prev.products.map((p) => ({
        ...p,
        variants: p.variants.map((v) => (qtyByVariant.has(v.id) ? { ...v, reserved: v.reserved + (qtyByVariant.get(v.id) ?? 0) } : v)),
      }));
      const newMovements = items.map((i, idx) => {
        const variant = prev.products.flatMap((p) => p.variants).find((v) => v.id === i.variantId);
        return {
          id: `sm-${Date.now()}-${idx}`,
          variantId: i.variantId,
          sku: i.sku,
          productName: i.name,
          variantLabel: i.variantLabel,
          type: 'Order Reserved' as const,
          delta: -i.quantity,
          balanceAfter: Math.max(0, variant ? variant.onHand - (variant.reserved + i.quantity) : 0),
          reference: orderNumber,
          reason: 'Atomic checkout stock reservation',
          actor: 'Checkout Engine',
          timestamp: ts,
        };
      });
      const nextCustomers = prev.customers.map((c) =>
        c.id === prev.activeCustomerId
          ? {
              ...c,
              totalOrders: c.totalOrders + 1,
              lifetimeSpend: c.lifetimeSpend + grandTotal,
              loyaltyPoints: c.loyaltyPoints + earnedPts,
            }
          : c
      );
      return {
        ...prev,
        products: nextProducts,
        customers: nextCustomers,
        orders: [newOrder, ...prev.orders],
        customerCart: [],
        stockMovements: [...newMovements, ...prev.stockMovements],
        auditLogs: [{ id: `aud-${Date.now()}`, actor: payload.address.recipient, role: 'Customer', action: 'Order Placed', entity: orderNumber, summary: `${payload.paymentMethod} ₹${grandTotal} (${method})`, timestamp: ts }, ...prev.auditLogs],
      };
    });

    notify(`Order ${orderNumber} placed · +${earnedPts} loyalty pts!`);
    return { ok: true, order: newOrder };
  };

  const updateOrderStatus = (orderId: string, status: OrderStatus, actor = 'Order Manager', note?: string) => {
    const ts = new Date().toISOString();
    setState((prev) => {
      const target = prev.orders.find((o) => o.id === orderId);
      return {
        ...prev,
        orders: prev.orders.map((o) =>
          o.id !== orderId
            ? o
            : {
                ...o,
                status,
                updatedAt: ts,
                packageCount: status === 'Packed' ? Math.max(1, Math.ceil(o.items.length / 2)) : o.packageCount,
                storeLocation: status === 'Packed' ? o.storeLocation ?? 'Dispatch Bay B1' : o.storeLocation,
                events: [...o.events, { status, timestamp: ts, note: note ?? `Moved to ${status}`, actor }],
              }
        ),
        auditLogs: target
          ? [{ id: `aud-${Date.now()}`, actor, role: 'Staff', action: `Order ${status}`, entity: target.orderNumber, summary: note ?? `${target.status} → ${status}`, timestamp: ts }, ...prev.auditLogs]
          : prev.auditLogs,
      };
    });
    notify(`Order updated to ${status}`);
  };

  const assignDeliveryPartner = (orderId: string, partnerId: string) => {
    const partner = state.partners.find((p) => p.id === partnerId);
    const order = state.orders.find((o) => o.id === orderId);
    if (!partner || !order) return;
    const ts = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      activePartnerId: partnerId,
      orders: prev.orders.map((o) =>
        o.id === orderId
          ? {
              ...o,
              assignedPartnerId: partnerId,
              status: 'Assigned',
              packageCount: o.packageCount ?? Math.max(1, Math.ceil(o.items.length / 2)),
              storeLocation: o.storeLocation ?? 'Dispatch Bay A2',
              updatedAt: ts,
              events: [...o.events, { status: 'Assigned', timestamp: ts, note: `Assigned to ${partner.name} (${partner.username})`, actor: 'Meenakshi R' }],
            }
          : o
      ),
      auditLogs: [{ id: `aud-${Date.now()}`, actor: 'Meenakshi R', role: 'Store Manager', action: 'Assign Partner', entity: order.orderNumber, summary: `Assigned to ${partner.name}`, timestamp: ts }, ...prev.auditLogs],
    }));
    notify(`${order.orderNumber} assigned to ${partner.name}`);
  };

  const cancelOrder = (orderId: string, reason: string, actor = 'Store Manager') => {
    const order = state.orders.find((o) => o.id === orderId);
    if (!order || order.status === 'Delivered' || order.status === 'Cancelled') return;
    const ts = new Date().toISOString();
    setState((prev) => {
      const qtyByVariant = new Map(order.items.map((i) => [i.variantId, i.quantity]));
      const nextProducts = prev.products.map((p) => ({
        ...p,
        variants: p.variants.map((v) => (qtyByVariant.has(v.id) ? { ...v, reserved: Math.max(0, v.reserved - (qtyByVariant.get(v.id) ?? 0)) } : v)),
      }));
      return {
        ...prev,
        products: nextProducts,
        orders: prev.orders.map((o) =>
          o.id === orderId ? { ...o, status: 'Cancelled', paymentStatus: o.paymentMethod === 'Online' ? 'Refunded' : o.paymentStatus, updatedAt: ts, events: [...o.events, { status: 'Cancelled', timestamp: ts, note: reason, actor }] } : o
        ),
        auditLogs: [{ id: `aud-${Date.now()}`, actor, role: 'Staff', action: 'Order Cancelled', entity: order.orderNumber, summary: `${reason} — stock released`, timestamp: ts }, ...prev.auditLogs],
      };
    });
    notify(`${order.orderNumber} cancelled & stock released`, 'info');
  };

  const reorderToCart = (orderId: string) => {
    const order = state.orders.find((o) => o.id === orderId);
    if (!order) return;
    order.items.forEach((item) => addToCart(item.productId, item.variantId, item.quantity));
    notify(`Items from ${order.orderNumber} added to cart`);
  };

  const setActivePartner = (partnerId: string) =>
    setState((prev) => ({ ...prev, activePartnerId: partnerId, partnerLoggedIn: true }));

  const loginDeliveryPartner = (username: string, password: string) => {
    const found = state.partners.find((p) => p.username.toLowerCase() === username.trim().toLowerCase());
    if (!found) return { ok: false, error: 'Username not found. Check Shop Admin → Delivery Logins.' };
    if (!found.active) return { ok: false, error: 'Account deactivated by Shop Admin.' };
    if (found.password !== password) return { ok: false, error: 'Incorrect password.' };
    const ts = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      activePartnerId: found.id,
      partnerLoggedIn: true,
      partners: prev.partners.map((p) => (p.id === found.id ? { ...p, lastLoginAt: ts } : p)),
      auditLogs: [{ id: `aud-${Date.now()}`, actor: found.name, role: 'Delivery Partner', action: 'Partner Login', entity: found.username, summary: 'Signed in on Delivery Partner App', timestamp: ts }, ...prev.auditLogs],
    }));
    notify(`Signed in as ${found.name}`);
    return { ok: true };
  };

  const logoutDeliveryPartner = () => setState((prev) => ({ ...prev, partnerLoggedIn: false }));

  const addDeliveryPartner = (payload: {
    name: string;
    phone: string;
    username: string;
    password: string;
    vehicle: string;
    vehicleNumber: string;
  }) => {
    const uname = payload.username.trim().toLowerCase();
    if (!uname || !payload.password.trim() || !payload.name.trim()) {
      return { ok: false, error: 'Name, username and password are required' };
    }
    if (state.partners.some((p) => p.username.toLowerCase() === uname)) {
      return { ok: false, error: 'Username already exists' };
    }
    const partner: DeliveryPartner = {
      id: `dp-${Date.now()}`,
      name: payload.name.trim(),
      phone: payload.phone.trim(),
      username: uname,
      password: payload.password,
      vehicle: payload.vehicle,
      vehicleNumber: payload.vehicleNumber.trim().toUpperCase(),
      available: true,
      active: true,
      completedDeliveries: 0,
      avgMinutes: 20,
      codOutstanding: 0,
      commissionPending: 0,
      commissionSettled: 0,
      pointsBalance: 0,
    };
    const ts = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      partners: [...prev.partners, partner],
      auditLogs: [{ id: `aud-${Date.now()}`, actor: 'Suresh Krishnan', role: 'Owner / Admin', action: 'Delivery Login Created', entity: uname, summary: `Created Delivery App login for ${partner.name}`, timestamp: ts }, ...prev.auditLogs],
    }));
    notify(`Delivery boy "${partner.name}" created (login: ${uname})`);
    return { ok: true };
  };

  const togglePartnerActive = (partnerId: string) => {
    setState((prev) => ({
      ...prev,
      partners: prev.partners.map((p) => (p.id === partnerId ? { ...p, active: !p.active } : p)),
    }));
  };

  const togglePartnerAvailability = (partnerId: string) => {
    setState((prev) => ({
      ...prev,
      partners: prev.partners.map((p) => (p.id === partnerId ? { ...p, available: !p.available } : p)),
    }));
  };

  const partnerAcceptOrder = (orderId: string) => {
    const order = state.orders.find((o) => o.id === orderId);
    if (!order) return;
    const partner = state.partners.find((p) => p.id === order.assignedPartnerId);
    updateOrderStatus(orderId, 'Accepted by Partner', partner?.name ?? 'Partner', 'Accepted assignment in Delivery App');
  };

  const partnerRejectOrder = (orderId: string, reason: string) => {
    const order = state.orders.find((o) => o.id === orderId);
    if (!order) return;
    const partner = state.partners.find((p) => p.id === order.assignedPartnerId);
    const ts = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      orders: prev.orders.map((o) =>
        o.id === orderId ? { ...o, assignedPartnerId: undefined, status: 'Packed', updatedAt: ts, events: [...o.events, { status: 'Packed', timestamp: ts, note: `Rejected by ${partner?.name ?? 'partner'}: ${reason}`, actor: partner?.name ?? 'Partner' }] } : o
      ),
    }));
    notify(`Returned ${order.orderNumber} for reassignment`, 'info');
  };

  const partnerConfirmPickup = (orderId: string) => {
    const order = state.orders.find((o) => o.id === orderId);
    if (!order) return;
    const partner = state.partners.find((p) => p.id === order.assignedPartnerId);
    updateOrderStatus(orderId, 'Picked Up', partner?.name ?? 'Partner', `Picked up ${order.packageCount ?? 1} bag(s) from ${order.storeLocation ?? 'Bay A2'}`);
  };

  const partnerStartDelivery = (orderId: string) => {
    const order = state.orders.find((o) => o.id === orderId);
    if (!order) return;
    const partner = state.partners.find((p) => p.id === order.assignedPartnerId);
    updateOrderStatus(orderId, 'Out for Delivery', partner?.name ?? 'Partner', 'Out for doorstep delivery');
  };

  const partnerVerifyOtpAndComplete = (orderId: string, enteredOtp: string, codCollected?: number) => {
    const order = state.orders.find((o) => o.id === orderId);
    if (!order) return { ok: false, error: 'Order not found' };
    if (order.otpAttempts >= order.otpMaxAttempts) {
      return { ok: false, error: 'OTP attempt limit reached. Ask Store Admin for override.' };
    }
    if (enteredOtp.trim() !== order.otpCode) {
      setState((prev) => ({
        ...prev,
        orders: prev.orders.map((o) => (o.id === orderId ? { ...o, otpAttempts: o.otpAttempts + 1 } : o)),
      }));
      return { ok: false, error: `Invalid OTP (${order.otpMaxAttempts - order.otpAttempts - 1} attempt(s) left)` };
    }

    const ts = new Date().toISOString();
    const partner = state.partners.find((p) => p.id === order.assignedPartnerId);
    const collected = order.paymentMethod === 'COD' ? codCollected ?? order.grandTotal : 0;

    setState((prev) => {
      const qtyByVariant = new Map(order.items.map((i) => [i.variantId, i.quantity]));
      const nextProducts = prev.products.map((p) => ({
        ...p,
        variants: p.variants.map((v) => {
          const qty = qtyByVariant.get(v.id);
          if (!qty) return v;
          return { ...v, onHand: Math.max(0, v.onHand - qty), reserved: Math.max(0, v.reserved - qty) };
        }),
      }));
      const saleMovements = order.items.map((i, idx) => {
        const variant = nextProducts.flatMap((p) => p.variants).find((v) => v.id === i.variantId);
        return {
          id: `sm-del-${Date.now()}-${idx}`,
          variantId: i.variantId,
          sku: i.sku,
          productName: i.name,
          variantLabel: i.variantLabel,
          type: 'Online Sale' as const,
          delta: -i.quantity,
          balanceAfter: variant ? variant.onHand : 0,
          reference: order.orderNumber,
          reason: 'OTP verified delivery completed',
          actor: partner?.name ?? 'Partner',
          timestamp: ts,
        };
      });

      return {
        ...prev,
        products: nextProducts,
        partners: prev.partners.map((p) =>
          p.id === order.assignedPartnerId
            ? {
                ...p,
                completedDeliveries: p.completedDeliveries + 1,
                codOutstanding: p.codOutstanding + collected,
                commissionPending: p.commissionPending + prev.commissionPerDelivery,
                pointsBalance: p.pointsBalance + prev.pointsPerDelivery,
              }
            : p
        ),
        orders: prev.orders.map((o) =>
          o.id === orderId
            ? {
                ...o,
                status: 'Delivered',
                paymentStatus: 'Paid',
                settlementStatus: o.paymentMethod === 'COD' ? 'Pending' : 'Not Applicable',
                codCollectedAmount: o.paymentMethod === 'COD' ? collected : undefined,
                otpVerifiedAt: ts,
                updatedAt: ts,
                events: [...o.events, { status: 'Delivered', timestamp: ts, note: o.paymentMethod === 'COD' ? `OTP verified & ₹${collected} COD collected` : 'OTP verified — prepaid delivered', actor: partner?.name ?? 'Partner' }],
              }
            : o
        ),
        stockMovements: [...saleMovements, ...prev.stockMovements],
        commissions: [{ id: `com-${Date.now()}`, partnerId: order.assignedPartnerId ?? prev.activePartnerId, orderNumber: order.orderNumber, rule: `Fixed ₹${prev.commissionPerDelivery} / delivery`, amount: prev.commissionPerDelivery, points: prev.pointsPerDelivery, status: 'Calculated', createdAt: ts }, ...prev.commissions],
        auditLogs: [{ id: `aud-${Date.now()}`, actor: partner?.name ?? 'Partner', role: 'Delivery Partner', action: 'OTP Delivery Verified', entity: order.orderNumber, summary: `₹${prev.commissionPerDelivery} & ${prev.pointsPerDelivery} pts credited`, timestamp: ts }, ...prev.auditLogs],
      };
    });

    notify(`${order.orderNumber} delivered! ₹${state.commissionPerDelivery} & ${state.pointsPerDelivery} pts credited.`);
    return { ok: true };
  };

  const addStaffMember = (payload: {
    name: string;
    phone: string;
    username: string;
    password: string;
    role: StaffMember['role'];
    permissions: string;
  }) => {
    const uname = payload.username.trim().toLowerCase();
    if (!uname || !payload.password.trim() || !payload.name.trim()) {
      return { ok: false, error: 'All fields are required' };
    }
    if (state.staff.some((s) => s.username.toLowerCase() === uname)) {
      return { ok: false, error: 'Username already exists' };
    }
    const member: StaffMember = {
      id: `st-${Date.now()}`,
      name: payload.name.trim(),
      phone: payload.phone.trim(),
      username: uname,
      password: payload.password,
      role: payload.role,
      permissions: payload.permissions,
      active: true,
    };
    setState((prev) => ({
      ...prev,
      staff: [...prev.staff, member],
      auditLogs: [{ id: `aud-${Date.now()}`, actor: 'Suresh Krishnan', role: 'Owner / Admin', action: 'Staff Login Created', entity: uname, summary: `Added ${member.role}: ${member.name}`, timestamp: new Date().toISOString() }, ...prev.auditLogs],
    }));
    notify(`Added ${member.role} "${member.name}" (${uname})`);
    return { ok: true };
  };

  const setActiveCashier = (staffId: string) => {
    const member = state.staff.find((s) => s.id === staffId);
    if (!member) return;
    setState((prev) => ({
      ...prev,
      shift: { ...prev.shift, cashierName: member.name, cashierUsername: member.username },
    }));
    notify(`POS cashier switched to ${member.name}`, 'info');
  };

  const completePosBill = (payload: {
    registerMode: 'Barcode POS' | 'Touch POS';
    items: PosBillItem[];
    discount: number;
    paymentMethod: 'Cash' | 'UPI' | 'Card';
    customerPhone?: string;
    cashReceived?: number;
  }) => {
    if (payload.items.length === 0) return { ok: false, error: 'Add at least one item to bill' };
    for (const item of payload.items) {
      const found = findVariant(item.variantId);
      if (!found) return { ok: false, error: `Item ${item.sku} not found` };
      const avail = found.variant.onHand - found.variant.reserved;
      if (item.quantity > avail) {
        return { ok: false, error: `${item.name} has only ${avail} unreserved unit(s)` };
      }
    }

    const subtotal = payload.items.reduce((s, i) => s + i.lineTotal, 0);
    const taxTotal = Math.round(payload.items.reduce((s, i) => s + (i.lineTotal * i.taxRate) / 100, 0));
    const rawTotal = Math.max(0, subtotal - payload.discount + taxTotal);
    const grandTotal = Math.round(rawTotal);
    const rounding = Number((grandTotal - rawTotal).toFixed(2));
    const invoiceNumber = `POS-2026-${1082 + state.posBills.length}`;
    const ts = new Date().toISOString();

    const bill: PosBill = {
      id: `pos-${Date.now()}`,
      invoiceNumber,
      registerMode: payload.registerMode,
      cashierName: state.shift.cashierName,
      cashierUsername: state.shift.cashierUsername,
      customerPhone: payload.customerPhone || undefined,
      items: payload.items,
      subtotal,
      discount: payload.discount,
      taxTotal,
      rounding,
      grandTotal,
      paymentMethod: payload.paymentMethod,
      cashReceived: payload.paymentMethod === 'Cash' ? payload.cashReceived ?? grandTotal : undefined,
      changeDue: payload.paymentMethod === 'Cash' ? Math.max(0, (payload.cashReceived ?? grandTotal) - grandTotal) : undefined,
      createdAt: ts,
    };

    setState((prev) => {
      const qtyByVariant = new Map(payload.items.map((i) => [i.variantId, i.quantity]));
      const nextProducts = prev.products.map((p) => ({
        ...p,
        variants: p.variants.map((v) =>
          qtyByVariant.has(v.id) ? { ...v, onHand: Math.max(0, v.onHand - (qtyByVariant.get(v.id) ?? 0)) } : v
        ),
      }));
      const newMovements = payload.items.map((i, idx) => {
        const variant = nextProducts.flatMap((p) => p.variants).find((v) => v.id === i.variantId);
        return {
          id: `sm-pos-${Date.now()}-${idx}`,
          variantId: i.variantId,
          sku: i.sku,
          productName: i.name,
          variantLabel: i.variantLabel,
          type: 'POS Sale' as const,
          delta: -i.quantity,
          balanceAfter: variant ? variant.onHand : 0,
          reference: invoiceNumber,
          reason: `${payload.registerMode} (${payload.paymentMethod})`,
          actor: prev.shift.cashierName,
          timestamp: ts,
        };
      });

      return {
        ...prev,
        products: nextProducts,
        posBills: [bill, ...prev.posBills],
        stockMovements: [...newMovements, ...prev.stockMovements],
        shift: {
          ...prev.shift,
          billsCount: prev.shift.billsCount + 1,
          cashSales: prev.shift.cashSales + (payload.paymentMethod === 'Cash' ? grandTotal : 0),
          upiSales: prev.shift.upiSales + (payload.paymentMethod === 'UPI' ? grandTotal : 0),
          cardSales: prev.shift.cardSales + (payload.paymentMethod === 'Card' ? grandTotal : 0),
        },
        auditLogs: [{ id: `aud-${Date.now()}`, actor: prev.shift.cashierName, role: 'Cashier', action: `${payload.registerMode} Bill`, entity: invoiceNumber, summary: `₹${grandTotal} (${payload.paymentMethod}) — stock synced`, timestamp: ts }, ...prev.auditLogs],
      };
    });

    notify(`Invoice ${invoiceNumber} saved by ${state.shift.cashierName}`);
    return { ok: true, bill };
  };

  const holdPosBill = (label: string, customerPhone: string, items: PosBillItem[], discount: number) => {
    setState((prev) => ({
      ...prev,
      heldBills: [{ id: `hold-${Date.now()}`, label: label || `Hold #${prev.heldBills.length + 1}`, customerPhone, items, discount, heldAt: new Date().toISOString() }, ...prev.heldBills],
    }));
    notify('Bill placed on hold');
  };

  const resumeHeldBill = (heldId: string) => {
    const held = state.heldBills.find((h) => h.id === heldId);
    if (!held) return null;
    setState((prev) => ({ ...prev, heldBills: prev.heldBills.filter((h) => h.id !== heldId) }));
    notify(`Resumed ${held.label}`, 'info');
    return { items: held.items, discount: held.discount, customerPhone: held.customerPhone };
  };

  const toggleShift = (openingFloat?: number) => {
    setState((prev) => ({
      ...prev,
      shift: prev.shift.isOpen
        ? { ...prev.shift, isOpen: false }
        : { ...prev.shift, isOpen: true, openedAt: new Date().toISOString(), openingFloat: openingFloat ?? 2000, cashSales: 0, upiSales: 0, cardSales: 0, billsCount: 0, lastCountedCash: undefined, lastVariance: undefined },
    }));
    notify(state.shift.isOpen ? 'Shift closed & reconciled' : 'New shift opened', 'info');
  };

  const closeShiftWithCount = (countedCash: number) => {
    const expected = state.shift.openingFloat + state.shift.cashSales;
    const variance = countedCash - expected;
    const ts = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      shift: { ...prev.shift, isOpen: false, lastCountedCash: countedCash, lastVariance: variance },
      auditLogs: [{ id: `aud-${Date.now()}`, actor: prev.shift.cashierName, role: 'Cashier', action: 'Shift Reconciled', entity: 'POS-SHIFT', summary: `Expected ₹${expected}, Counted ₹${countedCash} (Var: ₹${variance})`, timestamp: ts }, ...prev.auditLogs],
    }));
    notify(`Shift closed · Cash variance: ₹${variance >= 0 ? '+' : ''}${variance}`, variance === 0 ? 'success' : 'info');
  };

  const adjustStock = (productId: string, variantId: string, delta: number, type: StockMovementType, reason: string, actor = 'Suresh Krishnan') => {
    const ts = new Date().toISOString();
    setState((prev) => {
      const product = prev.products.find((p) => p.id === productId);
      const variant = product?.variants.find((v) => v.id === variantId);
      if (!product || !variant) return prev;
      const nextOnHand = Math.max(variant.reserved, variant.onHand + delta);
      const actualDelta = nextOnHand - variant.onHand;
      return {
        ...prev,
        products: prev.products.map((p) => (p.id === productId ? { ...p, variants: p.variants.map((v) => (v.id === variantId ? { ...v, onHand: nextOnHand } : v)) } : p)),
        stockMovements: [{ id: `sm-adj-${Date.now()}`, variantId, sku: variant.sku, productName: product.name, variantLabel: variant.label, type, delta: actualDelta, balanceAfter: nextOnHand, reference: 'MANUAL', reason, actor, timestamp: ts }, ...prev.stockMovements],
        auditLogs: [{ id: `aud-${Date.now()}`, actor, role: 'Stock Admin', action: 'Stock Adjustment', entity: variant.sku, summary: `${actualDelta >= 0 ? '+' : ''}${actualDelta} (${type}) — ${reason}`, timestamp: ts }, ...prev.auditLogs],
      };
    });
    notify('Inventory ledger updated');
  };

  const updateVariantPrice = (productId: string, variantId: string, sellingPrice: number) => {
    const ts = new Date().toISOString();
    setState((prev) => {
      const product = prev.products.find((p) => p.id === productId);
      const variant = product?.variants.find((v) => v.id === variantId);
      if (!product || !variant) return prev;
      return {
        ...prev,
        products: prev.products.map((p) => (p.id === productId ? { ...p, variants: p.variants.map((v) => (v.id === variantId ? { ...v, sellingPrice } : v)) } : p)),
        auditLogs: [{ id: `aud-${Date.now()}`, actor: 'Suresh Krishnan', role: 'Owner / Admin', action: 'Price Update', entity: variant.sku, summary: `₹${variant.sellingPrice} → ₹${sellingPrice}`, timestamp: ts }, ...prev.auditLogs],
      };
    });
    notify('Price updated & audited');
  };

  const updateVariant = (productId: string, variantId: string, patch: Partial<ProductVariant>) => {
    setState((prev) => ({
      ...prev,
      products: prev.products.map((p) =>
        p.id === productId ? { ...p, variants: p.variants.map((v) => (v.id === variantId ? { ...v, ...patch } : v)) } : p
      ),
    }));
    notify('Variant details updated');
  };

  const addVariantToProduct = (productId: string, payload: Omit<ProductVariant, 'id' | 'productId'>) => {
    const newVar: ProductVariant = { ...payload, id: `v-${Date.now()}`, productId };
    setState((prev) => ({
      ...prev,
      products: prev.products.map((p) => (p.id === productId ? { ...p, variants: [...p.variants, newVar] } : p)),
    }));
    notify(`Added pack variant "${payload.label}"`);
  };

  const addNewProduct = (payload: AddProductPayload) => {
    const pid = `p-${Date.now()}`;
    const vid = `v-${Date.now()}`;
    const ts = new Date().toISOString();
    const newProduct: Product = {
      id: pid,
      categoryId: payload.categoryId,
      name: payload.name,
      brand: payload.brand,
      description: payload.description?.trim() || `${payload.name} stocked by ${payload.brand}.`,
      imageUrl: payload.imageUrl || IMG.rice,
      imageCrop: payload.imageCrop,
      bgTint: '#F4F5F2',
      rating: 4.7,
      reviewCount: 0,
      isBestSeller: payload.isBestSeller ?? false,
      isNewArrival: true,
      active: true,
      variants: [
        {
          id: vid,
          productId: pid,
          label: payload.variantLabel,
          sku: payload.sku,
          barcode: payload.barcode,
          unit: 'unit',
          packSize: payload.variantLabel,
          mrp: payload.mrp,
          sellingPrice: payload.sellingPrice,
          costPrice: payload.costPrice ?? Math.round(payload.sellingPrice * 0.74),
          taxRate: payload.taxRate,
          onHand: payload.onHand,
          reserved: 0,
          reorderLevel: payload.reorderLevel ?? 6,
          expiryDate: payload.expiryDate,
        },
      ],
    };
    setState((prev) => ({
      ...prev,
      products: [newProduct, ...prev.products],
      stockMovements: [{ id: `sm-open-${Date.now()}`, variantId: vid, sku: payload.sku, productName: payload.name, variantLabel: payload.variantLabel, type: 'Opening', delta: payload.onHand, balanceAfter: payload.onHand, reference: 'CATALOG', reason: 'New SKU opening stock', actor: 'Stock Admin', timestamp: ts }, ...prev.stockMovements],
      auditLogs: [{ id: `aud-${Date.now()}`, actor: 'Suresh Krishnan', role: 'Owner / Admin', action: 'Product Added', entity: payload.sku, summary: `Created ${payload.name} with image`, timestamp: ts }, ...prev.auditLogs],
    }));
    notify(`Added "${payload.name}" — synced across all screens`);
  };

  const updateProduct = (payload: UpdateProductPayload) => {
    setState((prev) => ({
      ...prev,
      products: prev.products.map((p) =>
        p.id === payload.productId ? { ...p, name: payload.name, brand: payload.brand, categoryId: payload.categoryId, description: payload.description, imageUrl: payload.imageUrl, imageCrop: payload.imageCrop, isBestSeller: payload.isBestSeller ?? p.isBestSeller } : p
      ),
    }));
    notify(`Updated "${payload.name}"`);
  };

  const deleteProduct = (productId: string) => {
    setState((prev) => ({ ...prev, products: prev.products.filter((p) => p.id !== productId), customerCart: prev.customerCart.filter((c) => c.productId !== productId) }));
    notify('Product removed', 'info');
  };

  const addCategory = (payload: { name: string; shortName: string; imageUrl: string; description?: string }) => {
    const cat: Category = { id: `cat-${Date.now()}`, name: payload.name, shortName: payload.shortName || payload.name.split(' ')[0], imageUrl: payload.imageUrl || IMG.rice, description: payload.description, accentBg: '#FEF3C7', accentText: '#B45309', sortOrder: state.categories.length + 1 };
    setState((prev) => ({ ...prev, categories: [...prev.categories, cat] }));
    notify(`Added category "${payload.name}"`);
  };

  const updateCategory = (payload: { id: string; name: string; shortName: string; imageUrl: string; description?: string }) => {
    setState((prev) => ({
      ...prev,
      categories: prev.categories.map((c) => (c.id === payload.id ? { ...c, name: payload.name, shortName: payload.shortName, imageUrl: payload.imageUrl, imageCrop: undefined, description: payload.description } : c)),
    }));
    notify(`Updated category "${payload.name}"`);
  };

  const deleteCategory = (categoryId: string) => {
    setState((prev) => ({ ...prev, categories: prev.categories.filter((c) => c.id !== categoryId) }));
    notify('Category removed', 'info');
  };

  const recordCodHandover = (partnerId: string, amount: number) => {
    const partner = state.partners.find((p) => p.id === partnerId);
    if (!partner || amount <= 0) return;
    const handover = Math.min(amount, partner.codOutstanding);
    const ts = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      partners: prev.partners.map((p) => (p.id === partnerId ? { ...p, codOutstanding: Math.max(0, p.codOutstanding - handover) } : p)),
      orders: prev.orders.map((o) => (o.assignedPartnerId === partnerId && o.paymentMethod === 'COD' && o.status === 'Delivered' && o.settlementStatus === 'Pending' ? { ...o, settlementStatus: 'Settled' } : o)),
      settlements: [{ id: `stl-${Date.now()}`, partnerId, partnerName: partner.name, type: 'COD Handover', amount: handover, reference: `CASH-${Math.floor(1000 + Math.random() * 9000)}`, actor: 'Priya Accounts', createdAt: ts }, ...prev.settlements],
    }));
    notify(`COD handover of ₹${handover} confirmed`);
  };

  const settlePartnerCommission = (partnerId: string) => {
    const partner = state.partners.find((p) => p.id === partnerId);
    if (!partner || partner.commissionPending <= 0) return;
    const payout = partner.commissionPending;
    setState((prev) => ({
      ...prev,
      partners: prev.partners.map((p) => (p.id === partnerId ? { ...p, commissionPending: 0, commissionSettled: p.commissionSettled + payout } : p)),
      commissions: prev.commissions.map((c) => (c.partnerId === partnerId && c.status !== 'Settled' ? { ...c, status: 'Settled' } : c)),
    }));
    notify(`Commission ₹${payout} settled for ${partner.name}`);
  };

  const updateCommissionRule = (commissionPerDelivery: number, pointsPerDelivery: number) => {
    setState((prev) => ({ ...prev, commissionPerDelivery, pointsPerDelivery }));
    notify('Commission rules updated');
  };

  return (
    <StoreContext.Provider
      value={{
        state,
        lang,
        setLang,
        theme,
        setTheme,
        toast,
        clearToast: () => setToast(null),
        notify,
        resetDemo,
        loginCustomer,
        logoutCustomer,
        addRecentSearch,
        addAddress,
        deleteAddress,
        setDefaultAddress,
        addToCart,
        updateCartQty,
        clearCart,
        toggleWishlist,
        placeCustomerOrder,
        updateOrderStatus,
        assignDeliveryPartner,
        cancelOrder,
        reorderToCart,
        setActivePartner,
        loginDeliveryPartner,
        logoutDeliveryPartner,
        addDeliveryPartner,
        togglePartnerActive,
        togglePartnerAvailability,
        partnerAcceptOrder,
        partnerRejectOrder,
        partnerConfirmPickup,
        partnerStartDelivery,
        partnerVerifyOtpAndComplete,
        addStaffMember,
        setActiveCashier,
        completePosBill,
        holdPosBill,
        resumeHeldBill,
        toggleShift,
        closeShiftWithCount,
        adjustStock,
        updateVariantPrice,
        updateVariant,
        addVariantToProduct,
        addNewProduct,
        updateProduct,
        deleteProduct,
        addCategory,
        updateCategory,
        deleteCategory,
        recordCodHandover,
        settlePartnerCommission,
        updateCommissionRule,
        findVariant,
        availableStock,
        calcShippingFee,
        calcCouponDiscount,
        activeCustomer,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used within StoreProvider');
  return ctx;
}
