import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Award,
  CheckCircle2,
  ChevronRight,
  Clock,
  Eye,
  Heart,
  Home,
  LayoutGrid,
  LogOut,
  MapPin,
  Minus,
  Package,
  Plus,
  RotateCcw,
  Search,
  ShoppingBag,
  Store,
  Tag,
  Trash2,
  Truck,
  User,
  Wallet,
} from 'lucide-react';
import { useStore } from '../../store/StoreContext';
import { IMG, SHIPPING_OPTIONS, SUPERMART_LOGO_URL } from '../../data/seedData';
import { getCategoryName, getCategoryShort, T } from '../../data/i18n';
import { Order, Product, ShippingMethodId } from '../../types/supermart';
import { ProductPhoto } from '../ui/ProductPhoto';

/**
 * Resolve local image paths against Vite's deployment base URL.
 * This supports both root hosting and GitHub Pages sub-path hosting.
 */
const resolveImageSrc = (src?: string) => {
  if (!src) return '';

  // Do not modify absolute URLs, data URLs, or blob URLs.
  if (/^(https?:\/\/|data:|blob:)/i.test(src)) {
    return src;
  }

  const baseUrl = import.meta.env.BASE_URL || '/';
  const normalizedBase = baseUrl.endsWith('/') ? baseUrl : `${baseUrl}/`;

  // Some image paths already include Vite's BASE_URL. Avoid duplicating it.
  if (src.startsWith(normalizedBase)) {
    return src;
  }

  return `${normalizedBase}${src.replace(/^\.\//, '').replace(/^\/+/, '')}`;
};

type AppTab = 'home' | 'categories' | 'cart' | 'orders' | 'account';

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

