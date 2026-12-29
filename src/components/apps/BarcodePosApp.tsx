import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Banknote,
  Barcode,
  Calculator,
  CheckCircle2,
  Clock,
  CreditCard,
  Keyboard,
  Minus,
  PauseCircle,
  PlayCircle,
  Plus,
  Printer,
  QrCode,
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

export function BarcodePosApp() {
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

  const scanRef = useRef<HTMLInputElement>(null);
  const [scanInput, setScanInput] = useState('');
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [cart, setCart] = useState<PosBillItem[]>([]);
  const [discountType, setDiscountType] = useState<'amt' | 'pct'>('amt');
  const [discountValue, setDiscountValue] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'Cash' | 'UPI' | 'Card'>('Cash');
  const [cashReceived, setCashReceived] = useState<string>('');
  const [cardLast4, setCardLast4] = useState('');
  const [lastBill, setLastBill] = useState<PosBill | null>(null);
  const [showHeld, setShowHeld] = useState(false);
  const [showRecent, setShowRecent] = useState(false);
  const [recentSearch, setRecentSearch] = useState('');
  const [showShiftModal, setShowShiftModal] = useState(false);
  const [countedCashInput, setCountedCashInput] = useState('');

  const cashiers = state.staff.filter(
    (s) => s.active && (s.role === 'Cashier' || s.role === 'Store Manager' || s.role === 'Owner / Admin')
  );
  const activeCashierObj = state.staff.find((s) => s.username === state.shift.cashierUsername);

  useEffect(() => {
    scanRef.current?.focus();
  }, []);

  const allEntries = useMemo(() => {
    return state.products.flatMap((product) =>
      product.variants.map((variant) => ({ product, variant }))
    );
  }, [state.products]);

  const scanSuggestions = useMemo(() => {
    const q = scanInput.trim().toLowerCase();
    if (!q) return allEntries.slice(0, 6);
    return allEntries
      .filter(
        ({ product, variant }) =>
          product.name.toLowerCase().includes(q) ||
          product.brand.toLowerCase().includes(q) ||
          variant.sku.toLowerCase().includes(q) ||
          variant.barcode.toLowerCase().includes(q)
      )
      .slice(0, 8);
  }, [allEntries, scanInput]);

  const recentBills = useMemo(() => {
    const q = recentSearch.trim().toLowerCase();
    return state.posBills
      .filter((b) => {
        if (!q) return true;
        return (
          b.invoiceNumber.toLowerCase().includes(q) ||
          (b.customerPhone ?? '').toLowerCase().includes(q) ||
          b.cashierName.toLowerCase().includes(q)
        );
      })
      .slice(0, 20);
  }, [state.posBills, recentSearch]);

  const addEntryToBill = useCallback(
    (product: Product, variant: ProductVariant) => {
      const avail = availableStock(variant);
      if (avail <= 0) {
        notify(`${product.name} is out of stock`, 'error');
        return;
      }
      setCart((prev) => {
        const existing = prev.find((i) => i.variantId === variant.id);
        if (existing) {
          if (existing.quantity + 1 > avail) {
            notify(`Only ${avail} unit(s) available in stock`, 'error');
            return prev;
          }
          return prev.map((i) =>
            i.variantId === variant.id
              ? {
                  ...i,
                  quantity: i.quantity + 1,
                  lineTotal: (i.quantity + 1) * i.unitPrice,
                }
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
    },
    [availableStock, notify]
  );

  const handleBarcodeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const code = scanInput.trim().toLowerCase();
    if (!code) return;
    const exact = allEntries.find(
      ({ variant }) =>
        variant.barcode.toLowerCase() === code || variant.sku.toLowerCase() === code
    );
    const hit =
      exact ??
      allEntries.find(({ product }) => product.name.toLowerCase().includes(code));
    if (hit) {
      addEntryToBill(hit.product, hit.variant);
      setScanInput('');
      setDropdownOpen(false);
    } else {
      notify(`No item matched "${scanInput}"`, 'error');
    }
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

  const mrpTotal = cart.reduce((s, i) => s + Math.max(i.mrp, i.unitPrice) * i.quantity, 0);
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
  const totalSavings = Math.max(0, mrpTotal - subtotal) + discount;

  const hasCashTyped = cashReceived.trim() !== '';
  const cashNum = Number(cashReceived) || 0;
  const effectiveCash = hasCashTyped ? cashNum : grandTotal;
  const cashShort = paymentMethod === 'Cash' && hasCashTyped && cashNum < grandTotal;
  const shortAmount = cashShort ? grandTotal - cashNum : 0;
  const changeDue = paymentMethod === 'Cash' && !cashShort ? Math.max(0, effectiveCash - grandTotal) : 0;

  const quickCashOptions = useMemo(() => {
    if (grandTotal <= 0) return [100, 200, 500, 2000];
    const presets = new Set<number>([grandTotal]);
    for (const step of [100, 200, 500, 1000, 2000]) {
      if (step >= grandTotal) presets.add(step);
    }
    const nextFiveHundred = Math.ceil(grandTotal / 500) * 500;
    presets.add(nextFiveHundred);
    return Array.from(presets).sort((a, b) => a - b).slice(0, 4);
  }, [grandTotal]);

  const expectedCash = state.shift.openingFloat + state.shift.cashSales;
  const countedCashNum = Number(countedCashInput);
  const hasCountInput = countedCashInput.trim() !== '' && !Number.isNaN(countedCashNum);
  const variance = hasCountInput ? countedCashNum - expectedCash : 0;

  const clearCurrentBill = useCallback(() => {
    setCart([]);
    setDiscountValue('');
    setCustomerPhone('');
    setCashReceived('');
    setCardLast4('');
    scanRef.current?.focus();
  }, []);

  const handleComplete = useCallback(() => {
    if (cart.length === 0) return;
    if (!state.shift.isOpen) {
      notify('Open a shift before completing bills', 'error');
      return;
    }
    if (cashShort) {
      notify(`Cash tendered is short by ₹${shortAmount}`, 'error');
      return;
    }
    const res = completePosBill({
      registerMode: 'Barcode POS',
      items: cart,
      discount,
      paymentMethod,
      customerPhone: customerPhone.trim() || undefined,
      cashReceived: paymentMethod === 'Cash' ? effectiveCash : undefined,
    });
    if (res.ok && res.bill) {
      setLastBill(res.bill);
      clearCurrentBill();
    }
  }, [
    cart,
    cashShort,
    clearCurrentBill,
    completePosBill,
    customerPhone,
    discount,
    effectiveCash,
    notify,
    paymentMethod,
    shortAmount,
    state.shift.isOpen,
  ]);

  const handleHold = useCallback(() => {
    if (cart.length === 0) return;
    holdPosBill(
      `Desk #${state.heldBills.length + 1} (${state.shift.cashierName.split(' ')[0]})`,
      customerPhone,
      cart,
      discount
    );
    clearCurrentBill();
  }, [cart, clearCurrentBill, customerPhone, discount, holdPosBill, state.heldBills.length, state.shift.cashierName]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'F2') {
        e.preventDefault();
        scanRef.current?.focus();
        scanRef.current?.select();
      } else if (e.key === 'F4') {
        e.preventDefault();
        if (cart.length > 0) handleHold();
      } else if (e.key === 'F8') {
        e.preventDefault();
        if (cart.length > 0 && !showShiftModal && !lastBill) handleComplete();
      } else if (e.key === 'Escape') {
        if (showShiftModal) {
          setShowShiftModal(false);
        } else if (showHeld || showRecent) {
          setShowHeld(false);
          setShowRecent(false);
        } else if (dropdownOpen) {
          setDropdownOpen(false);
        } else if (lastBill) {
          setLastBill(null);
        } else if (cart.length > 0) {
          clearCurrentBill();
          notify('Bill cleared', 'info');
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [cart.length, clearCurrentBill, dropdownOpen, handleComplete, handleHold, lastBill, notify, showHeld, showRecent, showShiftModal]);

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
      {/* Clean White Cashier Top Bar */}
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
              Barcode POS Billing
            </p>
            <p className="mt-0.5 text-[11px] text-neutral-500 truncate">
              Lane 01 · Live Store Stock · USB HID Ready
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
            {state.shift.isOpen ? `Shift Open · ${state.shift.billsCount}` : 'Open Shift'}
          </button>
        </div>
      </header>

      {/* Closed Shift Strip */}
      {!state.shift.isOpen && (
        <div className="flex shrink-0 items-center justify-between border-b border-amber-200 bg-amber-50 px-4 py-1.5 text-[11.5px] text-amber-900">
          <span className="font-medium">
            {state.shift.lastCountedCash !== undefined ? (
              <>
                Shift closed · Counted Cash{' '}
                <strong className="tabular-nums">
                  ₹{state.shift.lastCountedCash.toLocaleString('en-IN')}
                </strong>{' '}
                · Variance{' '}
                <strong
                  className={
                    (state.shift.lastVariance ?? 0) === 0
                      ? 'text-emerald-700'
                      : (state.shift.lastVariance ?? 0) > 0
                      ? 'text-blue-700'
                      : 'text-rose-700'
                  }
                >
                  {(state.shift.lastVariance ?? 0) >= 0 ? '+' : ''}₹{state.shift.lastVariance ?? 0}
                </strong>
              </>
            ) : (
              'Cash register shift is currently closed. Open a shift to generate invoices.'
            )}
          </span>
          <button
            onClick={() => toggleShift(2000)}
            className="font-bold underline hover:text-amber-950"
          >
            Start Shift (₹2,000 Float)
          </button>
        </div>
      )}

      {/* Main Relative Workspace (Drawers align flush inside) */}
      <div className="relative flex flex-1 min-h-0">
        {/* Left: Unified Scan Bar + Clean Billing Table */}
        <section className="flex flex-1 min-w-0 flex-col border-r border-neutral-200 bg-white">
          {/* Unified Scan / Search Bar */}
          <div className="border-b border-neutral-200 bg-neutral-50/70 p-3.5 space-y-2.5">
            <div className="relative">
              <form onSubmit={handleBarcodeSubmit} className="flex gap-2">
                <div className="relative flex-1">
                  <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--brand)]" />
                  <input
                    ref={scanRef}
                    value={scanInput}
                    onFocus={() => {
                      if (scanInput.trim().length > 0) setDropdownOpen(true);
                    }}
                    onBlur={() => setTimeout(() => setDropdownOpen(false), 160)}
                    onChange={(e) => {
                      const next = e.target.value;
                      setScanInput(next);
                      setDropdownOpen(next.trim().length > 0);
                    }}
                    placeholder="Scan barcode, type SKU, or search product name (F2)..."
                    className="w-full rounded-lg border border-neutral-300 bg-white py-2.5 pl-10 pr-9 text-[13px] text-neutral-900 outline-none focus:border-[var(--brand)] focus:ring-2 focus:ring-[var(--brand-ring)]"
                  />
                  {scanInput && (
                    <button
                      type="button"
                      onClick={() => {
                        setScanInput('');
                        setDropdownOpen(false);
                      }}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-700"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
                <button
                  type="submit"
                  className="rounded-lg bg-[var(--brand)] px-5 text-[13px] font-semibold text-white hover:bg-[var(--brand-hover)] whitespace-nowrap transition-colors"
                >
                  Add Item
                </button>
              </form>

              {dropdownOpen && scanInput.trim().length > 0 && scanSuggestions.length > 0 && (
                <div className="absolute left-0 right-0 top-[calc(100%+6px)] z-30 max-h-[280px] overflow-y-auto rounded-xl border border-neutral-200 bg-white shadow-xl divide-y divide-neutral-100 device-scroll">
                  {scanSuggestions.map(({ product, variant }) => {
                    const avail = availableStock(variant);
                    return (
                      <button
                        key={variant.id}
                        type="button"
                        onMouseDown={() => {
                          addEntryToBill(product, variant);
                          setScanInput('');
                          setDropdownOpen(false);
                        }}
                        className="flex w-full items-center gap-3 px-3.5 py-2 text-left hover:bg-neutral-50 transition-colors"
                      >
                        <ProductPhoto
                          src={product.imageUrl}
                          crop={product.imageCrop}
                          alt={product.name}
                          className="h-9 w-9 shrink-0 rounded-md border border-neutral-100"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-[12.5px] font-semibold text-neutral-900">
                            {product.name}{' '}
                            <span className="font-normal text-neutral-500">· {variant.label}</span>
                          </p>
                          <p className="font-mono text-[10.5px] text-neutral-500">
                            {variant.barcode} · {avail} in stock
                          </p>
                        </div>
                        <div className="text-right tabular-nums shrink-0">
                          <p className="text-[13px] font-bold text-neutral-900">
                            ₹{variant.sellingPrice}
                          </p>
                          {variant.mrp > variant.sellingPrice && (
                            <p className="text-[10px] text-neutral-400 line-through">
                              ₹{variant.mrp}
                            </p>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Quiet Quick-Add Strip & Shortcut Guide */}
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-1.5 overflow-x-auto device-scroll-hide min-w-0">
                <span className="shrink-0 text-[11px] font-medium text-neutral-500 mr-0.5">
                  Fast items:
                </span>
                {allEntries.slice(0, 5).map(({ product, variant }) => (
                  <button
                    key={variant.id}
                    type="button"
                    onClick={() => addEntryToBill(product, variant)}
                    className="flex shrink-0 items-center gap-1.5 rounded-md border border-neutral-200 bg-white px-2 py-1 text-[11px] text-neutral-700 hover:border-[var(--brand)] hover:text-[var(--brand)] transition-colors"
                  >
                    <span className="truncate max-w-[100px] font-medium">{product.name}</span>
                    <span className="font-bold tabular-nums text-neutral-900">
                      ₹{variant.sellingPrice}
                    </span>
                  </button>
                ))}
              </div>
              <div className="hidden xl:flex shrink-0 items-center gap-2.5 text-[10.5px] text-neutral-500 font-mono">
                <Keyboard className="h-3.5 w-3.5 text-neutral-400" />
                <span><kbd className="rounded bg-neutral-200/80 px-1 py-0.5 text-neutral-700">F2</kbd> Scan</span>
                <span><kbd className="rounded bg-neutral-200/80 px-1 py-0.5 text-neutral-700">F4</kbd> Hold</span>
                <span><kbd className="rounded bg-neutral-200/80 px-1 py-0.5 text-neutral-700">F8</kbd> Pay</span>
              </div>
            </div>
          </div>

          {/* Crisp Invoice Line Items Table */}
          <div className="device-scroll flex-1 min-h-0 overflow-y-auto">
            {cart.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center p-8 text-center">
                <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-[var(--brand-soft)] text-[var(--brand)]">
                  <Barcode className="h-6 w-6" />
                </span>
                <p className="mt-3 text-[14.5px] font-bold text-neutral-900">
                  Ready to bill walk-in customer
                </p>
                <p className="mt-1 max-w-sm text-[12px] text-neutral-500">
                  Scan a barcode, search any product above, or click a fast item to add lines to this invoice.
                </p>
              </div>
            ) : (
              <table className="w-full text-left border-collapse">
                <thead className="sticky top-0 z-10 border-b border-neutral-200 bg-neutral-50 text-[11px] font-semibold text-neutral-500">
                  <tr>
                    <th className="py-2.5 pl-4 w-10">#</th>
                    <th className="py-2.5">Product &amp; Barcode</th>
                    <th className="py-2.5 text-right w-20">MRP</th>
                    <th className="py-2.5 text-right w-20">Rate</th>
                    <th className="py-2.5 text-center w-28">Qty</th>
                    <th className="py-2.5 text-right w-16">GST</th>
                    <th className="py-2.5 pr-2 text-right w-24">Amount</th>
                    <th className="py-2.5 pr-3 w-10" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100 text-[12.5px]">
                  {cart.map((item, idx) => {
                    const lineSave = Math.max(0, (item.mrp - item.unitPrice) * item.quantity);
                    return (
                      <tr key={item.variantId} className="hover:bg-neutral-50/70">
                        <td className="py-2.5 pl-4 text-neutral-400 tabular-nums">{idx + 1}</td>
                        <td className="py-2.5 pr-2">
                          <div className="flex items-center gap-2.5 min-w-0">
                            {item.imageUrl && (
                              <ProductPhoto
                                src={item.imageUrl}
                                crop={item.imageCrop}
                                alt={item.name}
                                className="h-9 w-9 shrink-0 rounded-md border border-neutral-100"
                              />
                            )}
                            <div className="min-w-0">
                              <p className="truncate font-semibold text-neutral-900">
                                {item.name}{' '}
                                <span className="font-normal text-neutral-500">
                                  · {item.variantLabel}
                                </span>
                              </p>
                              <p className="font-mono text-[10.5px] text-neutral-400">
                                {item.barcode}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="py-2.5 text-right tabular-nums text-neutral-400">
                          {item.mrp > item.unitPrice ? (
                            <span className="line-through">₹{item.mrp}</span>
                          ) : (
                            <span>₹{item.mrp}</span>
                          )}
                        </td>
                        <td className="py-2.5 text-right tabular-nums font-medium text-neutral-800">
                          ₹{item.unitPrice}
                        </td>
                        <td className="py-2.5">
                          <div className="mx-auto flex w-fit items-center gap-0.5 rounded-lg border border-neutral-200 bg-white p-0.5">
                            <button
                              type="button"
                              onClick={() => updateQty(item.variantId, -1)}
                              className="flex h-6 w-6 items-center justify-center rounded hover:bg-neutral-100"
                              aria-label="Decrease quantity"
                            >
                              <Minus className="h-3 w-3" />
                            </button>
                            <span className="w-7 text-center font-bold tabular-nums text-[12px]">
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() => updateQty(item.variantId, 1)}
                              className="flex h-6 w-6 items-center justify-center rounded hover:bg-neutral-100"
                              aria-label="Increase quantity"
                            >
                              <Plus className="h-3 w-3" />
                            </button>
                          </div>
                        </td>
                        <td className="py-2.5 text-right text-[11.5px] text-neutral-500 tabular-nums">
                          {item.taxRate}%
                        </td>
                        <td className="py-2.5 pr-2 text-right tabular-nums">
                          <p className="font-bold text-neutral-900">₹{item.lineTotal}</p>
                          {lineSave > 0 && (
                            <p className="text-[10px] font-medium text-[var(--brand)]">
                              Save ₹{lineSave}
                            </p>
                          )}
                        </td>
                        <td className="py-2.5 pr-3 text-right">
                          <button
                            type="button"
                            onClick={() => updateQty(item.variantId, -item.quantity)}
                            className="rounded p-1 text-neutral-400 hover:bg-rose-50 hover:text-rose-600"
                            aria-label="Remove item"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>

          {/* Quiet Summary Strip */}
          <div className="flex shrink-0 items-center justify-between border-t border-neutral-200 bg-neutral-50 px-4 py-2 text-[11.5px] text-neutral-600 tabular-nums">
            <div className="flex items-center gap-4">
              <span>Items: <strong className="text-neutral-900">{cart.length}</strong></span>
              <span>Units: <strong className="text-neutral-900">{totalUnits}</strong></span>
              {totalSavings > 0 && (
                <span className="font-semibold text-[var(--brand)]">
                  Customer Saves: ₹{totalSavings}
                </span>
              )}
            </div>
            <span className="text-neutral-400">
              Shift Sales: ₹{(state.shift.cashSales + state.shift.upiSales + state.shift.cardSales).toLocaleString('en-IN')} · Drawer: ₹{expectedCash.toLocaleString('en-IN')}
            </span>
          </div>
        </section>

        {/* Right: Pinned Checkout & Totals Panel */}
        <aside className="flex w-[344px] shrink-0 flex-col bg-neutral-50">
          {/* Middle section: compact spacing so everything fits at 720px height */}
          <div className="device-scroll flex-1 min-h-0 overflow-y-auto p-3 space-y-2.5">
            <div>
              <label className="block text-[11px] font-semibold text-neutral-500 mb-1">
                Customer Mobile (optional)
              </label>
              <input
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                placeholder="+91 98400 XXXXX"
                className="w-full rounded-lg border border-neutral-200 bg-white px-3 py-1.5 text-[12.5px] outline-none focus:border-[var(--brand)]"
              />
            </div>

            {/* Bill Breakdown */}
            <div className="rounded-xl border border-neutral-200 bg-white p-3 space-y-1.5 text-[12px] tabular-nums">
              <div className="flex justify-between text-neutral-500">
                <span>MRP Total</span>
                <span className={mrpTotal > subtotal ? 'line-through' : ''}>₹{mrpTotal}</span>
              </div>
              <div className="flex justify-between text-neutral-800">
                <span>Subtotal ({totalUnits} units)</span>
                <span className="font-semibold">₹{subtotal}</span>
              </div>
              <div className="flex items-center justify-between gap-2 text-neutral-700">
                <span>Discount</span>
                <div className="flex items-center gap-1">
                  <div className="flex overflow-hidden rounded-md border border-neutral-200 bg-neutral-50 text-[10.5px] font-semibold">
                    <button
                      type="button"
                      onClick={() => setDiscountType('amt')}
                      className={`px-1.5 py-0.5 ${discountType === 'amt' ? 'bg-white text-neutral-900 shadow-2xs' : 'text-neutral-500'}`}
                    >
                      ₹
                    </button>
                    <button
                      type="button"
                      onClick={() => setDiscountType('pct')}
                      className={`px-1.5 py-0.5 ${discountType === 'pct' ? 'bg-white text-neutral-900 shadow-2xs' : 'text-neutral-500'}`}
                    >
                      %
                    </button>
                  </div>
                  <input
                    type="number"
                    min={0}
                    max={discountType === 'pct' ? 100 : subtotal}
                    value={discountValue}
                    onChange={(e) => setDiscountValue(e.target.value)}
                    placeholder="0"
                    className="w-16 rounded-md border border-neutral-200 px-2 py-0.5 text-right text-[12px] font-semibold outline-none focus:border-[var(--brand)]"
                  />
                </div>
              </div>
              {discount > 0 && (
                <div className="flex justify-between text-[11px] font-medium text-[var(--brand)]">
                  <span>Discount Applied</span>
                  <span>-₹{discount}</span>
                </div>
              )}
              <div className="flex justify-between text-neutral-500 text-[11.5px]">
                <span>CGST + SGST</span>
                <span>₹{taxTotal}</span>
              </div>
              {rounding !== 0 && (
                <div className="flex justify-between text-neutral-400 text-[11px]">
                  <span>Round Off</span>
                  <span>{rounding > 0 ? `+₹${rounding.toFixed(2)}` : `-₹${Math.abs(rounding).toFixed(2)}`}</span>
                </div>
              )}
              <div className="flex items-baseline justify-between border-t border-neutral-200 pt-2">
                <span className="text-[12.5px] font-bold text-neutral-700">Net Payable</span>
                <span className="text-[22px] font-extrabold leading-none text-neutral-900">
                  ₹{grandTotal}
                </span>
              </div>
            </div>

            {/* Payment Mode Selector */}
            <div className="space-y-1.5">
              <p className="text-[11px] font-semibold text-neutral-500">Payment Mode</p>
              <div className="grid grid-cols-3 gap-1.5">
                {[
                  { id: 'Cash', icon: Banknote },
                  { id: 'UPI', icon: Smartphone },
                  { id: 'Card', icon: CreditCard },
                ].map((m) => {
                  const Icon = m.icon;
                  const active = paymentMethod === m.id;
                  return (
                    <button
                      type="button"
                      key={m.id}
                      onClick={() => setPaymentMethod(m.id as typeof paymentMethod)}
                      className={`flex flex-col items-center justify-center rounded-xl border py-2 text-[11.5px] font-semibold transition-colors ${
                        active
                          ? 'border-[var(--brand)] bg-[var(--brand-soft)] text-[var(--brand)]'
                          : 'border-neutral-200 bg-white text-neutral-600 hover:bg-neutral-100'
                      }`}
                    >
                      <Icon className="h-4 w-4 mb-0.5" />
                      {m.id}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Mode-Specific Payment Panel */}
            {paymentMethod === 'Cash' && (
              <div className="space-y-2 rounded-xl border border-neutral-200 bg-white p-2.5">
                <div className="flex items-center justify-between text-[12px]">
                  <span className="font-semibold text-neutral-700">Cash Tendered</span>
                  <input
                    type="number"
                    min={0}
                    value={cashReceived}
                    onChange={(e) => setCashReceived(e.target.value)}
                    placeholder={`${grandTotal}`}
                    className={`w-24 rounded-md border px-2 py-1 text-right font-mono text-[12.5px] font-bold outline-none ${
                      cashShort
                        ? 'border-rose-400 text-rose-700 focus:border-rose-500'
                        : 'border-neutral-200 text-neutral-900 focus:border-[var(--brand)]'
                    }`}
                  />
                </div>
                <div className="grid grid-cols-4 gap-1.5">
                  {quickCashOptions.map((amt) => (
                    <button
                      type="button"
                      key={amt}
                      onClick={() => setCashReceived(String(amt))}
                      className={`rounded-md py-1 text-[10.5px] font-semibold tabular-nums transition-colors ${
                        Number(cashReceived) === amt
                          ? 'bg-[var(--brand)] text-white'
                          : 'bg-neutral-100 text-neutral-800 hover:bg-neutral-200'
                      }`}
                    >
                      {amt === grandTotal ? 'Exact' : `₹${amt}`}
                    </button>
                  ))}
                </div>
                {cashShort ? (
                  <div className="flex items-center justify-between rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-[11.5px] font-bold text-rose-700 tabular-nums">
                    <span className="flex items-center gap-1">
                      <AlertCircle className="h-3.5 w-3.5" /> Short Cash
                    </span>
                    <span>₹{shortAmount}</span>
                  </div>
                ) : (
                  <div className="flex items-center justify-between rounded-lg bg-[var(--brand-soft)] px-2.5 py-1 text-[11.5px] font-bold text-[var(--brand)] tabular-nums">
                    <span>Change Due</span>
                    <span>₹{changeDue}</span>
                  </div>
                )}
              </div>
            )}

            {paymentMethod === 'UPI' && (
              <div className="flex items-center gap-3 rounded-xl border border-neutral-200 bg-white p-2.5">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[var(--brand-soft)] text-[var(--brand)]">
                  <QrCode className="h-5 w-5" />
                </span>
                <div className="min-w-0 text-[11.5px]">
                  <p className="font-bold text-neutral-900">Collect ₹{grandTotal} via UPI</p>
                  <p className="text-neutral-500">GPay · PhonePe · Paytm QR</p>
                </div>
              </div>
            )}

            {paymentMethod === 'Card' && (
              <div className="rounded-xl border border-neutral-200 bg-white p-2.5 space-y-1">
                <div className="flex items-center justify-between text-[11.5px]">
                  <span className="font-semibold text-neutral-700">Card Last 4 / Ref (optional)</span>
                  <CheckCircle2 className="h-3.5 w-3.5 text-[var(--brand)]" />
                </div>
                <input
                  maxLength={12}
                  value={cardLast4}
                  onChange={(e) => setCardLast4(e.target.value)}
                  placeholder="e.g. 4242 / POS Auth Code"
                  className="w-full rounded-md border border-neutral-200 px-2.5 py-1 font-mono text-[12px] outline-none focus:border-[var(--brand)]"
                />
              </div>
            )}
          </div>

          {/* Pinned Pay Footer */}
          <div className="shrink-0 border-t border-neutral-200 bg-white p-3 space-y-1.5">
            <button
              disabled={cart.length === 0 || cashShort}
              onClick={handleComplete}
              className="w-full rounded-xl bg-[var(--brand)] py-2.5 text-[13.5px] font-bold text-white hover:bg-[var(--brand-hover)] disabled:bg-neutral-300 disabled:text-neutral-500 transition-colors"
            >
              Complete Bill &amp; Print · ₹{grandTotal}
            </button>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                disabled={cart.length === 0}
                onClick={handleHold}
                className="flex items-center justify-center gap-1 rounded-lg border border-neutral-200 bg-white py-1.5 text-[11.5px] font-semibold text-neutral-700 hover:bg-neutral-50 disabled:opacity-40"
              >
                <PauseCircle className="h-3.5 w-3.5" />
                Hold (F4)
              </button>
              <button
                type="button"
                disabled={cart.length === 0}
                onClick={clearCurrentBill}
                className="rounded-lg border border-rose-200 bg-rose-50 py-1.5 text-[11.5px] font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-40"
              >
                Clear (Esc)
              </button>
            </div>
          </div>
        </aside>

        {/* Held Bills Drawer (flush inside relative workspace) */}
        {showHeld && (
          <div className="absolute inset-y-0 right-0 z-30 w-80 border-l border-neutral-200 bg-white p-4 shadow-2xl flex flex-col">
            <div className="mb-3 flex items-center justify-between shrink-0">
              <h4 className="text-[14px] font-bold text-neutral-900">Held Bills ({state.heldBills.length})</h4>
              <button
                onClick={() => setShowHeld(false)}
                className="rounded-md p-1 text-neutral-500 hover:bg-neutral-100"
                aria-label="Close held bills"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="device-scroll flex-1 overflow-y-auto space-y-2.5">
              {state.heldBills.length === 0 ? (
                <p className="text-[12px] text-neutral-500 py-10 text-center">No held bills.</p>
              ) : (
                state.heldBills.map((h) => (
                  <div key={h.id} className="rounded-xl border border-neutral-200 p-3 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[12.5px] font-bold text-neutral-900">{h.label}</span>
                      <span className="text-[11px] text-neutral-500">
                        {h.items.reduce((s, i) => s + i.quantity, 0)} units
                      </span>
                    </div>
                    <button
                      onClick={() => {
                        const restored = resumeHeldBill(h.id);
                        if (restored) {
                          setCart(restored.items);
                          setDiscountType('amt');
                          setDiscountValue(restored.discount ? String(restored.discount) : '');
                          setCustomerPhone(restored.customerPhone);
                          setShowHeld(false);
                        }
                      }}
                      className="flex w-full items-center justify-center gap-1 rounded-lg bg-[var(--brand)] py-1.5 text-[12px] font-semibold text-white hover:bg-[var(--brand-hover)]"
                    >
                      <PlayCircle className="h-3.5 w-3.5" />
                      Resume Bill
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* Recent Bills Drawer (Reprint Thermal Receipt) */}
        {showRecent && (
          <div className="absolute inset-y-0 right-0 z-30 w-[348px] border-l border-neutral-200 bg-white p-4 shadow-2xl flex flex-col">
            <div className="mb-3 flex items-center justify-between shrink-0">
              <h4 className="text-[14px] font-bold text-neutral-900 flex items-center gap-1.5">
                <ReceiptText className="h-4 w-4 text-[var(--brand)]" />
                Recent Bills &amp; Reprint
              </h4>
              <button
                onClick={() => setShowRecent(false)}
                className="rounded-md p-1 text-neutral-500 hover:bg-neutral-100"
                aria-label="Close recent bills"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="relative mb-3 shrink-0">
              <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-neutral-400" />
              <input
                value={recentSearch}
                onChange={(e) => setRecentSearch(e.target.value)}
                placeholder="Invoice #, phone, or cashier..."
                className="w-full rounded-lg border border-neutral-200 bg-neutral-50 py-1.5 pl-8 pr-3 text-[12px] outline-none focus:border-[var(--brand)]"
              />
            </div>
            <div className="device-scroll flex-1 overflow-y-auto space-y-2.5">
              {recentBills.length === 0 ? (
                <p className="py-10 text-center text-[12px] text-neutral-500">No matching bills.</p>
              ) : (
                recentBills.map((b) => (
                  <div
                    key={b.id}
                    className="rounded-xl border border-neutral-200 bg-neutral-50/70 p-3 space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-mono text-[12px] font-bold text-[var(--brand)]">
                          {b.invoiceNumber}
                        </p>
                        <p className="text-[11px] text-neutral-500">
                          {b.registerMode} · {b.paymentMethod}
                        </p>
                      </div>
                      <p className="text-[14px] font-extrabold text-neutral-900 tabular-nums">
                        ₹{b.grandTotal}
                      </p>
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-neutral-500">
                      <span>{b.items.reduce((s, it) => s + it.quantity, 0)} unit(s) · {b.cashierName}</span>
                      {b.customerPhone && <span className="font-mono">{b.customerPhone}</span>}
                    </div>
                    <button
                      onClick={() => setLastBill(b)}
                      className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-[var(--brand-border)] bg-white py-1.5 text-[12px] font-semibold text-[var(--brand)] hover:bg-[var(--brand-soft)]"
                    >
                      <Printer className="h-3.5 w-3.5" />
                      Reprint Thermal Receipt
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </div>

      {/* Shift Close & Cash Reconciliation Modal */}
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
                    Shift Close &amp; Reconciliation
                  </h3>
                  <p className="text-[11px] text-neutral-500">
                    Cashier: {state.shift.cashierName} · {state.shift.billsCount} bill(s) completed
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowShiftModal(false)}
                className="rounded-lg p-1 text-neutral-400 hover:bg-neutral-100 hover:text-neutral-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="rounded-xl border border-neutral-200 bg-neutral-50 p-3.5 space-y-2 text-[12.5px] tabular-nums">
              <div className="flex justify-between text-neutral-600">
                <span>Opening Cash Float</span>
                <span className="font-semibold text-neutral-900">
                  ₹{state.shift.openingFloat.toLocaleString('en-IN')}
                </span>
              </div>
              <div className="flex justify-between text-neutral-600">
                <span>Cash Sales</span>
                <span className="font-semibold text-neutral-900">
                  ₹{state.shift.cashSales.toLocaleString('en-IN')}
                </span>
              </div>
              <div className="flex justify-between text-neutral-500 text-[12px]">
                <span>UPI Sales (Non-drawer)</span>
                <span>₹{state.shift.upiSales.toLocaleString('en-IN')}</span>
              </div>
              <div className="flex justify-between text-neutral-500 text-[12px]">
                <span>Card Sales (Non-drawer)</span>
                <span>₹{state.shift.cardSales.toLocaleString('en-IN')}</span>
              </div>
              <div className="flex justify-between border-t border-neutral-200 pt-2 text-[14px] font-extrabold text-neutral-900">
                <span>Expected Cash in Drawer</span>
                <span>₹{expectedCash.toLocaleString('en-IN')}</span>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="block text-[12px] font-semibold text-neutral-700">
                Actual Counted Cash (₹)
              </label>
              <input
                type="number"
                required
                min={0}
                value={countedCashInput}
                onChange={(e) => setCountedCashInput(e.target.value)}
                placeholder={String(expectedCash)}
                className="w-full rounded-xl border border-neutral-300 px-3.5 py-2.5 font-mono text-[16px] font-bold text-neutral-900 outline-none focus:border-[var(--brand)] focus:ring-2 focus:ring-[var(--brand-ring)]"
              />
              {hasCountInput && (
                <div
                  className={`flex items-center justify-between rounded-lg px-3 py-2 text-[12px] font-bold tabular-nums ${
                    variance === 0
                      ? 'bg-[var(--brand-soft)] text-[var(--brand)] border border-[var(--brand-border)]'
                      : variance > 0
                      ? 'bg-blue-50 text-blue-800 border border-blue-200'
                      : 'bg-rose-50 text-rose-800 border border-rose-200'
                  }`}
                >
                  <span>
                    {variance === 0
                      ? 'Drawer Balanced — Exact Match'
                      : variance > 0
                      ? 'Cash Overage'
                      : 'Cash Shortage'}
                  </span>
                  <span>
                    {variance > 0 ? `+₹${variance}` : variance < 0 ? `-₹${Math.abs(variance)}` : '₹0'}
                  </span>
                </div>
              )}
            </div>

            <div className="flex gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setShowShiftModal(false)}
                className="flex-1 rounded-xl border border-neutral-300 bg-white py-2.5 text-[13px] font-semibold text-neutral-700 hover:bg-neutral-50"
              >
                Keep Open
              </button>
              <button
                type="submit"
                className="flex-1 rounded-xl bg-[var(--brand-dark)] py-2.5 text-[13px] font-bold text-white hover:opacity-95"
              >
                Close Shift &amp; Log
              </button>
            </div>
          </form>
        </div>
      )}

      {lastBill && <ThermalReceiptModal bill={lastBill} onClose={() => setLastBill(null)} />}
    </div>
  );
}
