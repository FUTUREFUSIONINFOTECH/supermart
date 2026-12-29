import { useMemo, useState } from 'react';
import {
  AlertCircle,
  Banknote,
  Calculator,
  Clock,
  CreditCard,
  Layers,
  LayoutGrid,
  Minus,
  PauseCircle,
  PlayCircle,
  Plus,
  Printer,
  ReceiptText,
  Search,
  Smartphone,
  Trash2,
  UserCheck,
  X,
} from 'lucide-react';
import { useStore } from '../../store/StoreContext';
import { SUPERMART_LOGO_URL } from '../../data/seedData';
import { PosBill, PosBillItem, Product, ProductVariant } from '../../types/supermart';
import { ProductPhoto } from '../ui/ProductPhoto';
import { ThermalReceiptModal } from './ThermalReceiptModal';

export function TouchPosApp() {
  const {
    state,
    completePosBill,
    holdPosBill,
    resumeHeldBill,
    toggleShift,
    closeShiftWithCount,
    setActiveCashier,
    availableStock,
    notify,
  } = useStore();

  const [categoryId, setCategoryId] = useState('all');
  const [search, setSearch] = useState('');
  const [cart, setCart] = useState<PosBillItem[]>([]);
  const [paymentMethod, setPaymentMethod] = useState<'Cash' | 'UPI' | 'Card'>('UPI');
  const [discountType, setDiscountType] = useState<'amt' | 'pct'>('amt');
  const [discountValue, setDiscountValue] = useState('');
  const [cashReceived, setCashReceived] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [variantPicker, setVariantPicker] = useState<Product | null>(null);
  const [lastBill, setLastBill] = useState<PosBill | null>(null);
  const [showHeld, setShowHeld] = useState(false);
  const [showRecent, setShowRecent] = useState(false);
  const [showShiftModal, setShowShiftModal] = useState(false);
  const [countedCashInput, setCountedCashInput] = useState('');

  const cashiers = state.staff.filter(
    (s) => s.active && (s.role === 'Cashier' || s.role === 'Store Manager' || s.role === 'Owner / Admin')
  );
  const activeCashierObj = state.staff.find((s) => s.username === state.shift.cashierUsername);

  const allEntries = useMemo(
    () => state.products.flatMap((product) => product.variants.map((variant) => ({ product, variant }))),
    [state.products]
  );

  const visibleProducts = useMemo(() => {
    return state.products.filter((p) => {
      if (!p.active) return false;
      if (categoryId !== 'all' && p.categoryId !== categoryId) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return p.name.toLowerCase().includes(q) || p.brand.toLowerCase().includes(q);
      }
      return true;
    });
  }, [state.products, categoryId, search]);

  const tapAddProduct = (product: Product, variant: ProductVariant) => {
    const avail = availableStock(variant);
    if (avail <= 0) {
      notify(`${product.name} is out of stock`, 'error');
      return;
    }
    setCart((prev) => {
      const existing = prev.find((i) => i.variantId === variant.id);
      if (existing) {
        if (existing.quantity + 1 > avail) {
          notify(`Only ${avail} unit(s) left in stock`, 'error');
          return prev;
        }
        return prev.map((i) =>
          i.variantId === variant.id
            ? { ...i, quantity: i.quantity + 1, lineTotal: (i.quantity + 1) * i.unitPrice }
            : i
        );
      }
      return [
        ...prev,
        {
          productId: product.id,
          variantId: variant.id,
          name: product.name,
          variantLabel: variant.label,
          sku: variant.sku,
          barcode: variant.barcode,
          imageUrl: product.imageUrl,
          imageCrop: product.imageCrop,
          quantity: 1,
          mrp: variant.mrp,
          unitPrice: variant.sellingPrice,
          taxRate: variant.taxRate,
          lineTotal: variant.sellingPrice,
        },
      ];
    });
  };

  const updateQty = (variantId: string, delta: number) => {
    setCart((prev) => {
      const target = prev.find((i) => i.variantId === variantId);
      if (!target) return prev;
      const nextQty = target.quantity + delta;
      if (nextQty <= 0) return prev.filter((i) => i.variantId !== variantId);
      const entry = allEntries.find((e) => e.variant.id === variantId);
      if (entry && nextQty > availableStock(entry.variant)) {
        notify('Reached available stock limit', 'error');
        return prev;
      }
      return prev.map((i) =>
        i.variantId === variantId
          ? { ...i, quantity: nextQty, lineTotal: nextQty * i.unitPrice }
          : i
      );
    });
  };

  const subtotal = cart.reduce((s, i) => s + i.lineTotal, 0);
  const totalUnits = cart.reduce((s, i) => s + i.quantity, 0);
  const rawDiscInput = Math.max(0, Number(discountValue) || 0);
  const discount = Math.min(
    subtotal,
    Math.round(discountType === 'pct' ? (subtotal * Math.min(100, rawDiscInput)) / 100 : rawDiscInput)
  );
  const taxTotal = Math.round(cart.reduce((s, i) => s + (i.lineTotal * i.taxRate) / 100, 0));
  const rawGrand = Math.max(0, subtotal - discount + taxTotal);
  const grandTotal = Math.round(rawGrand);
  const rounding = Number((grandTotal - rawGrand).toFixed(2));

  const hasCashTyped = cashReceived.trim() !== '';
  const cashNum = Number(cashReceived) || 0;
  const effectiveCash = hasCashTyped ? cashNum : grandTotal;
  const cashShort = paymentMethod === 'Cash' && hasCashTyped && cashNum < grandTotal;
  const changeDue = paymentMethod === 'Cash' && !cashShort ? Math.max(0, effectiveCash - grandTotal) : 0;

  const expectedCash = state.shift.openingFloat + state.shift.cashSales;
  const countedCashNum = Number(countedCashInput);
  const hasCountInput = countedCashInput.trim() !== '' && !Number.isNaN(countedCashNum);
  const variance = hasCountInput ? countedCashNum - expectedCash : 0;

  const clearCart = () => {
    setCart([]);
    setDiscountValue('');
    setCashReceived('');
    setCustomerPhone('');
  };

  const handleCharge = () => {
    if (cart.length === 0) return;
    if (!state.shift.isOpen) {
      notify('Open a shift before billing', 'error');
      return;
    }
    if (cashShort) {
      notify(`Cash tendered is short by ₹${grandTotal - cashNum}`, 'error');
      return;
    }
    const res = completePosBill({
      registerMode: 'Touch POS',
      items: cart,
      discount,
      paymentMethod,
      customerPhone: customerPhone.trim() || undefined,
      cashReceived: paymentMethod === 'Cash' ? effectiveCash : undefined,
    });
    if (res.ok && res.bill) {
      setLastBill(res.bill);
      clearCart();
    }
  };

  const handleShiftButton = () => {
    if (state.shift.isOpen) {
      setCountedCashInput(String(expectedCash));
      setShowShiftModal(true);
    } else {
      toggleShift(2000);
    }
  };

  const confirmCloseShift = (e: React.FormEvent) => {
    e.preventDefault();
    const num = Math.max(0, Number(countedCashInput) || 0);
    closeShiftWithCount(num);
    setShowShiftModal(false);
    setCountedCashInput('');
  };

  return (
    <div className="relative flex h-full flex-col bg-[#f5f6f7] text-neutral-900">
      {/* Clean White Touch Terminal Top Bar */}
      <header className="flex shrink-0 items-center justify-between gap-3 border-b border-neutral-200 bg-white px-4 py-2.5">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-neutral-200 bg-white p-0.5 shadow-xs">
            <img
              src={SUPERMART_LOGO_URL}
              alt="SuperMart logo"
              className="h-full w-full object-contain"
            />
          </span>
          <div className="min-w-0">
            <p className="font-display text-[14px] font-bold leading-none text-neutral-900 truncate">
              Touch POS Billing
            </p>
            <p className="mt-0.5 text-[11px] text-neutral-500 truncate">
              Express Counter · Tap product tiles to bill
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <div className="flex items-center gap-1.5 rounded-lg border border-neutral-200 bg-neutral-50 px-2.5 py-1.5">
            <UserCheck className="h-3.5 w-3.5 text-[var(--brand)] shrink-0" />
            <select
              value={activeCashierObj?.id ?? cashiers[0]?.id ?? ''}
              onChange={(e) => setActiveCashier(e.target.value)}
              className="bg-transparent text-[12px] font-semibold text-neutral-800 outline-none cursor-pointer"
            >
              {cashiers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <button
            onClick={() => {
              setShowRecent((v) => !v);
              setShowHeld(false);
            }}
            className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[12px] font-semibold whitespace-nowrap transition-colors ${
              showRecent
                ? 'border-[var(--brand)] bg-[var(--brand-soft)] text-[var(--brand)]'
                : 'border-neutral-200 bg-white text-neutral-700 hover:bg-neutral-50'
            }`}
          >
            <ReceiptText className="h-3.5 w-3.5" />
            Bills ({state.posBills.length})
          </button>

          <button
            onClick={() => {
              setShowHeld((v) => !v);
              setShowRecent(false);
            }}
            className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[12px] font-semibold whitespace-nowrap transition-colors ${
              showHeld
                ? 'border-[var(--brand)] bg-[var(--brand-soft)] text-[var(--brand)]'
                : 'border-neutral-200 bg-white text-neutral-700 hover:bg-neutral-50'
            }`}
          >
            <PauseCircle className="h-3.5 w-3.5" />
            Held ({state.heldBills.length})
          </button>

          <button
            onClick={handleShiftButton}
            className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[12px] font-semibold whitespace-nowrap transition-colors ${
              state.shift.isOpen
                ? 'border border-[var(--brand-border)] bg-[var(--brand-soft)] text-[var(--brand)] hover:opacity-90'
                : 'bg-[var(--brand)] text-white hover:bg-[var(--brand-hover)]'
            }`}
          >
            <Clock className="h-3.5 w-3.5" />
            {state.shift.isOpen ? 'Close Shift' : 'Open Shift'}
          </button>
        </div>
      </header>

      {/* Main 3-Zone Touch Workspace */}
      <div className="relative flex flex-1 min-h-0">
        {/* Left Category Rail */}
        <aside className="device-scroll w-[112px] shrink-0 overflow-y-auto border-r border-neutral-200 bg-white p-2 space-y-1.5">
          <button
            onClick={() => setCategoryId('all')}
            className={`flex w-full flex-col items-center justify-center rounded-xl py-2.5 px-1 text-[11px] font-semibold transition-colors ${
              categoryId === 'all'
                ? 'bg-[var(--brand)] text-white'
                : 'bg-neutral-100 text-neutral-700 hover:bg-neutral-200'
            }`}
          >
            <LayoutGrid className="h-4.5 w-4.5 mb-1" />
            All Items
          </button>
          {state.categories.map((cat) => {
            const active = categoryId === cat.id;
            return (
              <button
                key={cat.id}
                onClick={() => setCategoryId(cat.id)}
                className={`flex w-full flex-col items-center overflow-hidden rounded-xl border text-center transition-colors ${
                  active
                    ? 'border-[var(--brand)] bg-[var(--brand-soft)] text-[var(--brand)]'
                    : 'border-transparent bg-neutral-50 text-neutral-700 hover:border-neutral-200'
                }`}
              >
                <ProductPhoto
                  src={cat.imageUrl}
                  crop={cat.imageCrop}
                  alt={cat.shortName}
                  className="h-11 w-full"
                />
                <span className="px-1 py-1.5 text-[10.5px] font-semibold leading-tight line-clamp-1">
                  {cat.shortName}
                </span>
              </button>
            );
          })}
        </aside>

        {/* Center Product Touch Grid */}
        <section className="flex flex-1 min-w-0 flex-col p-3.5 space-y-3">
          <div className="flex items-center gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search or filter products..."
                className="w-full rounded-lg border border-neutral-200 bg-white py-2 pl-10 pr-8 text-[12.5px] outline-none focus:border-[var(--brand)]"
              />
              {search && (
                <button
                  onClick={() => setSearch('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-700"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
            <span className="shrink-0 text-[11.5px] font-medium text-neutral-500 tabular-nums">
              {visibleProducts.length} items
            </span>
          </div>

          <div className="device-scroll flex-1 min-h-0 overflow-y-auto pr-1">
            <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-2.5">
              {visibleProducts.map((p) => {
                const v = p.variants[0];
                const avail = availableStock(v);
                const inCart = cart
                  .filter((i) => i.productId === p.id)
                  .reduce((s, i) => s + i.quantity, 0);
                const hasMultiple = p.variants.length > 1;
                return (
                  <div
                    key={p.id}
                    className={`relative flex flex-col overflow-hidden rounded-xl border bg-white transition-all ${
                      inCart > 0
                        ? 'border-[var(--brand)] ring-1 ring-[var(--brand)]'
                        : 'border-neutral-200 hover:border-neutral-300'
                    }`}
                  >
                    <button
                      type="button"
                      disabled={avail === 0}
                      onClick={() => tapAddProduct(p, v)}
                      className="flex flex-1 flex-col text-left active:scale-[0.98] disabled:opacity-50 transition-transform"
                    >
                      <div className="relative w-full">
                        <ProductPhoto
                          src={p.imageUrl}
                          crop={p.imageCrop}
                          alt={p.name}
                          className="aspect-[4/3] w-full"
                        />
                        {inCart > 0 && (
                          <span className="absolute right-2 top-2 flex h-6 min-w-[24px] items-center justify-center rounded-md bg-[var(--brand)] px-1.5 text-[11px] font-bold text-white shadow-xs tabular-nums">
                            {inCart}
                          </span>
                        )}
                        {avail === 0 && (
                          <span className="absolute inset-0 flex items-center justify-center bg-white/75 text-[11px] font-bold text-neutral-700">
                            Out of stock
                          </span>
                        )}
                      </div>
                      <div className="p-2.5 pb-1.5 w-full">
                        <p className="text-[12.5px] font-semibold text-neutral-900 line-clamp-1">
                          {p.name}
                        </p>
                        <div className="mt-1 flex items-baseline justify-between tabular-nums">
                          <span className="text-[10.5px] text-neutral-500">
                            {v.label} · {avail} left
                          </span>
                          <div className="flex items-baseline gap-1">
                            {v.mrp > v.sellingPrice && (
                              <span className="text-[10px] text-neutral-400 line-through">
                                ₹{v.mrp}
                              </span>
                            )}
                            <span className="text-[14px] font-bold text-neutral-900">
                              ₹{v.sellingPrice}
                            </span>
                          </div>
                        </div>
                      </div>
                    </button>
                    {hasMultiple && (
                      <button
                        type="button"
                        onClick={() => setVariantPicker(p)}
                        className="flex items-center justify-center gap-1 border-t border-neutral-100 bg-neutral-50 py-1 text-[10.5px] font-semibold text-[var(--brand)] hover:bg-[var(--brand-soft)] transition-colors"
                      >
                        <Layers className="h-3 w-3" />
                        {p.variants.length} pack sizes
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Right: Clean Pinned Touch Order Panel */}
        <aside className="flex w-[348px] shrink-0 flex-col border-l border-neutral-200 bg-white">
          <div className="flex shrink-0 items-center justify-between border-b border-neutral-200 px-4 py-3">
            <div>
              <h3 className="text-[14.5px] font-bold text-neutral-900">Current Bill</h3>
              <p className="text-[11px] text-neutral-500 tabular-nums">
                {cart.length} item(s) · {totalUnits} unit(s)
              </p>
            </div>
            {cart.length > 0 && (
              <button
                onClick={clearCart}
                className="flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-[11px] font-semibold text-rose-700 hover:bg-rose-100"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Void
              </button>
            )}
          </div>

          <div className="device-scroll flex-1 min-h-0 overflow-y-auto p-3 space-y-2">
            {cart.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center text-center px-6">
                <LayoutGrid className="h-7 w-7 text-neutral-300 mb-2" />
                <p className="text-[13px] font-semibold text-neutral-700">No items added</p>
                <p className="mt-0.5 text-[11.5px] text-neutral-400">
                  Tap any product tile to add it to this bill.
                </p>
              </div>
            ) : (
              cart.map((it) => (
                <div
                  key={it.variantId}
                  className="flex items-center gap-2.5 rounded-xl border border-neutral-200 bg-neutral-50/70 p-2"
                >
                  {it.imageUrl && (
                    <ProductPhoto
                      src={it.imageUrl}
                      crop={it.imageCrop}
                      alt={it.name}
                      className="h-11 w-11 shrink-0 rounded-lg border border-neutral-100"
                    />
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[12.5px] font-semibold text-neutral-900">
                      {it.name}
                    </p>
                    <p className="text-[10.5px] text-neutral-500 tabular-nums">
                      {it.variantLabel} · ₹{it.unitPrice} × {it.quantity} ={' '}
                      <strong className="text-neutral-900">₹{it.lineTotal}</strong>
                    </p>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      onClick={() => updateQty(it.variantId, -1)}
                      className="flex h-8 w-8 items-center justify-center rounded-lg border border-neutral-200 bg-white hover:bg-neutral-100"
                      aria-label="Decrease quantity"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <span className="w-6 text-center text-[12.5px] font-bold tabular-nums">
                      {it.quantity}
                    </span>
                    <button
                      onClick={() => updateQty(it.variantId, 1)}
                      className="flex h-8 w-8 items-center justify-center rounded-lg border border-neutral-200 bg-white hover:bg-neutral-100"
                      aria-label="Increase quantity"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="shrink-0 border-t border-neutral-200 bg-neutral-50 p-3.5 space-y-2.5">
            <div className="flex gap-2">
              <input
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                placeholder="Customer mobile (optional)"
                className="flex-1 min-w-0 rounded-lg border border-neutral-200 bg-white px-2.5 py-1.5 text-[12px] outline-none focus:border-[var(--brand)]"
              />
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => setDiscountType((t) => (t === 'amt' ? 'pct' : 'amt'))}
                  className="rounded-lg border border-neutral-200 bg-white px-2 py-1.5 text-[11px] font-bold text-neutral-700"
                  title="Toggle ₹ / %"
                >
                  {discountType === 'amt' ? '₹' : '%'}
                </button>
                <input
                  type="number"
                  min={0}
                  value={discountValue}
                  onChange={(e) => setDiscountValue(e.target.value)}
                  placeholder="Disc"
                  className="w-16 rounded-lg border border-neutral-200 bg-white px-2 py-1.5 text-right text-[12px] font-semibold outline-none focus:border-[var(--brand)]"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-1.5">
              {[
                { id: 'UPI', icon: Smartphone },
                { id: 'Cash', icon: Banknote },
                { id: 'Card', icon: CreditCard },
              ].map((m) => {
                const Icon = m.icon;
                const active = paymentMethod === m.id;
                return (
                  <button
                    key={m.id}
                    onClick={() => setPaymentMethod(m.id as typeof paymentMethod)}
                    className={`flex items-center justify-center gap-1.5 rounded-lg border py-2 text-[12px] font-semibold transition-colors ${
                      active
                        ? 'border-[var(--brand)] bg-[var(--brand-soft)] text-[var(--brand)]'
                        : 'border-neutral-200 bg-white text-neutral-600 hover:bg-neutral-100'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    {m.id}
                  </button>
                );
              })}
            </div>

            {paymentMethod === 'Cash' && cart.length > 0 && (
              <div className="flex items-center justify-between gap-2 rounded-lg border border-neutral-200 bg-white px-2.5 py-1.5 text-[11.5px] tabular-nums">
                <input
                  type="number"
                  min={0}
                  value={cashReceived}
                  onChange={(e) => setCashReceived(e.target.value)}
                  placeholder={`Cash ₹${grandTotal}`}
                  className="w-24 rounded border border-neutral-200 px-2 py-0.5 font-mono font-bold outline-none focus:border-[var(--brand)]"
                />
                {cashShort ? (
                  <span className="flex items-center gap-1 font-bold text-rose-600">
                    <AlertCircle className="h-3.5 w-3.5" /> Short ₹{grandTotal - cashNum}
                  </span>
                ) : (
                  <span className="font-bold text-[var(--brand)]">Change ₹{changeDue}</span>
                )}
              </div>
            )}

            <div className="space-y-1 rounded-xl border border-neutral-200 bg-white px-3 py-2 text-[11.5px] tabular-nums text-neutral-600">
              <div className="flex justify-between">
                <span>Subtotal</span>
                <span>₹{subtotal}</span>
              </div>
              {discount > 0 && (
                <div className="flex justify-between font-medium text-[var(--brand)]">
                  <span>Discount</span>
                  <span>-₹{discount}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span>GST (CGST + SGST)</span>
                <span>₹{taxTotal}</span>
              </div>
              {rounding !== 0 && (
                <div className="flex justify-between text-neutral-400">
                  <span>Round Off</span>
                  <span>{rounding > 0 ? `+₹${rounding.toFixed(2)}` : `-₹${Math.abs(rounding).toFixed(2)}`}</span>
                </div>
              )}
              <div className="flex items-baseline justify-between border-t border-neutral-100 pt-1.5 text-[19px] font-extrabold text-neutral-900">
                <span className="text-[12.5px] font-bold text-neutral-600">Payable</span>
                <span>₹{grandTotal}</span>
              </div>
            </div>

            <div className="flex gap-2">
              <button
                disabled={cart.length === 0}
                onClick={() => {
                  holdPosBill(`Touch #${state.heldBills.length + 1}`, customerPhone, cart, discount);
                  clearCart();
                }}
                className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-neutral-200 bg-white text-neutral-700 hover:bg-neutral-100 disabled:opacity-40"
                title="Hold bill"
                aria-label="Hold bill"
              >
                <PauseCircle className="h-5 w-5" />
              </button>
              <button
                disabled={cart.length === 0 || cashShort}
                onClick={handleCharge}
                className="flex-1 rounded-xl bg-[var(--brand)] py-3 text-[14.5px] font-bold text-white hover:bg-[var(--brand-hover)] disabled:bg-neutral-300 disabled:text-neutral-500 active:scale-[0.99] transition-colors"
              >
                Charge ₹{grandTotal}
              </button>
            </div>
          </div>
        </aside>

        {/* Flush Held Bills Drawer */}
        {showHeld && (
          <div className="absolute inset-y-0 right-0 z-30 w-80 border-l border-neutral-200 bg-white p-4 shadow-2xl flex flex-col">
            <div className="mb-3 flex items-center justify-between shrink-0">
              <h4 className="text-[14px] font-bold text-neutral-900">Held Bills ({state.heldBills.length})</h4>
              <button onClick={() => setShowHeld(false)} className="rounded-md p-1 text-neutral-500 hover:bg-neutral-100">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="device-scroll flex-1 overflow-y-auto space-y-2.5">
              {state.heldBills.length === 0 ? (
                <p className="py-10 text-center text-[12px] text-neutral-500">No held bills.</p>
              ) : (
                state.heldBills.map((h) => (
                  <div key={h.id} className="rounded-xl border border-neutral-200 p-3 space-y-2">
                    <div className="flex items-center justify-between">
                      <p className="text-[12.5px] font-bold text-neutral-900">{h.label}</p>
                      <span className="text-[11px] text-neutral-500">
                        {h.items.reduce((s, i) => s + i.quantity, 0)} units
                      </span>
                    </div>
                    <button
                      onClick={() => {
                        const r = resumeHeldBill(h.id);
                        if (r) {
                          setCart(r.items);
                          setDiscountType('amt');
                          setDiscountValue(r.discount ? String(r.discount) : '');
                          setCustomerPhone(r.customerPhone);
                          setShowHeld(false);
                        }
                      }}
                      className="flex w-full items-center justify-center gap-1 rounded-lg bg-[var(--brand)] py-2 text-[12px] font-semibold text-white hover:bg-[var(--brand-hover)]"
                    >
                      <PlayCircle className="h-4 w-4" />
                      Resume Bill
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* Flush Recent Bills Drawer */}
        {showRecent && (
          <div className="absolute inset-y-0 right-0 z-30 w-[340px] border-l border-neutral-200 bg-white p-4 shadow-2xl flex flex-col">
            <div className="mb-3 flex items-center justify-between shrink-0">
              <h4 className="text-[14px] font-bold text-neutral-900 flex items-center gap-1.5">
                <ReceiptText className="h-4 w-4 text-[var(--brand)]" />
                Recent Bills
              </h4>
              <button
                onClick={() => setShowRecent(false)}
                className="rounded-md p-1 text-neutral-500 hover:bg-neutral-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="device-scroll flex-1 overflow-y-auto space-y-2.5">
              {state.posBills.length === 0 ? (
                <p className="py-10 text-center text-[12px] text-neutral-500">No bills yet.</p>
              ) : (
                state.posBills.slice(0, 15).map((b) => (
                  <div
                    key={b.id}
                    className="rounded-xl border border-neutral-200 bg-neutral-50/70 p-3 space-y-2"
                  >
                    <div className="flex items-start justify-between">
                      <div>
                        <p className="font-mono text-[12px] font-bold text-[var(--brand)]">
                          {b.invoiceNumber}
                        </p>
                        <p className="text-[11px] text-neutral-500">
                          {b.registerMode} · {b.paymentMethod}
                        </p>
                      </div>
                      <span className="text-[14px] font-extrabold text-neutral-900 tabular-nums">
                        ₹{b.grandTotal}
                      </span>
                    </div>
                    <button
                      onClick={() => setLastBill(b)}
                      className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-[var(--brand-border)] bg-white py-1.5 text-[12px] font-semibold text-[var(--brand)] hover:bg-[var(--brand-soft)]"
                    >
                      <Printer className="h-3.5 w-3.5" />
                      Reprint Receipt
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </div>

      {/* Multi-Pack Variant Picker Modal */}
      {variantPicker && (
        <div className="absolute inset-0 z-40 flex items-center justify-center bg-black/45 p-4 backdrop-blur-[2px]">
          <div className="w-full max-w-sm rounded-2xl border border-neutral-200 bg-white p-5 shadow-2xl space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <ProductPhoto
                  src={variantPicker.imageUrl}
                  crop={variantPicker.imageCrop}
                  alt={variantPicker.name}
                  className="h-11 w-11 rounded-lg shrink-0"
                />
                <div className="min-w-0">
                  <h4 className="truncate text-[14px] font-bold text-neutral-900">
                    {variantPicker.name}
                  </h4>
                  <p className="text-[11px] text-neutral-500">Select pack size to add</p>
                </div>
              </div>
              <button
                onClick={() => setVariantPicker(null)}
                className="rounded-lg p-1 text-neutral-400 hover:bg-neutral-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-2">
              {variantPicker.variants.map((v) => {
                const avail = availableStock(v);
                return (
                  <button
                    key={v.id}
                    disabled={avail === 0}
                    onClick={() => {
                      tapAddProduct(variantPicker, v);
                      setVariantPicker(null);
                    }}
                    className="flex w-full items-center justify-between rounded-xl border border-neutral-200 bg-neutral-50 px-3.5 py-2.5 text-left hover:border-[var(--brand)] hover:bg-[var(--brand-soft)] disabled:opacity-45 transition-colors"
                  >
                    <div>
                      <p className="text-[13px] font-bold text-neutral-900">{v.label}</p>
                      <p className="text-[11px] text-neutral-500 tabular-nums">
                        {avail} in stock · GST {v.taxRate}%
                      </p>
                    </div>
                    <div className="text-right tabular-nums">
                      <p className="text-[14px] font-extrabold text-[var(--brand)]">
                        ₹{v.sellingPrice}
                      </p>
                      {v.mrp > v.sellingPrice && (
                        <p className="text-[10.5px] text-neutral-400 line-through">₹{v.mrp}</p>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Shift Reconciliation Modal */}
      {showShiftModal && (
        <div className="absolute inset-0 z-40 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[2px]">
          <form
            onSubmit={confirmCloseShift}
            className="w-full max-w-md rounded-2xl bg-white p-5 shadow-2xl border border-neutral-200 space-y-4"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--brand-soft)] text-[var(--brand)]">
                  <Calculator className="h-4.5 w-4.5" />
                </span>
                <div>
                  <h3 className="font-display text-[16px] font-bold text-neutral-900">
                    Shift Cash Reconciliation
                  </h3>
                  <p className="text-[11px] text-neutral-500">
                    {state.shift.cashierName} · {state.shift.billsCount} bill(s)
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowShiftModal(false)}
                className="rounded-lg p-1 text-neutral-400 hover:bg-neutral-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="rounded-xl border border-neutral-200 bg-neutral-50 p-3.5 space-y-1.5 text-[12.5px] tabular-nums">
              <div className="flex justify-between text-neutral-600">
                <span>Opening Float + Cash Sales</span>
                <span className="font-semibold text-neutral-900">
                  ₹{state.shift.openingFloat} + ₹{state.shift.cashSales}
                </span>
              </div>
              <div className="flex justify-between text-neutral-500 text-[12px]">
                <span>UPI / Card</span>
                <span>
                  ₹{state.shift.upiSales} / ₹{state.shift.cardSales}
                </span>
              </div>
              <div className="flex justify-between border-t border-neutral-200 pt-2 text-[14px] font-extrabold text-neutral-900">
                <span>Expected Cash</span>
                <span>₹{expectedCash.toLocaleString('en-IN')}</span>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="block text-[12px] font-semibold text-neutral-700">
                Counted Drawer Cash (₹)
              </label>
              <input
                type="number"
                required
                min={0}
                value={countedCashInput}
                onChange={(e) => setCountedCashInput(e.target.value)}
                className="w-full rounded-xl border border-neutral-300 px-3.5 py-2.5 font-mono text-[16px] font-bold outline-none focus:border-[var(--brand)] focus:ring-2 focus:ring-[var(--brand-ring)]"
              />
              {hasCountInput && (
                <p
                  className={`rounded-lg px-3 py-1.5 text-[12px] font-bold tabular-nums ${
                    variance === 0
                      ? 'bg-[var(--brand-soft)] text-[var(--brand)]'
                      : variance > 0
                      ? 'bg-blue-50 text-blue-800'
                      : 'bg-rose-50 text-rose-800'
                  }`}
                >
                  {variance === 0
                    ? 'Exact Match (₹0)'
                    : variance > 0
                    ? `Overage: +₹${variance}`
                    : `Shortage: -₹${Math.abs(variance)}`}
                </p>
              )}
            </div>

            <div className="flex gap-2.5">
              <button
                type="button"
                onClick={() => setShowShiftModal(false)}
                className="flex-1 rounded-xl border border-neutral-300 bg-white py-2.5 text-[13px] font-semibold text-neutral-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="flex-1 rounded-xl bg-[var(--brand-dark)] py-2.5 text-[13px] font-bold text-white"
              >
                Close Shift
              </button>
            </div>
          </form>
        </div>
      )}

      {lastBill && <ThermalReceiptModal bill={lastBill} onClose={() => setLastBill(null)} />}
    </div>
  );
}
