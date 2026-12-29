import { useMemo, useRef, useState } from 'react';
import {
  Award,
  CheckCircle2,
  ChevronRight,
  Clock,
  Eye,
  FileText,
  Heart,
  LogOut,
  MapPin,
  Minus,
  Plus,
  Printer,
  RotateCcw,
  Search,
  ShoppingBag,
  SlidersHorizontal,
  Star,
  Store,
  Tag,
  Trash2,
  Truck,
  User,
  Wallet,
  X,
} from 'lucide-react';
import { useStore } from '../../store/StoreContext';
import { IMG, SHIPPING_OPTIONS, SUPERMART_LOGO_URL } from '../../data/seedData';
import { getCategoryName, getCategoryShort, T } from '../../data/i18n';
import { Order, Product, ShippingMethodId } from '../../types/supermart';
import { ProductPhoto } from '../ui/ProductPhoto';

 /**
  * Resolve local image paths using Vite's base URL.
  * Keeps absolute, data and blob URLs unchanged.
  */

/**
 * Resolve local image paths safely for GitHub Pages.
 * Prevents duplicate /supermart/ prefixes.
 * Keeps external, data and blob URLs unchanged.
 */
const resolveImageSrc = (src?: string): string => {
  if (!src) return '';

  if (/^(https?:\/\/|data:|blob:)/i.test(src)) {
    return src;
  }

  const baseUrl = import.meta.env.BASE_URL || '/';
  const base = baseUrl.replace(/\/+$/, '');
  const cleanPath = src.replace(/^\/+/, '');
  const basePath = base.replace(/^\/+/, '');

  // Already contains the GitHub Pages base path
  if (
    basePath &&
    (cleanPath === basePath ||
      cleanPath.startsWith(`${basePath}/`))
  ) {
    return `/${cleanPath}`;
  }

  // Add the base path exactly once
  return `${base}/${cleanPath}`;
};




const ORDER_STEPS = [
  'Placed',
  'Confirmed',
  'Preparing',
  'Packed',
  'Assigned',
  'Accepted by Partner',
  'Picked Up',
  'Out for Delivery',
  'Delivered',
] as const;

type WebSection = 'shop' | 'orders' | 'wishlist' | 'account';