export function CustomerApp() {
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

  const [tab, setTab] = useState<AppTab>('home');
  const [selectedCat, setSelectedCat] = useState(state.categories[0]?.id ?? 'cat-staples');
  const [searchOpen, setSearchOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [activeProduct, setActiveProduct] = useState<Product | null>(null);
  const [activeVariantId, setActiveVariantId] = useState('');
  const [activeOrderId, setActiveOrderId] = useState<string | null>(null);
  const [showWishlistOnly, setShowWishlistOnly] = useState(false);

  // Checkout state
  const [selectedAddressId, setSelectedAddressId] = useState(
    state.addresses.find((a) => a.isDefault)?.id ?? state.addresses[0]?.id ?? ''
  );
  const [shippingMethod, setShippingMethod] = useState<ShippingMethodId>('express');
  const [paymentMethod, setPaymentMethod] = useState<'Online' | 'COD'>('COD');
  const [couponInput, setCouponInput] = useState('FRESH20');
  const [showCoupons, setShowCoupons] = useState(false);

  // Login & Address
  const [loginInput, setLoginInput] = useState('keerthana.s@example.com');
  const [loginName, setLoginName] = useState('');
  const [addrOpen, setAddrOpen] = useState(false);
  const [cartAddrOpen, setCartAddrOpen] = useState(false);
  const [addrLabel, setAddrLabel] = useState('Home');
  const [addrRecipient, setAddrRecipient] = useState('');
  const [addrPhone, setAddrPhone] = useState('');
  const [addrLine, setAddrLine] = useState('');
  const [addrArea, setAddrArea] = useState('Indiranagar');
  const [addrPin, setAddrPin] = useState('560038');
  const [addrError, setAddrError] = useState('');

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
  const { amount: couponDiscount, appliedCode } = calcCouponDiscount(subtotal, couponInput);
  const deliveryFee = calcShippingFee(subtotal, shippingMethod);
  const taxTotal = Math.round(cartLines.reduce((s, l) => s + (l.lineTotal * l.variant.taxRate) / 100, 0));
  const grandTotal = Math.max(0, subtotal - couponDiscount + taxTotal + deliveryFee);
  const totalSavings = Math.max(0, totalMrp - subtotal) + couponDiscount;

  const selectedAddress = state.addresses.find((a) => a.id === selectedAddressId) ?? state.addresses[0];
  const activeOrder: Order | undefined = activeOrderId ? state.orders.find((o) => o.id === activeOrderId) : undefined;

  const searchResults = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return [];
    return state.products.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.brand.toLowerCase().includes(q) ||
        p.tags?.some((tag) => tag.toLowerCase().includes(q))
    );
  }, [state.products, search]);

  const catProducts = state.products.filter((p) => p.categoryId === selectedCat && p.active);
  const getQty = (variantId: string) => state.customerCart.find((c) => c.variantId === variantId)?.quantity ?? 0;

  const handleCheckout = () => {
    if (!selectedAddress) return;
    const res = placeCustomerOrder({
      address: selectedAddress,
      shippingMethod,
      deliverySlot: shippingMethod === 'pickup' ? 'Pickup Bay A1 (20 min)' : 'Express (30–45 min)',
      paymentMethod,
      couponCode: couponInput,
    });
    if (res.ok) {
      setActiveOrderId(res.order?.id ?? null);
      setTab('orders');
    }
  };

  const handleSaveAddr = (e: React.FormEvent, fromCart = false) => {
    e.preventDefault();
    if (!addrLine.trim()) {
      setAddrError(lang === 'ta' ? 'தெரு முகவரியை உள்ளிடவும்' : 'Enter door no. & street address');
      return;
    }
    if (!/^\d{6}$/.test(addrPin.trim())) {
      setAddrError(lang === 'ta' ? '6 இலக்க பின்கோடு தேவை' : 'Enter valid 6-digit pincode');
      return;
    }
    setAddrError('');
    addAddress({
      label: addrLabel || 'Home',
      recipient: addrRecipient.trim() || activeCustomer.name,
      phone: addrPhone.trim() || activeCustomer.phone,
      line1: addrLine.trim(),
      area: addrArea.trim() || 'Indiranagar',
      pincode: addrPin.trim(),
      serviceable: true,
      isDefault: state.addresses.length === 0 || !fromCart,
    });
    setAddrLine('');
    setAddrRecipient('');
    setAddrPhone('');
    setAddrOpen(false);
    setCartAddrOpen(false);
  };

  return (
    <div className="relative flex flex-1 min-h-0 flex-col bg-[#f7f8f9] text-neutral-900">
      {/* Clean White App Header */}
      <header className="shrink-0 border-b border-neutral-200 bg-white px-3.5 py-2.5">
        {activeProduct ? (
          <button
            onClick={() => setActiveProduct(null)}
            className="flex items-center gap-1.5 text-[13px] font-semibold text-neutral-900"
          >
            <ArrowLeft className="h-4 w-4 text-neutral-700" /> {t.back}
          </button>
        ) : activeOrder ? (
          <button
            onClick={() => setActiveOrderId(null)}
            className="flex items-center gap-1.5 text-[13px] font-semibold text-neutral-900"
          >
            <ArrowLeft className="h-4 w-4 text-neutral-700" /> {t.orders}
          </button>
        ) : searchOpen ? (
          <div className="flex items-center gap-2">
            <button onClick={() => setSearchOpen(false)} aria-label="Close search">
              <ArrowLeft className="h-4 w-4 text-neutral-700" />
            </button>
            <input
              autoFocus
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && search.trim() && addRecentSearch(search)}
              placeholder={t.searchPlaceholder}
              className="flex-1 rounded-lg border border-neutral-200 bg-neutral-50 px-3 py-1.5 text-[12px] text-neutral-900 outline-none placeholder:text-neutral-400 focus:border-[var(--brand)] focus:bg-white"
            />
          </div>
        ) : (
          <div className="flex items-center justify-between gap-2">
            <button onClick={() => setTab('account')} className="flex min-w-0 items-center gap-2 text-left">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-neutral-200 bg-white p-0.5 shadow-xs">
                <img
                  src={SUPERMART_LOGO_URL}
                  alt="SuperMart logo"
                  className="h-full w-full object-contain"
                  onError={(event) => {
                    event.currentTarget.style.display = 'none';
                  }}
                />
              </span>
              <div className="min-w-0 leading-tight">
                <div className="font-display text-[13.5px] font-bold tracking-tight text-neutral-900 truncate">
                  {t.brand}
                </div>
                <div className="flex items-center gap-1 text-[10px] font-medium text-neutral-500">
                  <MapPin className="h-2.5 w-2.5 shrink-0 text-[var(--brand)]" />
                  <span className="truncate">
                    {selectedAddress?.label} · {selectedAddress?.area} {selectedAddress?.pincode}
                  </span>
                </div>
              </div>
            </button>
            <div className="flex items-center gap-1.5 shrink-0">
              <div className="flex items-center overflow-hidden rounded-lg bg-neutral-100 p-0.5 text-[10px] font-semibold">
                <button
                  onClick={() => setLang('en')}
                  className={`rounded-md px-1.5 py-0.5 transition-colors ${
                    lang === 'en' ? 'bg-white text-neutral-900 shadow-xs' : 'text-neutral-500 hover:text-neutral-800'
                  }`}
                >
                  EN
                </button>
                <button
                  onClick={() => setLang('ta')}
                  className={`rounded-md px-1.5 py-0.5 transition-colors ${
                    lang === 'ta' ? 'bg-white text-neutral-900 shadow-xs' : 'text-neutral-500 hover:text-neutral-800'
                  }`}
                >
                  தமிழ்
                </button>
              </div>
              <button
                onClick={() => setSearchOpen(true)}
                aria-label="Search products"
                className="flex h-7 w-7 items-center justify-center rounded-lg border border-neutral-200 bg-white text-neutral-700 hover:bg-neutral-50"
              >
                <Search className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        )}
      </header>

      {/* Main Viewport */}
      <div className="device-scroll flex-1 min-h-0 overflow-y-auto">
        {searchOpen ? (
          <div className="p-3.5 space-y-3">
            {!search.trim() ? (
              <div className="space-y-2">
                <p className="text-[11px] font-semibold text-neutral-500">Popular searches</p>
                <div className="flex flex-wrap gap-1.5">
                  {state.recentSearches.map((term) => (
                    <button
                      key={term}
                      onClick={() => setSearch(term)}
                      className="rounded-lg border border-neutral-200 bg-white px-2.5 py-1 text-[12px] font-medium text-neutral-700 hover:border-[var(--brand)] hover:text-[var(--brand)]"
                    >
                      {term}
                    </button>
                  ))}
                </div>
              </div>
            ) : searchResults.length === 0 ? (
              <div className="rounded-xl border border-neutral-200 bg-white py-10 text-center text-[12px] text-neutral-500">
                {t.noMatches} &ldquo;{search}&rdquo;
              </div>
            ) : (
              <div className="space-y-2">
                {searchResults.map((p) => {
                  const v = p.variants[0];
                  return (
                    <div key={p.id} className="flex items-center gap-2.5 rounded-xl border border-neutral-200 bg-white p-2">
                      <button
                        onClick={() => {
                          setActiveProduct(p);
                          setActiveVariantId(v.id);
                          setSearchOpen(false);
                        }}
                        className="flex flex-1 items-center gap-2.5 min-w-0 text-left"
                      >
                        <ProductPhoto src={resolveImageSrc(p.imageUrl)} crop={p.imageCrop} alt={p.name} className="h-12 w-12 rounded-lg shrink-0" />
                        <div className="min-w-0">
                          <p className="truncate text-[12.5px] font-semibold text-neutral-900">{p.name}</p>
                          <p className="text-[11px] text-neutral-500 tabular-nums">{v.label} · ₹{v.sellingPrice}</p>
                        </div>
                      </button>
                      <button
                        onClick={() => addToCart(p.id, v.id, 1)}
                        className="rounded-lg bg-[var(--brand)] px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-[var(--brand-hover)]"
                      >
                        {t.add}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        ) : activeProduct ? (
          <div className="bg-white min-h-full pb-6">
            <ProductPhoto src={resolveImageSrc(activeProduct.imageUrl)} crop={activeProduct.imageCrop} alt={activeProduct.name} className="aspect-[4/3] w-full" />
            <div className="p-4 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-[11px] text-neutral-500">{activeProduct.brand} · ★ {activeProduct.rating} ({activeProduct.reviewCount})</p>
                  <h3 className="font-display text-[17px] font-bold leading-tight text-neutral-900">{activeProduct.name}</h3>
                </div>
                <button onClick={() => toggleWishlist(activeProduct.id)} className="rounded-full border border-neutral-200 p-2">
                  <Heart className={`h-4 w-4 ${state.wishlist.includes(activeProduct.id) ? 'fill-rose-500 text-rose-500' : 'text-neutral-500'}`} />
                </button>
              </div>
              <p className="text-[12px] text-neutral-600 leading-relaxed">{activeProduct.description}</p>
              <div className="space-y-1.5">
                <p className="text-[12px] font-bold text-neutral-900">Pack sizes</p>
                {activeProduct.variants.map((v) => (
                  <button
                    key={v.id}
                    onClick={() => setActiveVariantId(v.id)}
                    className={`flex w-full items-center justify-between rounded-xl border px-3 py-2 text-left transition-colors ${
                      activeVariantId === v.id
                        ? 'border-[var(--brand)] bg-[var(--brand-soft)]'
                        : 'border-neutral-200 bg-white'
                    }`}
                  >
                    <div>
                      <p className="text-[12.5px] font-semibold text-neutral-900">{v.label}</p>
                      <p className="text-[10.5px] text-neutral-500 tabular-nums">{availableStock(v)} left</p>
                    </div>
                    <div className="text-right tabular-nums">
                      <p className="text-[13.5px] font-bold text-neutral-900">₹{v.sellingPrice}</p>
                      {v.mrp > v.sellingPrice && <p className="text-[10.5px] text-neutral-400 line-through">₹{v.mrp}</p>}
                    </div>
                  </button>
                ))}
              </div>
              {(() => {
                const v = activeProduct.variants.find((x) => x.id === activeVariantId) ?? activeProduct.variants[0];
                return (
                  <button
                    onClick={() => {
                      addToCart(activeProduct.id, v.id, 1);
                      setActiveProduct(null);
                    }}
                    className="w-full rounded-xl bg-[var(--brand)] py-3 text-[13px] font-bold text-white hover:bg-[var(--brand-hover)] transition-colors"
                  >
                    Add to Cart · ₹{v.sellingPrice}
                  </button>
                );
              })()}
            </div>
          </div>
        ) : activeOrder ? (
          <div className="p-3.5 space-y-3 pb-6">
            <div className="rounded-2xl border border-neutral-200 bg-white p-3.5 space-y-2.5">
              <div className="flex justify-between">
                <div>
                  <p className="font-mono text-[12px] font-bold text-[var(--brand)]">{activeOrder.orderNumber}</p>
                  <p className="text-[14px] font-bold text-neutral-900">{activeOrder.status}</p>
                </div>
                <div className="text-right tabular-nums">
                  <p className="text-[15px] font-extrabold text-neutral-900">₹{activeOrder.grandTotal}</p>
                  <p className="text-[10.5px] text-neutral-500">{activeOrder.paymentMethod}</p>
                </div>
              </div>
              {activeOrder.status !== 'Delivered' && activeOrder.status !== 'Cancelled' && (
                <div className="rounded-xl bg-[var(--brand-dark)] px-3.5 py-2.5 text-white flex items-center justify-between">
                  <span className="text-[11px] text-white/75">Delivery OTP</span>
                  <span className="font-mono text-[22px] font-bold tracking-[0.2em]">{activeOrder.otpCode}</span>
                </div>
              )}
            </div>
            {/* Ordered Products Breakdown */}
            <div className="rounded-2xl border border-neutral-200 bg-white p-3.5 space-y-2.5">
              <p className="text-[12px] font-bold text-neutral-900">
                Ordered Items ({activeOrder.items.length} · {activeOrder.items.reduce((s, it) => s + it.quantity, 0)} qty)
              </p>
              <div className="divide-y divide-neutral-100">
                {activeOrder.items.map((it) => (
                  <div key={it.variantId} className="flex items-center gap-2.5 py-2">
                    <ProductPhoto
                      src={resolveImageSrc(it.imageUrl)}
                      crop={it.imageCrop}
                      alt={it.name}
                      className="h-11 w-11 rounded-lg border border-neutral-100 shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[12px] font-bold text-neutral-900">{it.name}</p>
                      <p className="text-[10.5px] text-neutral-500">
                        {it.quantity} × {it.variantLabel} (₹{it.unitPrice})
                      </p>
                    </div>
                    <span className="text-[12px] font-extrabold text-neutral-900 tabular-nums">
                      ₹{it.lineTotal}
                    </span>
                  </div>
                ))}
              </div>
              <div className="rounded-xl bg-neutral-50 p-2.5 text-[11px] space-y-1 tabular-nums">
                <div className="flex justify-between text-neutral-600"><span>Subtotal</span><span>₹{activeOrder.subtotal}</span></div>
                {activeOrder.discount > 0 && (
                  <div className="flex justify-between font-semibold text-[var(--brand)]">
                    <span>Discount {activeOrder.couponCode ? `(${activeOrder.couponCode})` : ''}</span>
                    <span>-₹{activeOrder.discount}</span>
                  </div>
                )}
                <div className="flex justify-between text-neutral-600"><span>GST Tax</span><span>₹{activeOrder.taxTotal}</span></div>
                <div className="flex justify-between text-neutral-600"><span>Delivery</span><span>{activeOrder.deliveryFee === 0 ? 'FREE' : `₹${activeOrder.deliveryFee}`}</span></div>
                <div className="flex justify-between border-t border-neutral-200 pt-1 text-[12.5px] font-extrabold text-neutral-900">
                  <span>Total</span><span>₹{activeOrder.grandTotal}</span>
                </div>
              </div>
              <div className="text-[11px] text-neutral-500 pt-0.5">
                <strong className="text-neutral-700">{activeOrder.address.label}:</strong> {activeOrder.address.line1}, {activeOrder.address.area} - {activeOrder.address.pincode}
              </div>
            </div>

            <div className="rounded-2xl border border-neutral-200 bg-white p-3.5 space-y-2">
              {ORDER_STEPS.map((step) => {
                const idx = ORDER_STEPS.indexOf(activeOrder.status as (typeof ORDER_STEPS)[number]);
                const done = activeOrder.status !== 'Cancelled' && idx >= ORDER_STEPS.indexOf(step);
                return (
                  <div key={step} className="flex items-center gap-2 text-[12px]">
                    <span
                      className={`flex h-4 w-4 items-center justify-center rounded-full text-[9px] font-bold ${
                        done ? 'bg-[var(--brand)] text-white' : 'border border-neutral-300 text-transparent'
                      }`}
                    >
                      ✓
                    </span>
                    <span className={activeOrder.status === step ? 'font-bold text-[var(--brand)]' : done ? 'text-neutral-800' : 'text-neutral-400'}>
                      {step}
                    </span>
                  </div>
                );
              })}
            </div>
            {activeOrder.status === 'Placed' && (
              <button
                onClick={() => updateOrderStatus(activeOrder.id, 'Confirmed', activeCustomer.name, 'Confirmed by customer after reviewing order')}
                className="w-full rounded-xl bg-[var(--brand)] py-2.5 text-[12.5px] font-bold text-white hover:bg-[var(--brand-hover)]"
              >
                Confirm & Accept Order
              </button>
            )}
            <div className="flex gap-2">
              <button
                onClick={() => {
                  reorderToCart(activeOrder.id);
                  setActiveOrderId(null);
                  setTab('cart');
                }}
                className="flex-1 flex items-center justify-center gap-1 rounded-xl border border-[var(--brand-border)] bg-[var(--brand-soft)] py-2.5 text-[12px] font-bold text-[var(--brand)]"
              >
                <RotateCcw className="h-3.5 w-3.5" /> Reorder
              </button>
              {['Placed', 'Confirmed'].includes(activeOrder.status) && (
                <button
                  onClick={() => cancelOrder(activeOrder.id, 'Cancelled in app', activeCustomer.name)}
                  className="flex-1 rounded-xl border border-rose-200 bg-rose-50 py-2.5 text-[12px] font-bold text-rose-700"
                >
                  Cancel
                </button>
              )}
            </div>
          </div>
        ) : tab === 'home' ? (
          <div className="p-3.5 space-y-4 pb-20">
            {/* Clean Search Trigger */}
            <button
              onClick={() => setSearchOpen(true)}
              className="flex w-full items-center gap-2 rounded-xl border border-neutral-200 bg-white px-3 py-2 text-[12px] text-neutral-500 hover:border-neutral-300 transition-colors"
            >
              <Search className="h-4 w-4 text-neutral-400" />
              <span className="truncate">{t.searchPlaceholder}</span>
            </button>

            {/* Clean Seamless Hero Banner */}
            <div className="relative overflow-hidden rounded-2xl bg-[var(--brand-dark)] text-white min-h-[146px] flex items-center">
              <div className="absolute inset-y-0 right-0 w-[52%]">
                <div className="grid h-full grid-cols-1">
                  <img
                    src={resolveImageSrc(IMG.tomato)}
                    alt="Fresh tomatoes"
                    className="h-full w-full object-cover"
                    referrerPolicy="no-referrer"
                  />
                </div>
                <div
                  className="absolute inset-0"
                  style={{
                    background:
                      'linear-gradient(90deg, var(--brand-dark) 0%, rgba(0,0,0,0.35) 55%, rgba(0,0,0,0.12) 100%)',
                  }}
                />
              </div>
              <div className="relative z-10 max-w-[66%] p-4 space-y-1.5">
                <p className="text-[10px] font-semibold tracking-wide text-white/80">
                  {lang === 'ta' ? 'பண்ணை புதியவை · நேரடி இருப்பு' : 'Farm fresh · Live store stock'}
                </p>
                <h2 className="font-display text-[17px] font-bold leading-snug tracking-tight text-white">
                  {lang === 'ta' ? 'புதிய காய்கறிகள் & அன்றாட மளிகை' : 'Farm fresh harvest & daily groceries'}
                </h2>
                <p className="text-[10.5px] text-white/75">
                  Code <strong className="font-mono text-white">SAVE50</strong> · ₹50 off ₹600+
                </p>
              </div>
            </div>

            {/* Uniform Clean Category Strip */}
            <div>
              <div className="mb-2 flex items-center justify-between">
                <h3 className="font-display text-[13.5px] font-bold text-neutral-900">{t.shopByCategory}</h3>
                <button
                  onClick={() => setTab('categories')}
                  className="text-[11px] font-semibold text-[var(--brand)] hover:underline"
                >
                  {t.viewAllCategories}
                </button>
              </div>
              <div className="device-scroll-hide flex gap-2 overflow-x-auto pb-1">
                {state.categories.map((cat) => (
                  <button
                    key={cat.id}
                    onClick={() => {
                      setSelectedCat(cat.id);
                      setTab('categories');
                    }}
                    className="w-[76px] shrink-0 overflow-hidden rounded-xl border border-neutral-200 bg-white text-center transition-colors hover:border-[var(--brand-border)]"
                  >
                    <ProductPhoto src={resolveImageSrc(cat.imageUrl)} crop={cat.imageCrop} alt={cat.shortName} className="h-14 w-full" />
                    <span className="block truncate px-1 py-1.5 text-[10px] font-semibold text-neutral-800">
                      {getCategoryShort(cat.id, cat.shortName, lang)}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {/* Clean Best Sellers Grid */}
            <div>
              <div className="mb-2 flex items-center justify-between">
                <h3 className="font-display text-[13.5px] font-bold text-neutral-900">
                  {showWishlistOnly ? t.wishlist : t.bestSellers}
                </h3>
                <button
                  onClick={() => setShowWishlistOnly((v) => !v)}
                  className="text-[11px] font-semibold text-[var(--brand)] hover:underline"
                >
                  {showWishlistOnly ? t.showAll : `${t.wishlist} (${state.wishlist.length})`}
                </button>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                {(showWishlistOnly
                  ? state.products.filter((p) => state.wishlist.includes(p.id))
                  : state.products.filter((p) => p.isBestSeller)
                )
                  .slice(0, 10)
                  .map((p) => {
                    const v = p.variants[0];
                    const qty = getQty(v.id);
                    const offPct = v.mrp > v.sellingPrice ? Math.round(((v.mrp - v.sellingPrice) / v.mrp) * 100) : 0;
                    return (
                      <div key={p.id} className="relative flex flex-col overflow-hidden rounded-xl border border-neutral-200 bg-white">
                        {offPct > 0 && (
                          <span className="absolute left-1.5 top-1.5 z-10 rounded bg-[var(--brand)] px-1.5 py-0.5 text-[9px] font-bold text-white tabular-nums">
                            {offPct}% OFF
                          </span>
                        )}
                        <button onClick={() => { setActiveProduct(p); setActiveVariantId(v.id); }} className="text-left">
                          <ProductPhoto src={resolveImageSrc(p.imageUrl)} crop={p.imageCrop} alt={p.name} className="aspect-[4/3] w-full" />
                          <div className="px-2 pt-1.5">
                            <p className="line-clamp-1 text-[11.5px] font-semibold text-neutral-900">{p.name}</p>
                            <p className="text-[10px] text-neutral-500">{v.label}</p>
                          </div>
                        </button>
                        <div className="mt-auto flex items-center justify-between px-2 py-2">
                          <div className="tabular-nums leading-none">
                            <span className="text-[12.5px] font-bold text-neutral-900">₹{v.sellingPrice}</span>
                            {v.mrp > v.sellingPrice && (
                              <span className="ml-1 text-[9.5px] text-neutral-400 line-through">₹{v.mrp}</span>
                            )}
                          </div>
                          {qty > 0 ? (
                            <div className="flex items-center gap-1 rounded-md bg-[var(--brand)] px-1.5 py-0.5 text-white">
                              <button onClick={() => updateCartQty(v.id, -1)}><Minus className="h-3 w-3" /></button>
                              <span className="text-[10.5px] font-bold tabular-nums">{qty}</span>
                              <button onClick={() => updateCartQty(v.id, 1)}><Plus className="h-3 w-3" /></button>
                            </div>
                          ) : (
                            <button
                              onClick={() => addToCart(p.id, v.id, 1)}
                              className="rounded-md border border-[var(--brand-border)] bg-[var(--brand-soft)] px-2.5 py-1 text-[10.5px] font-bold text-[var(--brand)] hover:bg-[var(--brand)] hover:border-[var(--brand)] hover:text-white transition-colors"
                            >
                              {t.add}
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
              </div>
            </div>
          </div>
        ) : tab === 'categories' ? (
          /* Split Category Browser */
          <div className="flex h-full min-h-0 pb-14">
            <aside className="device-scroll w-[86px] shrink-0 overflow-y-auto border-r border-neutral-200 bg-white p-1.5 space-y-1.5">
              {state.categories.map((cat) => {
                const active = selectedCat === cat.id;
                return (
                  <button
                    key={cat.id}
                    onClick={() => setSelectedCat(cat.id)}
                    className={`w-full overflow-hidden rounded-xl border p-1 text-center transition-colors ${
                      active
                        ? 'border-[var(--brand)] bg-[var(--brand-soft)] text-[var(--brand)]'
                        : 'border-transparent text-neutral-600 hover:bg-neutral-50'
                    }`}
                  >
                    <ProductPhoto src={resolveImageSrc(cat.imageUrl)} crop={cat.imageCrop} alt={cat.shortName} className="h-11 w-full rounded-lg" />
                    <span className="mt-0.5 block text-[9.5px] font-semibold leading-tight line-clamp-2">
                      {getCategoryShort(cat.id, cat.shortName, lang)}
                    </span>
                  </button>
                );
              })}
            </aside>
            <div className="device-scroll flex-1 overflow-y-auto p-2.5 space-y-2">
              <p className="text-[12.5px] font-bold text-neutral-900">
                {getCategoryName(selectedCat, state.categories.find((c) => c.id === selectedCat)?.name ?? '', lang)} ({catProducts.length})
              </p>
              <div className="grid grid-cols-2 gap-2">
                {catProducts.map((p) => {
                  const v = p.variants[0];
                  const qty = getQty(v.id);
                  return (
                    <div key={p.id} className="flex flex-col overflow-hidden rounded-xl border border-neutral-200 bg-white">
                      <button onClick={() => { setActiveProduct(p); setActiveVariantId(v.id); }} className="text-left">
                        <ProductPhoto src={resolveImageSrc(p.imageUrl)} crop={p.imageCrop} alt={p.name} className="aspect-square w-full" />
                        <div className="p-1.5">
                          <p className="line-clamp-1 text-[11px] font-semibold text-neutral-900">{p.name}</p>
                          <p className="text-[9.5px] text-neutral-500">{v.label}</p>
                        </div>
                      </button>
                      <div className="mt-auto flex items-center justify-between px-1.5 pb-1.5">
                        <span className="text-[11.5px] font-bold tabular-nums text-neutral-900">₹{v.sellingPrice}</span>
                        {qty > 0 ? (
                          <div className="flex items-center gap-0.5 rounded bg-[var(--brand)] px-1 py-0.5 text-white">
                            <button onClick={() => updateCartQty(v.id, -1)}><Minus className="h-2.5 w-2.5" /></button>
                            <span className="text-[10px] font-bold px-0.5">{qty}</span>
                            <button onClick={() => updateCartQty(v.id, 1)}><Plus className="h-2.5 w-2.5" /></button>
                          </div>
                        ) : (
                          <button
                            onClick={() => addToCart(p.id, v.id, 1)}
                            className="rounded bg-[var(--brand)] px-2 py-0.5 text-[10px] font-bold text-white hover:bg-[var(--brand-hover)]"
                          >
                            +
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        ) : tab === 'cart' ? (
          <div className="p-3.5 space-y-3 pb-6">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-[15px] font-bold text-neutral-900">{t.yourCart} ({cartCount})</h3>
              {totalSavings > 0 && (
                <span className="text-[11px] font-semibold text-[var(--brand)] tabular-nums">
                  {t.youSave} ₹{totalSavings}
                </span>
              )}
            </div>
            {cartLines.length === 0 ? (
              <div className="rounded-2xl border border-neutral-200 bg-white p-8 text-center text-[12px] text-neutral-500">
                {t.emptyCart}
              </div>
            ) : (
              <>
                <div className="space-y-2">
                  {cartLines.map((l) => (
                    <div key={l.variantId} className="flex items-center gap-2.5 rounded-xl border border-neutral-200 bg-white p-2">
                      <ProductPhoto src={resolveImageSrc(l.product.imageUrl)} crop={l.product.imageCrop} alt={l.product.name} className="h-11 w-11 rounded-lg shrink-0" />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[12px] font-semibold text-neutral-900">{l.product.name}</p>
                        <p className="text-[10.5px] text-neutral-500 tabular-nums">{l.variant.label} · ₹{l.variant.sellingPrice}</p>
                      </div>
                      <div className="flex items-center gap-1">
                        <button onClick={() => updateCartQty(l.variantId, -1)} className="rounded border border-neutral-200 p-1">
                          {l.quantity === 1 ? <Trash2 className="h-3 w-3 text-rose-500" /> : <Minus className="h-3 w-3" />}
                        </button>
                        <span className="w-4 text-center text-[11px] font-bold tabular-nums">{l.quantity}</span>
                        <button onClick={() => updateCartQty(l.variantId, 1)} className="rounded border border-neutral-200 p-1">
                          <Plus className="h-3 w-3" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-2 gap-1.5">
                  {SHIPPING_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      onClick={() => setShippingMethod(opt.id)}
                      className={`rounded-xl border p-2 text-left text-[10.5px] transition-colors ${
                        shippingMethod === opt.id
                          ? 'border-[var(--brand)] bg-[var(--brand-soft)]'
                          : 'border-neutral-200 bg-white'
                      }`}
                    >
                      <span className="flex items-center gap-1 font-bold text-neutral-900">
                        {opt.id === 'pickup' ? <Store className="h-3 w-3 text-[var(--brand)]" /> : <Truck className="h-3 w-3 text-[var(--brand)]" />}
                        {opt.title.split(' ')[0]}
                      </span>
                      <span className="text-neutral-500">{opt.eta}</span>
                    </button>
                  ))}
                </div>

                <div className="rounded-xl border border-neutral-200 bg-white p-2.5 space-y-1.5">
                  <div className="flex justify-between text-[11px] font-bold text-neutral-900">
                    <span className="flex items-center gap-1"><Tag className="h-3 w-3 text-[var(--brand)]" />Coupon</span>
                    <button onClick={() => setShowCoupons((v) => !v)} className="text-[var(--brand)]">
                      {showCoupons ? 'Hide' : 'Offers'}
                    </button>
                  </div>
                  <input
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value)}
                    className="w-full rounded border border-neutral-200 px-2 py-1 font-mono text-[11px] uppercase outline-none focus:border-[var(--brand)]"
                  />
                  {showCoupons &&
                    state.coupons.map((c) => (
                      <button
                        key={c.code}
                        onClick={() => {
                          setCouponInput(c.code);
                          setShowCoupons(false);
                        }}
                        className="flex w-full justify-between rounded bg-[var(--brand-soft)] px-2 py-1 text-[10.5px]"
                      >
                        <span className="font-mono font-bold text-[var(--brand)]">{c.code}</span>
                        <span className="text-neutral-700">{c.title}</span>
                      </button>
                    ))}
                </div>

                {/* Address Selector + Inline Add Address inside Cart */}
                <div className="rounded-xl border border-neutral-200 bg-white p-2.5 space-y-2">
                  <div className="flex items-center justify-between text-[11px] font-bold">
                    <span className="flex items-center gap-1 text-neutral-900">
                      <MapPin className="h-3.5 w-3.5 text-[var(--brand)]" />
                      {t.deliveryAddress}
                    </span>
                    <button
                      onClick={() => {
                        setCartAddrOpen((v) => !v);
                        setAddrError('');
                      }}
                      className="text-[var(--brand)]"
                    >
                      {cartAddrOpen ? t.cancel : `+ ${t.addNewAddress}`}
                    </button>
                  </div>

                  {cartAddrOpen && (
                    <form onSubmit={(e) => handleSaveAddr(e, true)} className="space-y-1.5 rounded-lg border border-neutral-200 bg-neutral-50 p-2 text-[11px]">
                      <div className="flex gap-1">
                        {['Home', 'Work', 'Other'].map((tag) => (
                          <button
                            type="button"
                            key={tag}
                            onClick={() => setAddrLabel(tag)}
                            className={`rounded px-2 py-0.5 text-[10px] font-semibold ${
                              addrLabel === tag
                                ? 'bg-[var(--brand)] text-white'
                                : 'bg-white border border-neutral-200 text-neutral-700'
                            }`}
                          >
                            {tag}
                          </button>
                        ))}
                      </div>
                      <input required value={addrLine} onChange={(e) => setAddrLine(e.target.value)} placeholder={t.flatStreet} className="w-full rounded border border-neutral-200 bg-white px-2 py-1" />
                      <div className="flex gap-1.5">
                        <input value={addrArea} onChange={(e) => setAddrArea(e.target.value)} placeholder={t.area} className="flex-1 rounded border border-neutral-200 bg-white px-2 py-1" />
                        <input required maxLength={6} value={addrPin} onChange={(e) => setAddrPin(e.target.value.replace(/\D/g, ''))} placeholder={t.pincode} className="w-20 rounded border border-neutral-200 bg-white px-2 py-1 font-mono" />
                      </div>
                      {addrError && <p className="text-[10px] font-bold text-rose-600">{addrError}</p>}
                      <button type="submit" className="w-full rounded-lg bg-[var(--brand)] py-1.5 font-semibold text-white hover:bg-[var(--brand-hover)]">
                        {t.saveAddress}
                      </button>
                    </form>
                  )}

                  <div className="space-y-1">
                    {state.addresses.map((a) => (
                      <button
                        key={a.id}
                        onClick={() => setSelectedAddressId(a.id)}
                        className={`w-full rounded-lg border px-2.5 py-1.5 text-left text-[10.5px] transition-colors ${
                          selectedAddressId === a.id
                            ? 'border-[var(--brand)] bg-[var(--brand-soft)]'
                            : 'border-neutral-200 bg-white'
                        }`}
                      >
                        <div className="flex justify-between font-bold text-neutral-900">
                          <span>{a.label} · {a.area}</span>
                          <span className="font-mono text-[var(--brand)]">{a.pincode}</span>
                        </div>
                        <p className="truncate text-neutral-500">{a.line1}</p>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    onClick={() => setPaymentMethod('Online')}
                    className={`rounded-lg border py-2 text-[11px] font-semibold transition-colors ${
                      paymentMethod === 'Online'
                        ? 'border-[var(--brand)] bg-[var(--brand-soft)] text-[var(--brand)]'
                        : 'border-neutral-200 bg-white text-neutral-700'
                    }`}
                  >
                    {t.onlinePrepaid}
                  </button>
                  <button
                    onClick={() => setPaymentMethod('COD')}
                    className={`rounded-lg border py-2 text-[11px] font-semibold transition-colors ${
                      paymentMethod === 'COD'
                        ? 'border-[var(--brand)] bg-[var(--brand-soft)] text-[var(--brand)]'
                        : 'border-neutral-200 bg-white text-neutral-700'
                    }`}
                  >
                    {t.cod}
                  </button>
                </div>

                <div className="rounded-xl border border-neutral-200 bg-white p-3 text-[11.5px] space-y-1 tabular-nums">
                  <div className="flex justify-between text-neutral-500"><span>{t.marketValueMrp}</span><span className="line-through">₹{totalMrp}</span></div>
                  <div className="flex justify-between text-neutral-800"><span>{t.basketSubtotal}</span><span>₹{subtotal}</span></div>
                  {appliedCode && (
                    <div className="flex justify-between font-semibold text-[var(--brand)]">
                      <span>{appliedCode}</span><span>-₹{couponDiscount}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-neutral-500">
                    <span>{t.gstShipping}</span><span>₹{taxTotal} · {deliveryFee === 0 ? t.free : `₹${deliveryFee}`}</span>
                  </div>
                  <div className="flex justify-between border-t border-neutral-100 pt-1.5 text-[14px] font-extrabold text-neutral-900">
                    <span>{t.totalPayable}</span><span>₹{grandTotal}</span>
                  </div>
                </div>

                <button
                  onClick={handleCheckout}
                  className="w-full rounded-xl bg-[var(--brand)] py-3 text-[13px] font-bold text-white hover:bg-[var(--brand-hover)] transition-colors"
                >
                  {t.placeOrder} · ₹{grandTotal}
                </button>
              </>
            )}
          </div>
        ) : tab === 'orders' ? (
          <div className="p-3.5 space-y-2.5 pb-6">
            <h3 className="font-display text-[15px] font-bold text-neutral-900">My Orders ({state.orders.length})</h3>
            {state.orders.length === 0 && (
              <div className="rounded-xl border border-dashed border-neutral-300 bg-white px-4 py-8 text-center text-[12px] text-neutral-500">
                No orders yet. Add products and place an order to view items and confirm it here.
              </div>
            )}
            {state.orders.map((o) => (
              <div
                key={o.id}
                onClick={() => setActiveOrderId(o.id)}
                className="cursor-pointer w-full rounded-xl border border-neutral-200 bg-white p-3 text-left hover:border-[var(--brand-border)] transition-colors space-y-2"
              >
                <div className="flex justify-between">
                  <div>
                    <p className="font-mono text-[11.5px] font-bold text-[var(--brand)]">{o.orderNumber}</p>
                    <p className="text-[12.5px] font-bold text-neutral-900">{o.status}</p>
                  </div>
                  <div className="text-right tabular-nums">
                    <p className="text-[13px] font-extrabold text-neutral-900">₹{o.grandTotal}</p>
                    <p className="text-[10px] text-neutral-500">{o.paymentMethod}</p>
                  </div>
                </div>
                <div className="flex flex-wrap gap-1">
                  {o.items.slice(0, 3).map((it) => (
                    <span key={it.variantId} className="rounded bg-neutral-100 px-1.5 py-0.5 text-[10px] text-neutral-700">
                      {it.name} <strong className="text-[var(--brand)]">×{it.quantity}</strong>
                    </span>
                  ))}
                  {o.items.length > 3 && (
                    <span className="rounded bg-neutral-100 px-1.5 py-0.5 text-[10px] font-semibold text-neutral-500">
                      +{o.items.length - 3} more
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-1.5 pt-0.5">
                  {o.items.slice(0, 3).map((it) => (
                    <ProductPhoto key={it.variantId} src={resolveImageSrc(it.imageUrl)} crop={it.imageCrop} alt={it.name} className="h-8 w-8 rounded-md" />
                  ))}
                  <span className="ml-auto inline-flex items-center gap-1 rounded-lg bg-[var(--brand-soft)] px-2.5 py-1 text-[10.5px] font-bold text-[var(--brand)]">
                    <Eye className="h-3 w-3" /> View Order
                  </span>
                </div>
              </div>
            ))}
          </div>
        ) : (
          /* ACCOUNT TAB */
          <div className="p-3.5 space-y-3 pb-6">
            {!state.customerLoggedIn ? (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  loginCustomer(loginInput, loginName);
                }}
                className="rounded-2xl border border-neutral-200 bg-white p-4 space-y-3"
              >
                <div className="flex flex-col items-center gap-2 pb-1">
                  <img
                    src={SUPERMART_LOGO_URL}
                    alt="SuperMart logo"
                    className="h-16 w-16 rounded-2xl border border-neutral-200 bg-white object-contain p-1 shadow-xs"
                  />
                  <h3 className="font-display text-[16px] font-bold text-neutral-900">Sign In / Register</h3>
                </div>
                <input required value={loginInput} onChange={(e) => setLoginInput(e.target.value)} placeholder="Mobile or Email" className="w-full rounded-lg border border-neutral-200 px-3 py-2 text-[12px]" />
                <input value={loginName} onChange={(e) => setLoginName(e.target.value)} placeholder="Full Name (optional)" className="w-full rounded-lg border border-neutral-200 px-3 py-2 text-[12px]" />
                <button type="submit" className="w-full rounded-xl bg-[var(--brand)] py-2.5 text-[12.5px] font-bold text-white hover:bg-[var(--brand-hover)]">
                  Continue
                </button>
              </form>
            ) : (
              <>
                <div className="rounded-2xl bg-[var(--brand-dark)] p-4 text-white space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-[10.5px] font-medium text-white/75">{activeCustomer.tier} {t.member}</p>
                      <h3 className="font-display text-[16px] font-bold">{activeCustomer.name}</h3>
                      <p className="text-[11px] text-white/80">{activeCustomer.phone}</p>
                    </div>
                    <button onClick={logoutCustomer} className="rounded-lg bg-white/12 p-2 hover:bg-white/20" aria-label="Sign out">
                      <LogOut className="h-4 w-4" />
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-[11px] font-semibold tabular-nums">
                    <div className="rounded-lg bg-white/12 px-2.5 py-2 flex items-center gap-1.5">
                      <Award className="h-3.5 w-3.5 text-white/85" />{activeCustomer.loyaltyPoints} pts
                    </div>
                    <div className="rounded-lg bg-white/12 px-2.5 py-2 flex items-center gap-1.5">
                      <Wallet className="h-3.5 w-3.5 text-white/85" />₹{activeCustomer.walletBalance}
                    </div>
                  </div>
                </div>

                <div className="rounded-2xl border border-neutral-200 bg-white p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <p className="text-[12.5px] font-bold text-neutral-900 flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5 text-[var(--brand)]" />
                      {t.savedAddresses}
                    </p>
                    <button onClick={() => { setAddrOpen((v) => !v); setAddrError(''); }} className="text-[11px] font-semibold text-[var(--brand)]">
                      {addrOpen ? t.cancel : `+ ${t.add}`}
                    </button>
                  </div>
                  {addrOpen && (
                    <form
                      onSubmit={(e) => handleSaveAddr(e, false)}
                      className="space-y-2 rounded-xl border border-neutral-200 bg-neutral-50 p-2.5 text-[11.5px]"
                    >
                      <div className="flex gap-1.5">
                        {['Home', 'Work', 'Other'].map((tag) => (
                          <button
                            type="button"
                            key={tag}
                            onClick={() => setAddrLabel(tag)}
                            className={`rounded-md px-2.5 py-0.5 text-[10.5px] font-semibold ${
                              addrLabel === tag
                                ? 'bg-[var(--brand)] text-white'
                                : 'bg-white border border-neutral-200 text-neutral-700'
                            }`}
                          >
                            {tag}
                          </button>
                        ))}
                      </div>
                      <input value={addrRecipient} onChange={(e) => setAddrRecipient(e.target.value)} placeholder={`${t.recipientName} (${activeCustomer.name})`} className="w-full rounded-lg border border-neutral-200 bg-white px-2.5 py-1.5" />
                      <input value={addrPhone} onChange={(e) => setAddrPhone(e.target.value)} placeholder={`${t.phone} (${activeCustomer.phone})`} className="w-full rounded-lg border border-neutral-200 bg-white px-2.5 py-1.5" />
                      <input required value={addrLine} onChange={(e) => setAddrLine(e.target.value)} placeholder={t.flatStreet} className="w-full rounded-lg border border-neutral-200 bg-white px-2.5 py-1.5" />
                      <div className="flex gap-1.5">
                        <input value={addrArea} onChange={(e) => setAddrArea(e.target.value)} placeholder={t.area} className="flex-1 rounded-lg border border-neutral-200 bg-white px-2.5 py-1.5" />
                        <input required maxLength={6} value={addrPin} onChange={(e) => setAddrPin(e.target.value.replace(/\D/g, ''))} placeholder={t.pincode} className="w-20 rounded-lg border border-neutral-200 bg-white px-2.5 py-1.5 font-mono" />
                      </div>
                      {addrError && <p className="text-[10.5px] font-bold text-rose-600">{addrError}</p>}
                      <button type="submit" className="w-full rounded-lg bg-[var(--brand)] py-1.5 font-bold text-white hover:bg-[var(--brand-hover)]">
                        {t.saveAddress}
                      </button>
                    </form>
                  )}
                  {state.addresses.map((a) => (
                    <div
                      key={a.id}
                      className={`rounded-xl border p-2.5 text-[11.5px] space-y-1 ${
                        a.isDefault ? 'border-[var(--brand)] bg-[var(--brand-soft)]' : 'border-neutral-200 bg-white'
                      }`}
                    >
                      <div className="flex justify-between">
                        <span className="font-bold text-neutral-900">{a.label}</span>
                        <div className="flex gap-2">
                          {a.isDefault ? (
                            <span className="text-[10px] font-semibold text-[var(--brand)]">{t.defaultTag}</span>
                          ) : (
                            <button onClick={() => setDefaultAddress(a.id)} className="text-[var(--brand)] font-semibold">{t.setDefault}</button>
                          )}
                          <button onClick={() => deleteAddress(a.id)} className="text-rose-600 font-semibold">{t.remove}</button>
                        </div>
                      </div>
                      <p className="text-neutral-700 font-medium">{a.recipient} · {a.phone}</p>
                      <p className="text-neutral-500">{a.line1}, {a.area} - {a.pincode}</p>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        )}
      </div>

      {/* Floating Sticky Cart Value Bar */}
      {cartCount > 0 && tab !== 'cart' && !activeProduct && !activeOrder && (
        <div className="absolute inset-x-3 bottom-[58px] z-20">
          <button
            onClick={() => setTab('cart')}
            className="flex w-full items-center justify-between rounded-xl bg-[var(--brand)] px-3.5 py-2.5 text-white shadow-md hover:bg-[var(--brand-hover)] transition-colors"
          >
            <div className="text-left leading-tight tabular-nums">
              <p className="text-[11.5px] font-bold">{cartCount} {t.itemsCount} · ₹{grandTotal}</p>
              {totalSavings > 0 && <p className="text-[10px] text-white/80">{t.youSave} ₹{totalSavings}</p>}
            </div>
            <span className="flex items-center gap-0.5 text-[12px] font-bold text-white">
              {t.viewCart} <ChevronRight className="h-4 w-4" />
            </span>
          </button>
        </div>
      )}

      {/* Clean White 5-Tab Bottom Navigation */}
      <nav className="grid shrink-0 grid-cols-5 border-t border-neutral-200 bg-white px-0.5 py-1.5">
        {[
          { id: 'home', label: t.home, icon: Home },
          { id: 'categories', label: lang === 'ta' ? 'வகைகள்' : 'Categories', icon: LayoutGrid },
          { id: 'cart', label: `${t.cart}${cartCount ? ` (${cartCount})` : ''}`, icon: ShoppingBag },
          { id: 'orders', label: t.orders, icon: Package },
          { id: 'account', label: t.account, icon: User },
        ].map((item) => {
          const Icon = item.icon;
          const active = tab === item.id && !activeProduct && !activeOrder;
          return (
            <button
              key={item.id}
              onClick={() => {
                setActiveProduct(null);
                setActiveOrderId(null);
                setSearchOpen(false);
                setTab(item.id as AppTab);
              }}
              className={`mx-0.5 flex flex-col items-center rounded-xl py-1 text-[9.5px] font-semibold transition-colors ${
                active ? 'bg-[var(--brand-soft)] text-[var(--brand)]' : 'text-neutral-500 hover:text-neutral-800'
              }`}
            >
              <Icon className={`h-4 w-4 ${active ? 'stroke-[2.25]' : ''}`} />
              <span className="mt-0.5 whitespace-nowrap">{item.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