export function CustomerWebsite() {
  const {
    state,
    lang,
    setLang,
    activeCustomer,
    loginCustomer,
    logoutCustomer,
    addRecentSearch,
    addAddress,
    deleteAddress,
    setDefaultAddress,
    addToCart,
    updateCartQty,
    toggleWishlist,
    placeCustomerOrder,
    updateOrderStatus,
    cancelOrder,
    reorderToCart,
    availableStock,
    findVariant,
    calcShippingFee,
    calcCouponDiscount,
  } = useStore();
  const t = T[lang];

  const [section, setSection] = useState<WebSection>('shop');
  const [categoryId, setCategoryId] = useState('all');
  const [search, setSearch] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [selectedBrand, setSelectedBrand] = useState('all');
  const [onlyBestSellers, setOnlyBestSellers] = useState(false);
  const [onlyInStock, setOnlyInStock] = useState(false);
  const [maxPrice, setMaxPrice] = useState(1500);
  const [sortBy, setSortBy] = useState<'featured' | 'price-asc' | 'price-desc' | 'discount'>('featured');
  const [variantChoice, setVariantChoice] = useState<Record<string, string>>({});

  const [cartOpen, setCartOpen] = useState(false);
  const [showCoupons, setShowCoupons] = useState(false);
  const [loginModal, setLoginModal] = useState(false);
  const [loginInput, setLoginInput] = useState('keerthana.s@example.com');
  const [loginName, setLoginName] = useState('');
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [modalVariantId, setModalVariantId] = useState('');
  const [trackingOrder, setTrackingOrder] = useState<Order | null>(null);
  const [orderFilter, setOrderFilter] = useState<'all' | 'active' | 'delivered' | 'cancelled'>('all');
  const [invoiceOrder, setInvoiceOrder] = useState<Order | null>(null);

  // Checkout state
  const [selectedAddressId, setSelectedAddressId] = useState(
    state.addresses.find((a) => a.isDefault)?.id ?? state.addresses[0]?.id ?? ''
  );
  const [shippingMethod, setShippingMethod] = useState<ShippingMethodId>('express');
  const [deliverySlot, setDeliverySlot] = useState('Express (30–45 min)');
  const [paymentMethod, setPaymentMethod] = useState<'Online' | 'COD'>('Online');
  const [coupon, setCoupon] = useState('FRESH20');

  // New Address Form
  const [addrFormOpen, setAddrFormOpen] = useState(false);
  const [cartAddrOpen, setCartAddrOpen] = useState(false);
  const [addrLabel, setAddrLabel] = useState('Home');
  const [addrRecipient, setAddrRecipient] = useState('');
  const [addrPhone, setAddrPhone] = useState('');
  const [addrLine, setAddrLine] = useState('');
  const [addrLandmark, setAddrLandmark] = useState('');
  const [addrArea, setAddrArea] = useState('Indiranagar');
  const [addrPin, setAddrPin] = useState('560038');
  const [addrError, setAddrError] = useState('');

  const searchRef = useRef<HTMLInputElement>(null);

  const brands = useMemo(
    () => Array.from(new Set(state.products.map((p) => p.brand))).sort(),
    [state.products]
  );

  const cartCount = state.customerCart.reduce((s, c) => s + c.quantity, 0);
  const cartLines = useMemo(
    () =>
      state.customerCart
        .map((c) => {
          const found = findVariant(c.variantId);
          if (!found) return null;
          return {
            ...c,
            ...found,
            lineTotal: found.variant.sellingPrice * c.quantity,
            mrpTotal: found.variant.mrp * c.quantity,
          };
        })
        .filter((x): x is NonNullable<typeof x> => x !== null),
    [state.customerCart, state.products]
  );

  const subtotal = cartLines.reduce((s, l) => s + l.lineTotal, 0);
  const totalMrp = cartLines.reduce((s, l) => s + l.mrpTotal, 0);
  const productSavings = Math.max(0, totalMrp - subtotal);
  const { amount: couponSavings, appliedCode } = calcCouponDiscount(subtotal, coupon);
  const deliveryFee = calcShippingFee(subtotal, shippingMethod);
  const tax = Math.round(cartLines.reduce((s, l) => s + (l.lineTotal * l.variant.taxRate) / 100, 0));
  const total = Math.max(0, subtotal - couponSavings + deliveryFee + tax);
  const totalSavings = productSavings + couponSavings;
  const freeThreshold = SHIPPING_OPTIONS.find((s) => s.id === shippingMethod)?.freeAbove ?? 500;
  const freeGap = Math.max(0, freeThreshold - subtotal);

  const searchSuggestions = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return [];
    return state.products
      .filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.brand.toLowerCase().includes(q) ||
          p.tags?.some((t) => t.toLowerCase().includes(q)) ||
          p.variants.some((v) => v.sku.toLowerCase().includes(q))
      )
      .slice(0, 6);
  }, [state.products, search]);

  const products = useMemo(() => {
    const list = state.products.filter((p) => {
      if (!p.active) return false;
      if (categoryId !== 'all' && p.categoryId !== categoryId) return false;
      if (selectedBrand !== 'all' && p.brand !== selectedBrand) return false;
      if (onlyBestSellers && !p.isBestSeller) return false;
      const v0 = p.variants[0];
      if (onlyInStock && availableStock(v0) <= 0) return false;
      if (v0.sellingPrice > maxPrice) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          p.name.toLowerCase().includes(q) ||
          p.brand.toLowerCase().includes(q) ||
          p.tags?.some((t) => t.toLowerCase().includes(q)) ||
          p.variants.some((v) => v.sku.toLowerCase().includes(q))
        );
      }
      return true;
    });
    if (sortBy === 'price-asc') return [...list].sort((a, b) => a.variants[0].sellingPrice - b.variants[0].sellingPrice);
    if (sortBy === 'price-desc') return [...list].sort((a, b) => b.variants[0].sellingPrice - a.variants[0].sellingPrice);
    if (sortBy === 'discount') {
      const pct = (p: Product) => ((p.variants[0].mrp - p.variants[0].sellingPrice) / p.variants[0].mrp) * 100;
      return [...list].sort((a, b) => pct(b) - pct(a));
    }
    return list;
  }, [state.products, categoryId, selectedBrand, onlyBestSellers, onlyInStock, maxPrice, search, sortBy]);

  const wishlistProducts = state.products.filter((p) => state.wishlist.includes(p.id));
  const activeAddress = state.addresses.find((a) => a.id === selectedAddressId) ?? state.addresses[0];

  const filteredOrders = state.orders.filter((o) => {
    if (orderFilter === 'active') return o.status !== 'Delivered' && o.status !== 'Cancelled';
    if (orderFilter === 'delivered') return o.status === 'Delivered';
    if (orderFilter === 'cancelled') return o.status === 'Cancelled';
    return true;
  });

  const handleCheckout = () => {
    if (!activeAddress) return;
    const res = placeCustomerOrder({
      address: activeAddress,
      shippingMethod,
      deliverySlot: shippingMethod === 'pickup' ? 'Store Pickup · Bay A1 (20 min)' : deliverySlot,
      paymentMethod,
      couponCode: coupon,
    });
    if (res.ok) {
      setCartOpen(false);
      setTrackingOrder(res.order ?? null);
      setSection('orders');
    }
  };

  const handleAddAddr = (e: React.FormEvent, fromCart = false) => {
    e.preventDefault();
    const cleanLine = addrLine.trim();
    const cleanPin = addrPin.trim();
    if (!cleanLine) {
      setAddrError(lang === 'ta' ? 'தெரு முகவரியை உள்ளிடவும்' : 'Please enter door number and street address');
      return;
    }
    if (!/^\d{6}$/.test(cleanPin)) {
      setAddrError(lang === 'ta' ? 'சரியான 6 இலக்க பின்கோடு தேவை' : 'Please enter a valid 6-digit pincode');
      return;
    }
    setAddrError('');
    addAddress({
      label: addrLabel || 'Home',
      recipient: addrRecipient.trim() || activeCustomer.name,
      phone: addrPhone.trim() || activeCustomer.phone,
      line1: addrLandmark.trim() ? `${cleanLine}, Near ${addrLandmark.trim()}` : cleanLine,
      area: addrArea.trim() || 'Indiranagar',
      pincode: cleanPin,
      serviceable: true,
      isDefault: state.addresses.length === 0 || !fromCart,
    });
    setAddrLine('');
    setAddrLandmark('');
    setAddrRecipient('');
    setAddrPhone('');
    setAddrFormOpen(false);
    setCartAddrOpen(false);
  };

  const liveTrackingOrder = trackingOrder
    ? state.orders.find((o) => o.id === trackingOrder.id) ?? trackingOrder
    : null;

  return (
    <div className="relative flex h-full flex-col bg-[#f6f7f8] text-[#14171a]">
      {/* Slim Unified Announcement Bar */}
      <div className="flex shrink-0 items-center justify-between bg-[var(--brand-dark)] px-6 py-1.5 text-[11px] font-medium text-white/90 transition-colors">
        <span className="flex items-center gap-2">
          <Truck className="h-3.5 w-3.5 text-white/75" />
          <span>
            {t.expressStrip} · {t.freeAbove} ₹{state.freeDeliveryThreshold} ·{' '}
            <strong className="text-white">{state.products.length} {t.products}</strong> ·{' '}
            <strong className="text-white">{state.categories.length} {t.categories}</strong>
          </span>
        </span>
        <span className="font-mono text-[10.5px] font-semibold text-white/80 tracking-wider">
          FRESH20 · SAVE50 · FIRST100
        </span>
      </div>

      {/* Clean Flagship Storefront Header */}
      <header className="relative z-20 flex shrink-0 items-center justify-between gap-5 border-b border-neutral-200 bg-white px-6 py-2.5">
        <button
          onClick={() => {
            setSection('shop');
            setCategoryId('all');
            setTrackingOrder(null);
          }}
          className="flex items-center gap-2.5 shrink-0"
        >
          <span className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-neutral-200 bg-white p-0.5 shadow-xs">
            <img
              src={SUPERMART_LOGO_URL}
              alt="SuperMart"
              className="h-full w-full object-contain"
              width={48}
              height={48}
              onError={(event) => {
                console.error('SuperMart logo failed to load:', event.currentTarget.src);
              }}
            />
          </span>
          <div className="text-left leading-none">
            <span className="block font-display text-[15.5px] font-extrabold tracking-tight text-neutral-900">
              {t.brand}
            </span>
            <span className="mt-0.5 flex items-center gap-1 text-[11px] font-medium text-neutral-500">
              <MapPin className="h-2.5 w-2.5 text-[var(--brand)]" />
              {activeAddress?.label ?? 'Home'} · {activeAddress?.area ?? 'Indiranagar'} {activeAddress?.pincode}
            </span>
          </div>
        </button>

        {/* Intelligent Live Search Bar with Autocomplete Dropdown */}
        <div className="relative flex-1 max-w-lg">
          <div className="flex items-center gap-2.5 rounded-lg border border-neutral-200 bg-[#f6f7f8] px-3.5 py-2 focus-within:border-[var(--brand)] focus-within:bg-white focus-within:ring-2 focus-within:ring-[var(--brand-ring)] transition-all">
            <Search className="h-4 w-4 shrink-0 text-neutral-400" />
            <input
              ref={searchRef}
              value={search}
              onFocus={() => setSearchFocused(true)}
              onBlur={() => setTimeout(() => setSearchFocused(false), 180)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && search.trim()) {
                  addRecentSearch(search);
                  setSection('shop');
                  setSearchFocused(false);
                }
              }}
              onChange={(e) => {
                setSearch(e.target.value);
                if (section !== 'shop') setSection('shop');
              }}
              placeholder={t.searchPlaceholder}
              className="w-full bg-transparent text-[13px] outline-none placeholder:text-neutral-400"
            />
            {search && (
              <button onClick={() => setSearch('')} aria-label="Clear search">
                <X className="h-3.5 w-3.5 text-neutral-400 hover:text-neutral-700" />
              </button>
            )}
          </div>

          {searchFocused && (
            <div className="absolute inset-x-0 top-[calc(100%+6px)] z-40 rounded-xl border border-neutral-200 bg-white shadow-xl overflow-hidden">
              {!search.trim() ? (
                <div className="p-3.5 space-y-2.5">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-neutral-400">
                    {t.recentSearches}
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {state.recentSearches.map((term) => (
                      <button
                        key={term}
                        onMouseDown={() => {
                          setSearch(term);
                          setSection('shop');
                        }}
                        className="rounded-lg bg-neutral-100 px-2.5 py-1 text-[12px] font-medium text-neutral-700 hover:bg-[var(--brand-soft)] hover:text-[var(--brand)]"
                      >
                        {term}
                      </button>
                    ))}
                  </div>
                </div>
              ) : searchSuggestions.length === 0 ? (
                <p className="p-4 text-center text-[12px] text-neutral-500">
                  {t.noMatches} "{search}"
                </p>
              ) : (
                <div className="divide-y divide-neutral-100">
                  {searchSuggestions.map((p) => {
                    const v = p.variants[0];
                    return (
                      <button
                        key={p.id}
                        onMouseDown={() => {
                          addRecentSearch(p.name);
                          setSelectedProduct(p);
                          setModalVariantId(v.id);
                          setSearchFocused(false);
                        }}
                        className="flex w-full items-center gap-3 px-3.5 py-2 text-left hover:bg-[#f6f8f6]"
                      >
                        <ProductPhoto
                          src={resolveImageSrc(p.imageUrl)}
                          crop={p.imageCrop}
                          alt={p.name}
                          className="h-10 w-10 rounded-lg shrink-0"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-[13px] font-bold text-neutral-900">{p.name}</p>
                          <p className="text-[11px] text-neutral-500">
                            {p.brand} · {v.label}
                          </p>
                        </div>
                        <span className="text-[13px] font-extrabold text-[var(--brand)] tabular-nums">
                          ₹{v.sellingPrice}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Navigation Actions */}
        <nav className="flex items-center gap-4 shrink-0">
          {/* Clean EN | தமிழ் Segmented Control */}
          <div className="flex items-center overflow-hidden rounded-lg border border-neutral-200 bg-neutral-100 p-0.5 text-[11px] font-semibold">
            <button
              onClick={() => setLang('en')}
              className={`rounded-md px-2 py-1 transition-colors ${
                lang === 'en' ? 'bg-white text-neutral-900 shadow-xs' : 'text-neutral-500 hover:text-neutral-800'
              }`}
            >
              EN
            </button>
            <button
              onClick={() => setLang('ta')}
              className={`rounded-md px-2 py-1 transition-colors ${
                lang === 'ta' ? 'bg-white text-neutral-900 shadow-xs' : 'text-neutral-500 hover:text-neutral-800'
              }`}
            >
              தமிழ்
            </button>
          </div>

          <button
            onClick={() => setSection('shop')}
            className={`text-[13px] font-semibold whitespace-nowrap transition-colors ${
              section === 'shop' ? 'text-[var(--brand)]' : 'text-neutral-600 hover:text-neutral-900'
            }`}
          >
            {t.shop}
          </button>
          <button
            onClick={() => setSection('wishlist')}
            className={`flex items-center gap-1 text-[13px] font-semibold whitespace-nowrap transition-colors ${
              section === 'wishlist' ? 'text-[var(--brand)]' : 'text-neutral-600 hover:text-neutral-900'
            }`}
          >
            <Heart className={`h-3.5 w-3.5 ${section === 'wishlist' ? 'fill-[var(--brand)] text-[var(--brand)]' : ''}`} />
            <span>{state.wishlist.length}</span>
          </button>
          <button
            onClick={() => {
              setSection('orders');
              setTrackingOrder(null);
            }}
            className={`text-[13px] font-semibold whitespace-nowrap transition-colors ${
              section === 'orders' ? 'text-[var(--brand)]' : 'text-neutral-600 hover:text-neutral-900'
            }`}
          >
            {t.orders} ({state.orders.length})
          </button>
          {state.customerLoggedIn ? (
            <button
              onClick={() => setSection('account')}
              className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[12px] font-semibold whitespace-nowrap transition-colors ${
                section === 'account'
                  ? 'border-[var(--brand)] bg-[var(--brand-soft)] text-[var(--brand)]'
                  : 'border-neutral-200 bg-white text-neutral-700 hover:bg-neutral-50'
              }`}
            >
              <User className="h-3.5 w-3.5 text-[var(--brand)]" />
              {activeCustomer.name.split(' ')[0]}
            </button>
          ) : (
            <button
              onClick={() => setLoginModal(true)}
              className="rounded-lg border border-neutral-300 bg-white px-3 py-1.5 text-[12px] font-semibold text-neutral-800 hover:bg-neutral-50 whitespace-nowrap"
            >
              {t.login}
            </button>
          )}
          <button
            onClick={() => setCartOpen(true)}
            className="flex items-center gap-2 rounded-lg bg-[var(--brand)] px-3.5 py-2 text-[12.5px] font-bold text-white hover:bg-[var(--brand-hover)] transition-colors whitespace-nowrap"
          >
            <ShoppingBag className="h-4 w-4" />
            <span className="tabular-nums">
              {cartCount} · ₹{total}
            </span>
          </button>
        </nav>
      </header>

      {/* Main Content */}
      <div className="device-scroll flex-1 min-h-0 overflow-y-auto px-6 py-5">
        {section === 'shop' && (
          <div className="mx-auto max-w-[1340px] space-y-6">
            {/* Clean Flagship Hero Banner: Farm Fresh · Live Store Stock */}
            {!search.trim() && categoryId === 'all' && (
              <div className="relative overflow-hidden rounded-2xl bg-[var(--brand-dark)] text-white shadow-sm transition-colors">
                <div className="grid grid-cols-1 lg:grid-cols-[1.2fr_1fr] items-stretch min-h-[218px]">
                  <div className="relative z-10 flex flex-col justify-center px-8 py-6">
                    <span className="inline-flex w-fit items-center gap-2 rounded-full bg-white/12 px-3 py-1 text-[11px] font-semibold tracking-wide text-white/95 border border-white/15">
                      <span className="h-1.5 w-1.5 rounded-full bg-white" />
                      {t.heroBadge}
                    </span>
                    <h2 className="mt-3 font-display text-[26px] font-extrabold leading-[1.18] tracking-tight text-balance">
                      {t.heroTitle}
                    </h2>
                    <p className="mt-2 max-w-md text-[13px] text-white/75 leading-relaxed">
                      {t.heroSub}
                    </p>
                    <div className="mt-4 flex flex-wrap items-center gap-2.5">
                      <button
                        onClick={() => setCategoryId('cat-vegetables')}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-white px-4 py-2 text-[12.5px] font-bold text-neutral-900 hover:bg-neutral-100 transition-colors"
                      >
                        {t.shopVegetables} <ChevronRight className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => setCategoryId('cat-fruits')}
                        className="rounded-lg border border-white/30 px-4 py-2 text-[12.5px] font-semibold text-white hover:bg-white/10 transition-colors"
                      >
                        {t.shopFruits}
                      </button>
                      <button
                        onClick={() => setCategoryId('cat-meat')}
                        className="rounded-lg px-3 py-2 text-[12.5px] font-medium text-white/80 hover:text-white transition-colors"
                      >
                        {t.meatSeafood}
                      </button>
                    </div>
                  </div>
                  <div className="relative min-h-[200px] overflow-hidden">
                    <div className="grid h-full grid-cols-2">
                      <img src={resolveImageSrc(IMG.tomato)} alt="Fresh farm tomatoes" className="h-full w-full object-cover" />
                      <img src={resolveImageSrc(IMG.mango)} alt="Fresh ripe mangoes" className="h-full w-full object-cover" />
                    </div>
                    {/* Soft directional fade blending imagery seamlessly into banner background */}
                    <div
                      className="pointer-events-none absolute inset-y-0 left-0 w-24"
                      style={{ background: 'linear-gradient(to right, var(--brand-dark), transparent)' }}
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Clean Uniform Category Rail */}
            <section className="space-y-2.5">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-[16px] font-bold text-neutral-900">
                  {t.shopByCategory} ({state.categories.length})
                </h3>
                {categoryId !== 'all' && (
                  <button
                    onClick={() => setCategoryId('all')}
                    className="text-[12px] font-semibold text-[var(--brand)] hover:underline"
                  >
                    {t.viewAllCategories}
                  </button>
                )}
              </div>
              <div className="grid grid-cols-4 lg:grid-cols-7 gap-3">
                {state.categories.map((cat) => {
                  const active = categoryId === cat.id;
                  const count = state.products.filter((p) => p.categoryId === cat.id && p.active).length;
                  const shortLabel = getCategoryShort(cat.id, cat.shortName, lang);
                  return (
                    <button
                      key={cat.id}
                      onClick={() => setCategoryId(active ? 'all' : cat.id)}
                      className={`group overflow-hidden rounded-xl border text-left transition-all ${
                        active
                          ? 'border-[var(--brand)] bg-[var(--brand-soft)] ring-1 ring-[var(--brand)]'
                          : 'border-neutral-200 bg-white hover:border-neutral-300'
                      }`}
                    >
                      <ProductPhoto
                        src={resolveImageSrc(cat.imageUrl)}
                        crop={cat.imageCrop}
                        bgTint="#f5f6f7"
                        alt={cat.name}
                        className="h-20 w-full"
                        imgClassName="group-hover:scale-105"
                      />
                      <div className="px-2.5 py-2">
                        <p className={`truncate text-[12px] font-bold ${active ? 'text-[var(--brand)]' : 'text-neutral-900'}`}>
                          {shortLabel}
                        </p>
                        <p className="text-[10.5px] text-neutral-500 tabular-nums">
                          {count} {t.products}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Filter Toolbar + Product Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-[220px_1fr] gap-5 pb-6">
              {/* Left Faceted Filter Rail */}
              <aside className="rounded-xl border border-neutral-200 bg-white p-4 h-fit space-y-4">
                <div className="flex items-center justify-between border-b border-neutral-100 pb-2.5">
                  <span className="flex items-center gap-1.5 text-[13px] font-bold text-neutral-900">
                    <SlidersHorizontal className="h-3.5 w-3.5 text-[var(--brand)]" />
                    {t.filters}
                  </span>
                  <button
                    onClick={() => {
                      setCategoryId('all');
                      setSelectedBrand('all');
                      setOnlyBestSellers(false);
                      setOnlyInStock(false);
                      setMaxPrice(1500);
                      setSearch('');
                    }}
                    className="text-[11px] font-semibold text-[var(--brand)] hover:underline"
                  >
                    {t.reset}
                  </button>
                </div>

                <div className="space-y-1.5">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-neutral-500">
                    {t.brandLabel}
                  </p>
                  <select
                    value={selectedBrand}
                    onChange={(e) => setSelectedBrand(e.target.value)}
                    className="w-full rounded-lg border border-neutral-200 bg-white px-2.5 py-1.5 text-[12px] outline-none"
                  >
                    <option value="all">{t.allBrands}</option>
                    {brands.map((b) => (
                      <option key={b} value={b}>
                        {b}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <div className="flex justify-between text-[11px] font-semibold text-neutral-600">
                    <span>{t.maxPrice}</span>
                    <span className="tabular-nums font-bold text-[var(--brand)]">₹{maxPrice}</span>
                  </div>
                  <input
                    type="range"
                    min={50}
                    max={1500}
                    step={50}
                    value={maxPrice}
                    onChange={(e) => setMaxPrice(Number(e.target.value))}
                    className="w-full accent-[var(--brand)]"
                  />
                </div>

                <div className="space-y-2 pt-1 text-[12px]">
                  <label className="flex items-center gap-2 cursor-pointer text-neutral-700">
                    <input
                      type="checkbox"
                      checked={onlyBestSellers}
                      onChange={(e) => setOnlyBestSellers(e.target.checked)}
                      className="accent-[var(--brand)]"
                    />
                    {t.bestSellersOnly}
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer text-neutral-700">
                    <input
                      type="checkbox"
                      checked={onlyInStock}
                      onChange={(e) => setOnlyInStock(e.target.checked)}
                      className="accent-[var(--brand)]"
                    />
                    {t.inStockOnly}
                  </label>
                </div>

                <div className="rounded-lg border border-[var(--brand-border)] bg-[var(--brand-soft)] p-3 text-[11px] text-neutral-800 space-y-1">
                  <p className="font-bold flex items-center gap-1 text-[var(--brand)]">
                    <Tag className="h-3.5 w-3.5" />
                    {lang === 'ta' ? 'சலுகைகள்' : 'Active Offers'}
                  </p>
                  <p>₹50 off ₹600+ · <strong className="font-mono text-[var(--brand)]">SAVE50</strong></p>
                  <p>₹100 off ₹1000+ · <strong className="font-mono text-[var(--brand)]">FIRST100</strong></p>
                </div>
              </aside>

              {/* Main Product Grid */}
              <div className="space-y-3.5 min-w-0">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="font-display text-[17px] font-bold text-neutral-900">
                      {categoryId === 'all'
                        ? lang === 'ta' ? 'அனைத்து சூப்பர்மார்ட் பொருட்கள்' : 'All Supermarket Products'
                        : getCategoryName(categoryId, state.categories.find((c) => c.id === categoryId)?.name ?? 'Products', lang)}
                    </h3>
                    <p className="text-[12px] text-neutral-500 tabular-nums">
                      {products.length} / {state.products.length} {t.products}
                    </p>
                  </div>
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
                    className="rounded-lg border border-neutral-200 bg-white px-3 py-1.5 text-[12px] font-semibold text-neutral-700"
                  >
                    <option value="featured">{t.featured}</option>
                    <option value="discount">{t.highestDiscount}</option>
                    <option value="price-asc">{t.priceLowHigh}</option>
                    <option value="price-desc">{t.priceHighLow}</option>
                  </select>
                </div>

                {products.length === 0 ? (
                  <div className="rounded-2xl border border-neutral-200 bg-white py-14 text-center">
                    <p className="text-[14px] font-bold text-neutral-800">No products match your filters</p>
                    <button
                      onClick={() => {
                        setCategoryId('all');
                        setSelectedBrand('all');
                        setSearch('');
                        setMaxPrice(1500);
                      }}
                      className="mt-2 text-[12px] font-semibold text-[var(--brand)] hover:underline"
                    >
                      Clear all filters
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4">
                    {products.map((p) => {
                      const chosenVid = variantChoice[p.id] ?? p.variants[0].id;
                      const v = p.variants.find((x) => x.id === chosenVid) ?? p.variants[0];
                      const avail = availableStock(v);
                      const qty = state.customerCart.find((c) => c.variantId === v.id)?.quantity ?? 0;
                      const wished = state.wishlist.includes(p.id);
                      const offPct = v.mrp > v.sellingPrice ? Math.round(((v.mrp - v.sellingPrice) / v.mrp) * 100) : 0;

                      return (
                        <div
                          key={p.id}
                          className="group flex flex-col overflow-hidden rounded-xl border border-neutral-200/90 bg-white transition-all duration-150 hover:-translate-y-0.5 hover:shadow-md"
                        >
                          <div className="relative">
                            <button
                              onClick={() => {
                                setSelectedProduct(p);
                                setModalVariantId(v.id);
                              }}
                              className="block w-full"
                            >
                              <ProductPhoto
                                src={resolveImageSrc(p.imageUrl)}
                                crop={p.imageCrop}
                                bgTint={p.bgTint}
                                alt={p.name}
                                className="aspect-[4/3] w-full"
                                imgClassName="group-hover:scale-105"
                              />
                            </button>
                            {offPct > 0 && (
                              <span className="absolute left-2 top-2 rounded-md bg-[var(--brand)] px-1.5 py-0.5 text-[10px] font-bold text-white tabular-nums">
                                {offPct}% OFF
                              </span>
                            )}
                            {p.isBestSeller && offPct === 0 && (
                              <span className="absolute left-2 top-2 rounded-md bg-neutral-900/85 px-1.5 py-0.5 text-[10px] font-semibold text-white">
                                Best Seller
                              </span>
                            )}
                            <button
                              onClick={() => toggleWishlist(p.id)}
                              className="absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-full bg-white/95 shadow-xs hover:bg-white"
                            >
                              <Heart
                                className={`h-3.5 w-3.5 ${
                                  wished ? 'fill-rose-500 text-rose-500' : 'text-neutral-500'
                                }`}
                              />
                            </button>
                          </div>

                          <div className="flex flex-1 flex-col p-3">
                            <div className="flex items-center justify-between text-[10.5px] text-neutral-500">
                              <span className="truncate">{p.brand}</span>
                              <span className="flex items-center gap-0.5 tabular-nums shrink-0">
                                <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                                {p.rating}
                              </span>
                            </div>

                            <button
                              onClick={() => {
                                setSelectedProduct(p);
                                setModalVariantId(v.id);
                              }}
                              className="mt-1 text-left text-[13.5px] font-bold text-neutral-900 leading-snug line-clamp-1 hover:text-[var(--brand)]"
                            >
                              {p.name}
                            </button>

                            {/* Inline Pack Size Selector */}
                            {p.variants.length > 1 ? (
                              <select
                                value={v.id}
                                onChange={(e) =>
                                  setVariantChoice((prev) => ({ ...prev, [p.id]: e.target.value }))
                                }
                                className="mt-1.5 w-full rounded-md border border-neutral-200 bg-neutral-50 px-2 py-1 text-[11px] font-medium text-neutral-700 outline-none"
                              >
                                {p.variants.map((vv) => (
                                  <option key={vv.id} value={vv.id}>
                                    {vv.label} — ₹{vv.sellingPrice} ({availableStock(vv)} left)
                                  </option>
                                ))}
                              </select>
                            ) : (
                              <p className="mt-1.5 text-[11.5px] text-neutral-500 tabular-nums">
                                {v.label} · {avail > 0 ? `${avail} left` : 'Out of stock'}
                              </p>
                            )}

                            <div className="mt-auto flex items-center justify-between pt-3">
                              <div className="tabular-nums leading-none">
                                <span className="text-[15px] font-extrabold text-neutral-900">
                                  ₹{v.sellingPrice}
                                </span>
                                {v.mrp > v.sellingPrice && (
                                  <span className="ml-1 text-[11px] text-neutral-400 line-through">
                                    ₹{v.mrp}
                                  </span>
                                )}
                              </div>
                              {qty > 0 ? (
                                <div className="flex items-center gap-1.5 rounded-lg bg-[var(--brand)] px-1.5 py-1 text-white">
                                  <button onClick={() => updateCartQty(v.id, -1)}>
                                    <Minus className="h-3.5 w-3.5" />
                                  </button>
                                  <span className="min-w-[16px] text-center text-[12px] font-bold tabular-nums">
                                    {qty}
                                  </span>
                                  <button onClick={() => updateCartQty(v.id, 1)}>
                                    <Plus className="h-3.5 w-3.5" />
                                  </button>
                                </div>
                              ) : (
                                <button
                                  disabled={avail === 0}
                                  onClick={() => addToCart(p.id, v.id, 1)}
                                  className="rounded-lg border border-[var(--brand-border)] bg-[var(--brand-soft)] px-3.5 py-1.5 text-[12px] font-bold text-[var(--brand)] hover:bg-[var(--brand)] hover:border-[var(--brand)] hover:text-white transition-colors disabled:opacity-40"
                                >
                                  {t.add}
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {section === 'wishlist' && (
          <div className="mx-auto max-w-5xl space-y-4">
            <h2 className="font-display text-[20px] font-bold text-neutral-900">
              Saved Wishlist ({wishlistProducts.length})
            </h2>
            {wishlistProducts.length === 0 ? (
              <div className="rounded-2xl border border-neutral-200 bg-white py-14 text-center text-[13px] text-neutral-500">
                No saved items yet. Tap the heart icon on any product.
              </div>
            ) : (
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {wishlistProducts.map((p) => {
                  const v = p.variants[0];
                  return (
                    <div key={p.id} className="overflow-hidden rounded-xl border border-neutral-200 bg-white flex flex-col">
                      <ProductPhoto src={resolveImageSrc(p.imageUrl)} crop={p.imageCrop} alt={p.name} className="aspect-[4/3] w-full" />
                      <div className="p-3 flex flex-1 flex-col">
                        <p className="text-[13px] font-bold line-clamp-1">{p.name}</p>
                        <p className="text-[11px] text-neutral-500">{v.label} · ₹{v.sellingPrice}</p>
                        <div className="mt-3 flex gap-1.5">
                          <button
                            onClick={() => addToCart(p.id, v.id, 1)}
                            className="flex-1 rounded-lg bg-[var(--brand)] py-1.5 text-[11px] font-bold text-white hover:bg-[var(--brand-hover)]"
                          >
                            Move to Cart
                          </button>
                          <button
                            onClick={() => toggleWishlist(p.id)}
                            className="rounded-lg border border-neutral-200 p-1.5 text-neutral-500"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {section === 'orders' && !liveTrackingOrder && (
          <div className="mx-auto max-w-4xl space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-display text-[20px] font-bold text-neutral-900">
                My Orders ({filteredOrders.length})
              </h2>
              <div className="flex gap-1.5">
                {(['all', 'active', 'delivered', 'cancelled'] as const).map((f) => (
                  <button
                    key={f}
                    onClick={() => setOrderFilter(f)}
                    className={`rounded-lg px-3 py-1.5 text-[12px] font-semibold capitalize ${
                      orderFilter === f ? 'bg-[var(--brand-dark)] text-white' : 'bg-white border border-neutral-200 text-neutral-600'
                    }`}
                  >
                    {f}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-3">
              {filteredOrders.length === 0 && (
                <div className="rounded-xl border border-dashed border-neutral-300 bg-white px-6 py-10 text-center text-[13px] text-neutral-500">
                  No orders found yet. Add products to your cart and place an order to view and track it here.
                </div>
              )}
              {filteredOrders.map((o) => {
                const partner = state.partners.find((p) => p.id === o.assignedPartnerId);
                return (
                  <div
                    key={o.id}
                    className="rounded-xl border border-neutral-200 bg-white p-4 space-y-3"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div className="flex items-start gap-3 min-w-0 flex-1">
                        <div className="flex -space-x-2 shrink-0">
                          {o.items.slice(0, 3).map((it) => (
                            <ProductPhoto
                              key={it.variantId}
                              src={resolveImageSrc(it.imageUrl)}
                              crop={it.imageCrop}
                              alt={it.name}
                              className="h-12 w-12 rounded-lg ring-2 ring-white"
                            />
                          ))}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2 text-[12px] text-neutral-500">
                            <span className="font-mono font-bold text-[var(--brand)]">{o.orderNumber}</span>
                            <span>·</span>
                            <span>{o.shippingMethod === 'pickup' ? 'Store Pickup' : o.deliverySlot}</span>
                          </div>
                          <p className="mt-0.5 flex items-center gap-1.5 text-[14px] font-bold text-neutral-900">
                            {o.status === 'Delivered' ? (
                              <CheckCircle2 className="h-4 w-4 text-[var(--brand)]" />
                            ) : (
                              <Clock className="h-4 w-4 text-amber-600" />
                            )}
                            {o.status}
                            {partner && (
                              <span className="text-[11px] font-normal text-neutral-500">
                                · Rider: {partner.name}
                              </span>
                            )}
                          </p>
                          <div className="mt-1.5 flex flex-wrap gap-1.5">
                            {o.items.slice(0, 4).map((it) => (
                              <span
                                key={it.variantId}
                                className="inline-flex items-center gap-1 rounded-md border border-neutral-200 bg-neutral-50 px-2 py-0.5 text-[11px] text-neutral-700"
                              >
                                <span className="truncate max-w-[150px] font-medium">{it.name}</span>
                                <span className="font-bold text-[var(--brand)]">×{it.quantity}</span>
                              </span>
                            ))}
                            {o.items.length > 4 && (
                              <span className="rounded-md bg-neutral-100 px-2 py-0.5 text-[11px] font-semibold text-neutral-600">
                                +{o.items.length - 4} more
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-4 tabular-nums shrink-0">
                        {o.status !== 'Delivered' && o.status !== 'Cancelled' && (
                          <div className="rounded-lg bg-[var(--brand-soft)] px-3 py-1 text-center border border-[var(--brand-border)]">
                            <p className="text-[10px] font-medium text-[var(--brand)]">OTP</p>
                            <p className="font-mono text-[14px] font-bold text-[var(--brand-dark)] tracking-widest">
                              {o.otpCode}
                            </p>
                          </div>
                        )}
                        <div className="text-right">
                          <p className="text-[15px] font-extrabold">₹{o.grandTotal}</p>
                          <p className="text-[11px] text-neutral-500">{o.paymentMethod}</p>
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 border-t border-neutral-100 pt-2.5">
                      <button
                        onClick={() => setTrackingOrder(o)}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--brand-dark)] px-3 py-1.5 text-[11.5px] font-semibold text-white hover:opacity-95"
                      >
                        <Eye className="h-3.5 w-3.5" /> View Order
                      </button>
                      <button
                        onClick={() => setInvoiceOrder(o)}
                        className="inline-flex items-center gap-1 rounded-lg border border-neutral-200 px-3 py-1.5 text-[11.5px] font-semibold text-neutral-700"
                      >
                        <FileText className="h-3.5 w-3.5" /> Invoice
                      </button>
                      <button
                        onClick={() => {
                          reorderToCart(o.id);
                          setCartOpen(true);
                        }}
                        className="inline-flex items-center gap-1 rounded-lg border border-[var(--brand-border)] px-3 py-1.5 text-[11.5px] font-semibold text-[var(--brand)]"
                      >
                        <RotateCcw className="h-3.5 w-3.5" /> Reorder
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {section === 'orders' && liveTrackingOrder && (
          <div className="mx-auto max-w-3xl space-y-4">
            <button onClick={() => setTrackingOrder(null)} className="text-[12px] font-semibold text-[var(--brand)] hover:underline">
              ← Back to orders
            </button>
            <div className="rounded-2xl border border-neutral-200 bg-white p-6 space-y-5">
              <div className="flex flex-wrap justify-between gap-4 border-b border-neutral-100 pb-4">
                <div>
                  <p className="font-mono text-[13px] font-bold text-[var(--brand)]">{liveTrackingOrder.orderNumber}</p>
                  <h2 className="font-display text-[20px] font-bold text-neutral-900">{liveTrackingOrder.status}</h2>
                  <p className="text-[12px] text-neutral-500">
                    {liveTrackingOrder.deliverySlot} · {liveTrackingOrder.address.line1}, {liveTrackingOrder.address.area}
                  </p>
                </div>
                <div className="text-right tabular-nums">
                  <p className="text-[20px] font-extrabold">₹{liveTrackingOrder.grandTotal}</p>
                  <p className="text-[12px] text-neutral-500">{liveTrackingOrder.paymentMethod} · {liveTrackingOrder.paymentStatus}</p>
                </div>
              </div>

              {liveTrackingOrder.status !== 'Delivered' && liveTrackingOrder.status !== 'Cancelled' && (
                <div className="flex items-center justify-between rounded-xl bg-[var(--brand-dark)] px-5 py-3.5 text-white">
                  <div>
                    <p className="text-[12px] text-white/80">Delivery Verification OTP</p>
                    <p className="text-[11px] text-white/70">Share with partner at doorstep</p>
                  </div>
                  <span className="font-mono text-[26px] font-bold tracking-[0.25em]">{liveTrackingOrder.otpCode}</span>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2.5">
                  <h4 className="text-[13px] font-bold">Live Progress Timeline</h4>
                  {ORDER_STEPS.map((step) => {
                    const currIdx = ORDER_STEPS.indexOf(liveTrackingOrder.status as (typeof ORDER_STEPS)[number]);
                    const done = liveTrackingOrder.status !== 'Cancelled' && currIdx >= ORDER_STEPS.indexOf(step);
                    return (
                      <div key={step} className="flex items-center gap-2.5 text-[12.5px]">
                        <span className={`flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-bold ${done ? 'bg-[var(--brand)] text-white' : 'border border-neutral-300 text-transparent'}`}>✓</span>
                        <span className={liveTrackingOrder.status === step ? 'font-bold text-[var(--brand)]' : done ? 'text-neutral-800' : 'text-neutral-400'}>{step}</span>
                      </div>
                    );
                  })}
                </div>
                <div className="space-y-3">
                  <h4 className="text-[13px] font-bold">
                    Ordered Items ({liveTrackingOrder.items.length} · {liveTrackingOrder.items.reduce((s, it) => s + it.quantity, 0)} qty)
                  </h4>
                  <div className="divide-y divide-neutral-100 rounded-xl border border-neutral-200 px-3">
                    {liveTrackingOrder.items.map((it) => (
                      <div key={it.variantId} className="flex items-center gap-3 py-2.5">
                        <ProductPhoto src={resolveImageSrc(it.imageUrl)} crop={it.imageCrop} alt={it.name} className="h-12 w-12 rounded-lg border border-neutral-100 shrink-0" />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-[12.5px] font-bold text-neutral-900">{it.name}</p>
                          <p className="text-[11px] text-neutral-500">{it.quantity} × {it.variantLabel} (₹{it.unitPrice} each)</p>
                        </div>
                        <span className="text-[13px] font-bold tabular-nums">₹{it.lineTotal}</span>
                      </div>
                    ))}
                  </div>
                  <div className="rounded-xl border border-neutral-200 bg-neutral-50 p-3 text-[12px] space-y-1 tabular-nums">
                    <div className="flex justify-between text-neutral-600"><span>Subtotal</span><span>₹{liveTrackingOrder.subtotal}</span></div>
                    {liveTrackingOrder.discount > 0 && (
                      <div className="flex justify-between font-semibold text-[var(--brand)]">
                        <span>Discount {liveTrackingOrder.couponCode ? `(${liveTrackingOrder.couponCode})` : ''}</span>
                        <span>-₹{liveTrackingOrder.discount}</span>
                      </div>
                    )}
                    <div className="flex justify-between text-neutral-600"><span>GST Tax</span><span>₹{liveTrackingOrder.taxTotal}</span></div>
                    <div className="flex justify-between text-neutral-600"><span>Delivery</span><span>{liveTrackingOrder.deliveryFee === 0 ? 'FREE' : `₹${liveTrackingOrder.deliveryFee}`}</span></div>
                    <div className="flex justify-between border-t border-neutral-200 pt-1.5 text-[13.5px] font-extrabold text-neutral-900">
                      <span>Total</span><span>₹{liveTrackingOrder.grandTotal}</span>
                    </div>
                  </div>
                  {liveTrackingOrder.status === 'Placed' && (
                    <button
                      onClick={() => updateOrderStatus(liveTrackingOrder.id, 'Confirmed', activeCustomer.name, 'Confirmed by customer after reviewing order')}
                      className="w-full rounded-lg bg-[var(--brand)] py-2 text-[12px] font-bold text-white hover:bg-[var(--brand-hover)]"
                    >
                      Confirm & Accept Order
                    </button>
                  )}
                  {['Placed', 'Confirmed'].includes(liveTrackingOrder.status) && (
                    <button
                      onClick={() => cancelOrder(liveTrackingOrder.id, 'Cancelled by customer', activeCustomer.name)}
                      className="w-full rounded-lg border border-rose-200 bg-rose-50 py-2 text-[12px] font-semibold text-rose-700"
                    >
                      Cancel Order & Release Stock
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {section === 'account' && (
          <div className="mx-auto max-w-4xl space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-[var(--brand-dark)] p-6 text-white transition-colors">
              <div className="flex items-center gap-4">
                <span className="flex h-14 w-14 items-center justify-center rounded-xl bg-white/15 text-white font-display text-[22px] font-extrabold border border-white/20">
                  {activeCustomer.name.charAt(0)}
                </span>
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="font-display text-[20px] font-bold">{activeCustomer.name}</h2>
                    <span className="rounded-md bg-white/15 px-2 py-0.5 text-[11px] font-semibold text-white">
                      {activeCustomer.tier} {t.member}
                    </span>
                  </div>
                  <p className="text-[12px] text-white/75">
                    {activeCustomer.phone} · {activeCustomer.email}
                  </p>
                </div>
              </div>
              <button
                onClick={() => {
                  logoutCustomer();
                  setSection('shop');
                }}
                className="flex items-center gap-1.5 rounded-lg bg-white/10 px-3.5 py-2 text-[12px] font-semibold text-white hover:bg-white/20"
              >
                <LogOut className="h-4 w-4" /> {t.signOut}
              </button>
            </div>

            <div className="grid grid-cols-3 gap-4 tabular-nums">
              <div className="rounded-xl border border-neutral-200 bg-white p-4">
                <p className="flex items-center gap-1.5 text-[12px] font-medium text-neutral-500">
                  <Award className="h-4 w-4 text-[var(--brand)]" /> {t.loyaltyPoints}
                </p>
                <p className="mt-1 font-display text-[24px] font-extrabold text-neutral-900">{activeCustomer.loyaltyPoints}</p>
              </div>
              <div className="rounded-xl border border-neutral-200 bg-white p-4">
                <p className="flex items-center gap-1.5 text-[12px] font-medium text-neutral-500">
                  <Wallet className="h-4 w-4 text-[var(--brand)]" /> {t.walletBalance}
                </p>
                <p className="mt-1 font-display text-[24px] font-extrabold text-neutral-900">₹{activeCustomer.walletBalance}</p>
              </div>
              <div className="rounded-xl border border-neutral-200 bg-white p-4">
                <p className="text-[12px] font-medium text-neutral-500">{t.lifetimeSpend}</p>
                <p className="mt-1 font-display text-[24px] font-extrabold text-neutral-900">₹{activeCustomer.lifetimeSpend.toLocaleString('en-IN')}</p>
              </div>
            </div>

            <div className="rounded-2xl border border-neutral-200 bg-white p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-[15px] font-bold text-neutral-900 flex items-center gap-2">
                  <MapPin className="h-4 w-4 text-[var(--brand)]" />
                  {t.savedAddresses} ({state.addresses.length})
                </h3>
                <button
                  onClick={() => {
                    setAddrFormOpen((v) => !v);
                    setAddrError('');
                  }}
                  className="inline-flex items-center gap-1 rounded-lg bg-[var(--brand)] px-3.5 py-1.5 text-[12px] font-bold text-white hover:bg-[var(--brand-hover)]"
                >
                  <Plus className="h-3.5 w-3.5" /> {t.addNewAddress}
                </button>
              </div>

              {addrFormOpen && (
                <form
                  onSubmit={(e) => handleAddAddr(e, false)}
                  className="space-y-3 rounded-xl bg-neutral-50 border border-neutral-200 p-4 text-[12px]"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[11px] font-bold text-neutral-600">{t.addressLabel}:</span>
                    {['Home', 'Work', 'Other'].map((tag) => (
                      <button
                        type="button"
                        key={tag}
                        onClick={() => setAddrLabel(tag)}
                        className={`rounded-lg px-3 py-1 text-[11px] font-semibold transition-colors ${
                          addrLabel === tag
                            ? 'bg-[var(--brand)] text-white'
                            : 'bg-white border border-neutral-200 text-neutral-700 hover:bg-neutral-100'
                        }`}
                      >
                        {tag}
                      </button>
                    ))}
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <input value={addrRecipient} onChange={(e) => setAddrRecipient(e.target.value)} placeholder={`${t.recipientName} (${activeCustomer.name})`} className="rounded-lg border border-neutral-200 bg-white px-3 py-2 outline-none focus:border-[var(--brand)]" />
                    <input value={addrPhone} onChange={(e) => setAddrPhone(e.target.value)} placeholder={`${t.phone} (${activeCustomer.phone})`} className="rounded-lg border border-neutral-200 bg-white px-3 py-2 outline-none focus:border-[var(--brand)]" />
                    <input required value={addrLine} onChange={(e) => setAddrLine(e.target.value)} placeholder={t.flatStreet} className="col-span-2 rounded-lg border border-neutral-200 bg-white px-3 py-2 outline-none focus:border-[var(--brand)]" />
                    <input value={addrLandmark} onChange={(e) => setAddrLandmark(e.target.value)} placeholder={t.landmark} className="rounded-lg border border-neutral-200 bg-white px-3 py-2 outline-none focus:border-[var(--brand)]" />
                    <input value={addrArea} onChange={(e) => setAddrArea(e.target.value)} placeholder={t.area} className="rounded-lg border border-neutral-200 bg-white px-3 py-2 outline-none focus:border-[var(--brand)]" />
                    <input required maxLength={6} value={addrPin} onChange={(e) => setAddrPin(e.target.value.replace(/\D/g, ''))} placeholder={t.pincode} className="rounded-lg border border-neutral-200 bg-white px-3 py-2 font-mono outline-none focus:border-[var(--brand)]" />
                    <div className="flex gap-2">
                      <button type="submit" className="flex-1 rounded-lg bg-[var(--brand)] py-2 font-bold text-white hover:bg-[var(--brand-hover)]">
                        {t.saveAddress}
                      </button>
                      <button type="button" onClick={() => setAddrFormOpen(false)} className="rounded-lg border border-neutral-300 bg-white px-3 py-2 font-semibold text-neutral-600">
                        {t.cancel}
                      </button>
                    </div>
                  </div>
                  {addrError && <p className="text-[11px] font-bold text-rose-600">{addrError}</p>}
                </form>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {state.addresses.map((a) => (
                  <div key={a.id} className={`rounded-xl border p-4 space-y-1.5 ${a.isDefault ? 'border-[var(--brand)] bg-[var(--brand-soft)]' : 'border-neutral-200 bg-white'}`}>
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-1.5 text-[13px] font-bold text-neutral-900">
                        <MapPin className="h-3.5 w-3.5 text-[var(--brand)]" />
                        {a.label}
                      </span>
                      {a.isDefault ? (
                        <span className="rounded-md bg-[var(--brand)] px-2 py-0.5 text-[10.5px] font-bold text-white">{t.defaultTag}</span>
                      ) : (
                        <button onClick={() => setDefaultAddress(a.id)} className="text-[11px] font-semibold text-[var(--brand)] hover:underline">
                          {t.setDefault}
                        </button>
                      )}
                    </div>
                    <p className="text-[12px] font-medium text-neutral-800">{a.recipient} · {a.phone}</p>
                    <p className="text-[12px] text-neutral-600">{a.line1}, {a.area} - {a.pincode}</p>
                    <div className="flex justify-end pt-1">
                      <button onClick={() => deleteAddress(a.id)} className="text-[11px] font-semibold text-rose-600 hover:underline">{t.remove}</button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Product Detail Modal */}
      {selectedProduct && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-black/45 p-6">
          <div className="grid w-full max-w-2xl grid-cols-1 md:grid-cols-[1fr_1.15fr] overflow-hidden rounded-2xl bg-white shadow-2xl">
            <ProductPhoto src={resolveImageSrc(selectedProduct.imageUrl)} crop={selectedProduct.imageCrop} bgTint={selectedProduct.bgTint} alt={selectedProduct.name} className="h-full min-h-[280px] w-full" />
            <div className="flex flex-col p-6">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-[12px] text-neutral-500">{selectedProduct.brand} · ★ {selectedProduct.rating} ({selectedProduct.reviewCount} reviews)</p>
                  <h3 className="font-display text-[19px] font-bold leading-tight">{selectedProduct.name}</h3>
                </div>
                <button onClick={() => setSelectedProduct(null)}><X className="h-5 w-5 text-neutral-400" /></button>
              </div>
              <p className="mt-2 text-[13px] leading-relaxed text-neutral-600">{selectedProduct.description}</p>
              {selectedProduct.isVariableWeight && (
                <p className="mt-2 rounded-lg bg-amber-50 px-3 py-1.5 text-[11px] text-amber-900">{selectedProduct.weightPolicy}</p>
              )}
              <div className="mt-4 space-y-2">
                <p className="text-[12px] font-bold">Select pack size</p>
                {selectedProduct.variants.map((v) => {
                  const avail = availableStock(v);
                  const active = v.id === modalVariantId;
                  return (
                    <button
                      key={v.id}
                      onClick={() => setModalVariantId(v.id)}
                      className={`flex w-full items-center justify-between rounded-lg border px-3 py-2 text-left ${active ? 'border-[var(--brand)] bg-[var(--brand-soft)]' : 'border-neutral-200'}`}
                    >
                      <div>
                        <p className="text-[13px] font-semibold">{v.label}</p>
                        <p className="text-[11px] text-neutral-500 tabular-nums">{avail} in stock · GST {v.taxRate}%</p>
                      </div>
                      <div className="text-right tabular-nums">
                        <p className="text-[14px] font-bold">₹{v.sellingPrice}</p>
                        {v.mrp > v.sellingPrice && <p className="text-[11px] text-neutral-400 line-through">₹{v.mrp}</p>}
                      </div>
                    </button>
                  );
                })}
              </div>
              <div className="mt-auto pt-4 flex gap-2">
                <button onClick={() => toggleWishlist(selectedProduct.id)} className="rounded-xl border border-neutral-200 px-3.5 py-2.5">
                  <Heart className={`h-4 w-4 ${state.wishlist.includes(selectedProduct.id) ? 'fill-rose-500 text-rose-500' : 'text-neutral-500'}`} />
                </button>
                {(() => {
                  const v = selectedProduct.variants.find((x) => x.id === modalVariantId) ?? selectedProduct.variants[0];
                  const avail = availableStock(v);
                  return (
                    <button
                      disabled={avail === 0}
                      onClick={() => {
                        addToCart(selectedProduct.id, v.id, 1);
                        setSelectedProduct(null);
                      }}
                      className="flex-1 rounded-xl bg-[var(--brand)] py-2.5 text-[13px] font-bold text-white hover:bg-[var(--brand-hover)] disabled:bg-neutral-300"
                    >
                      {avail === 0 ? 'Out of Stock' : `Add to Cart · ₹${v.sellingPrice}`}
                    </button>
                  );
                })()}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Rich Checkout & Cart Value Drawer */}
      {cartOpen && (
        <div className="absolute inset-0 z-30 flex justify-end bg-black/45">
          <div className="flex h-full w-full max-w-[410px] flex-col bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-neutral-200 bg-white px-5 py-3.5">
              <div>
                <p className="text-[15px] font-bold text-neutral-900">{t.cartCheckout} ({cartCount})</p>
                {totalSavings > 0 && (
                  <p className="text-[11px] font-semibold text-[var(--brand)] tabular-nums">
                    {t.youSave} ₹{totalSavings}
                  </p>
                )}
              </div>
              <button onClick={() => setCartOpen(false)} className="rounded-lg p-1 hover:bg-neutral-100"><X className="h-5 w-5 text-neutral-500" /></button>
            </div>

            {subtotal > 0 && freeThreshold > 0 && (
              <div className="bg-[var(--brand-soft)] border-b border-[var(--brand-border)] px-5 py-2 space-y-1">
                <p className="text-[11.5px] font-semibold text-[var(--brand)]">
                  {freeGap === 0
                    ? t.freeDeliveryUnlocked
                    : t.addMoreForFree.replace('{gap}', String(freeGap))}
                </p>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-white">
                  <div
                    className="h-full bg-[var(--brand)] transition-all"
                    style={{ width: `${Math.min(100, (subtotal / freeThreshold) * 100)}%` }}
                  />
                </div>
              </div>
            )}

            <div className="device-scroll flex-1 overflow-y-auto p-4 space-y-4">
              {cartLines.length === 0 ? (
                <div className="py-16 text-center text-[13px] text-neutral-500">Your cart is empty</div>
              ) : (
                <>
                  <div className="space-y-2.5">
                    {cartLines.map((l) => (
                      <div key={l.variantId} className="flex items-center gap-3 border-b border-neutral-100 pb-2.5">
                        <ProductPhoto src={resolveImageSrc(l.product.imageUrl)} crop={l.product.imageCrop} alt={l.product.name} className="h-12 w-12 rounded-lg shrink-0" />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-[12.5px] font-bold">{l.product.name}</p>
                          <p className="text-[11px] text-neutral-500 tabular-nums">
                            {l.variant.label} · ₹{l.variant.sellingPrice}{' '}
                            {l.variant.mrp > l.variant.sellingPrice && <span className="line-through text-neutral-400">₹{l.variant.mrp}</span>}
                          </p>
                        </div>
                        <div className="flex items-center gap-1">
                          <button onClick={() => updateCartQty(l.variantId, -1)} className="rounded border border-neutral-200 p-1">
                            {l.quantity === 1 ? <Trash2 className="h-3 w-3 text-rose-500" /> : <Minus className="h-3 w-3" />}
                          </button>
                          <span className="w-5 text-center text-[12px] font-bold tabular-nums">{l.quantity}</span>
                          <button onClick={() => updateCartQty(l.variantId, 1)} className="rounded border border-neutral-200 p-1">
                            <Plus className="h-3 w-3" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Shipping Methods */}
                  <div className="space-y-2">
                    <p className="text-[12px] font-bold text-neutral-900">Shipping Method</p>
                    <div className="grid grid-cols-2 gap-2">
                      {SHIPPING_OPTIONS.map((opt) => {
                        const active = shippingMethod === opt.id;
                        const fee = calcShippingFee(subtotal, opt.id);
                        return (
                          <button
                            key={opt.id}
                            onClick={() => {
                              setShippingMethod(opt.id);
                              setDeliverySlot(opt.eta);
                            }}
                            className={`rounded-xl border p-2.5 text-left text-[11px] ${
                              active ? 'border-[var(--brand)] bg-[var(--brand-soft)]' : 'border-neutral-200'
                            }`}
                          >
                            <div className="flex items-center justify-between font-bold text-neutral-900">
                              <span className="flex items-center gap-1">
                                {opt.id === 'pickup' ? <Store className="h-3 w-3" /> : <Truck className="h-3 w-3" />}
                                {opt.title.split(' ')[0]}
                              </span>
                              <span className="text-[var(--brand)]">{fee === 0 ? 'Free' : `₹${fee}`}</span>
                            </div>
                            <p className="text-[10px] text-neutral-500 mt-0.5">{opt.eta}</p>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Coupon Picker */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <p className="text-[12px] font-bold">Apply Coupon</p>
                      <button onClick={() => setShowCoupons((v) => !v)} className="text-[11px] font-semibold text-[var(--brand)]">
                        {showCoupons ? 'Hide offers' : 'View offers'}
                      </button>
                    </div>
                    <input value={coupon} onChange={(e) => setCoupon(e.target.value)} placeholder="FRESH20 / SAVE50 / FIRST100" className="w-full rounded-lg border border-neutral-200 px-3 py-1.5 font-mono text-[12px] uppercase" />
                    {showCoupons && (
                      <div className="space-y-1.5">
                        {state.coupons.map((c) => (
                          <button
                            key={c.code}
                            onClick={() => {
                              setCoupon(c.code);
                              setShowCoupons(false);
                            }}
                            className="flex w-full items-center justify-between rounded-lg border border-dashed border-[var(--brand-border)] bg-[var(--brand-soft)] px-3 py-2 text-left text-[11px]"
                          >
                            <div>
                              <span className="font-mono font-bold text-[var(--brand)]">{c.code}</span> · {c.title}
                              <p className="text-[10px] text-neutral-500">{c.description}</p>
                            </div>
                            <span className="font-bold text-[var(--brand)]">Apply</span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Payment & Full Address Selector + Inline Add Form */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <p className="text-[12px] font-bold text-neutral-900 flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5 text-[var(--brand)]" />
                        {t.selectAddress}
                      </p>
                      <button
                        onClick={() => {
                          setCartAddrOpen((v) => !v);
                          setAddrError('');
                        }}
                        className="text-[11px] font-semibold text-[var(--brand)] hover:underline"
                      >
                        {cartAddrOpen ? t.cancel : `+ ${t.addNewAddress}`}
                      </button>
                    </div>

                    {cartAddrOpen && (
                      <form
                        onSubmit={(e) => handleAddAddr(e, true)}
                        className="space-y-2 rounded-xl border border-neutral-200 bg-neutral-50 p-3 text-[11.5px]"
                      >
                        <div className="flex gap-1.5">
                          {['Home', 'Work', 'Other'].map((tag) => (
                            <button
                              type="button"
                              key={tag}
                              onClick={() => setAddrLabel(tag)}
                              className={`rounded-md px-2.5 py-0.5 text-[10.5px] font-semibold ${
                                addrLabel === tag ? 'bg-[var(--brand)] text-white' : 'bg-white border border-neutral-200 text-neutral-600'
                              }`}
                            >
                              {tag}
                            </button>
                          ))}
                        </div>
                        <input required value={addrLine} onChange={(e) => setAddrLine(e.target.value)} placeholder={t.flatStreet} className="w-full rounded-lg border border-neutral-200 bg-white px-2.5 py-1.5" />
                        <div className="grid grid-cols-2 gap-1.5">
                          <input value={addrArea} onChange={(e) => setAddrArea(e.target.value)} placeholder={t.area} className="rounded-lg border border-neutral-200 bg-white px-2.5 py-1.5" />
                          <input required maxLength={6} value={addrPin} onChange={(e) => setAddrPin(e.target.value.replace(/\D/g, ''))} placeholder={t.pincode} className="rounded-lg border border-neutral-200 bg-white px-2.5 py-1.5 font-mono" />
                        </div>
                        <input value={addrPhone} onChange={(e) => setAddrPhone(e.target.value)} placeholder={`${t.phone} (${activeCustomer.phone})`} className="w-full rounded-lg border border-neutral-200 bg-white px-2.5 py-1.5" />
                        {addrError && <p className="text-[10.5px] font-bold text-rose-600">{addrError}</p>}
                        <button type="submit" className="w-full rounded-lg bg-[var(--brand)] py-1.5 font-bold text-white hover:bg-[var(--brand-hover)]">
                          {t.saveAddress}
                        </button>
                      </form>
                    )}

                    <div className="space-y-1.5">
                      {state.addresses.map((a) => (
                        <button
                          key={a.id}
                          onClick={() => setSelectedAddressId(a.id)}
                          className={`w-full rounded-lg border px-3 py-2 text-left text-[11px] transition-colors ${
                            selectedAddressId === a.id
                              ? 'border-[var(--brand)] bg-[var(--brand-soft)]'
                              : 'border-neutral-200 bg-white hover:border-neutral-300'
                          }`}
                        >
                          <div className="flex justify-between font-bold text-neutral-900">
                            <span>{a.label} · {a.area}</span>
                            <span className="font-mono text-[var(--brand)]">{a.pincode}</span>
                          </div>
                          <p className="truncate text-[10.5px] text-neutral-500">{a.line1}</p>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <p className="text-[12px] font-bold text-neutral-900">{t.paymentMethod}</p>
                    <div className="grid grid-cols-2 gap-2">
                      <button onClick={() => setPaymentMethod('Online')} className={`rounded-lg border py-2 text-[11.5px] font-semibold ${paymentMethod === 'Online' ? 'border-[var(--brand)] bg-[var(--brand-soft)] text-[var(--brand)]' : 'border-neutral-200 bg-white text-neutral-700'}`}>
                        {t.onlinePrepaid}
                      </button>
                      <button onClick={() => setPaymentMethod('COD')} className={`rounded-lg border py-2 text-[11.5px] font-semibold ${paymentMethod === 'COD' ? 'border-[var(--brand)] bg-[var(--brand-soft)] text-[var(--brand)]' : 'border-neutral-200 bg-white text-neutral-700'}`}>
                        {t.cod}
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>

            {cartLines.length > 0 && (
              <div className="border-t border-neutral-200 bg-[#fafafa] p-4 space-y-2">
                <div className="space-y-1 text-[12px] tabular-nums text-neutral-600">
                  <div className="flex justify-between"><span>{t.marketValueMrp}</span><span className="line-through">₹{totalMrp}</span></div>
                  <div className="flex justify-between"><span>{t.basketSubtotal}</span><span>₹{subtotal}</span></div>
                  {appliedCode && <div className="flex justify-between font-semibold text-[var(--brand)]"><span>{appliedCode}</span><span>-₹{couponSavings}</span></div>}
                  <div className="flex justify-between"><span>{t.gstShipping}</span><span>₹{tax} · {deliveryFee === 0 ? t.free : `₹${deliveryFee}`}</span></div>
                  <div className="flex justify-between border-t border-neutral-200 pt-2 text-[15px] font-extrabold text-neutral-900">
                    <span>{t.totalPayable}</span><span>₹{total}</span>
                  </div>
                </div>
                <button onClick={handleCheckout} className="w-full rounded-lg bg-[var(--brand)] py-3 text-[13px] font-bold text-white hover:bg-[var(--brand-hover)] transition-colors">
                  {t.placeOrder} · ₹{total}
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Login Modal */}
      {loginModal && (
        <div className="absolute inset-0 z-40 flex items-center justify-center bg-black/45 p-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              loginCustomer(loginInput, loginName);
              setLoginModal(false);
            }}
            className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <img src={SUPERMART_LOGO_URL} alt="SuperMart" className="h-10 w-10 rounded-lg border border-neutral-200 bg-white object-contain p-0.5" />
                <h3 className="font-display text-[17px] font-bold">Customer Sign In</h3>
              </div>
              <button type="button" onClick={() => setLoginModal(false)}><X className="h-5 w-5 text-neutral-400" /></button>
            </div>
            <input required value={loginInput} onChange={(e) => setLoginInput(e.target.value)} placeholder="Mobile number or email" className="w-full rounded-lg border border-neutral-200 px-3 py-2 text-[13px]" />
            <input value={loginName} onChange={(e) => setLoginName(e.target.value)} placeholder="Full name (for new account)" className="w-full rounded-lg border border-neutral-200 px-3 py-2 text-[13px]" />
            <button type="submit" className="w-full rounded-xl bg-[var(--brand)] py-2.5 text-[13px] font-bold text-white hover:bg-[var(--brand-hover)]">Continue</button>
          </form>
        </div>
      )}

      {/* Order Tax Invoice Modal */}
      {invoiceOrder && (
        <div className="absolute inset-0 z-40 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-neutral-200 pb-3">
              <div className="flex items-center gap-2.5">
                <img src={SUPERMART_LOGO_URL} alt="SuperMart" className="h-10 w-10 rounded-lg border border-neutral-200 bg-white object-contain p-0.5" />
                <div>
                  <h3 className="text-[15px] font-bold">Tax Invoice · {invoiceOrder.orderNumber}</h3>
                  <p className="text-[11px] text-neutral-500">SuperMart · GSTIN 29AABCS1429B1Z5</p>
                </div>
              </div>
              <button onClick={() => setInvoiceOrder(null)}><X className="h-5 w-5 text-neutral-400" /></button>
            </div>
            <div className="space-y-1.5 text-[12px]">
              <p className="font-semibold">{invoiceOrder.customerName} ({invoiceOrder.customerPhone})</p>
              <p className="text-neutral-500">{invoiceOrder.address.line1}, {invoiceOrder.address.area} - {invoiceOrder.address.pincode}</p>
            </div>
            <div className="border-y border-neutral-200 py-2.5 space-y-1.5 text-[12px]">
              {invoiceOrder.items.map((it) => (
                <div key={it.variantId} className="flex justify-between tabular-nums">
                  <span>{it.name} ({it.quantity} × {it.variantLabel})</span>
                  <span className="font-semibold">₹{it.lineTotal}</span>
                </div>
              ))}
            </div>
            <div className="flex justify-between text-[15px] font-extrabold tabular-nums">
              <span>Grand Total</span>
              <span>₹{invoiceOrder.grandTotal}</span>
            </div>
            <button onClick={() => window.print()} className="flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--brand-dark)] py-2.5 text-[12px] font-bold text-white">
              <Printer className="h-4 w-4" /> Print Invoice
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
