import { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Boxes,
  CheckCircle2,
  ClipboardList,
  Download,
  Edit3,
  Eye,
  EyeOff,
  FolderKanban,
  History,
  KeyRound,
  Layers,
  LayoutDashboard,
  PackagePlus,
  Plus,
  Printer,
  Receipt,
  Search,
  ShieldCheck,
  Trash2,
  Truck,
  UserPlus,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { useStore } from '../../store/StoreContext';
import { IMG, SUPERMART_LOGO_URL } from '../../data/seedData';
import {
  Category,
  DeliveryPartner,
  ImageCrop,
  Order,
  PosBill,
  Product,
  ProductVariant,
  StaffMember,
  StockMovementType,
} from '../../types/supermart';
import { ProductPhoto } from '../ui/ProductPhoto';
import { ImagePickerField } from '../ui/ImagePickerField';
import { ThermalReceiptModal } from './ThermalReceiptModal';

type AdminTab =
  | 'overview'
  | 'orders'
  | 'products'
  | 'categories'
  | 'stock'
  | 'customers'
  | 'pos-log'
  | 'delivery'
  | 'staff';

const NAV_ITEMS: { id: AdminTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'overview', label: 'Analytics Overview', icon: LayoutDashboard },
  { id: 'orders', label: 'Online Orders', icon: ClipboardList },
  { id: 'products', label: 'Products & Variants', icon: PackagePlus },
  { id: 'categories', label: 'Categories', icon: FolderKanban },
  { id: 'stock', label: 'Stock Management', icon: Boxes },
  { id: 'customers', label: 'Customers (CRM)', icon: Users },
  { id: 'pos-log', label: 'POS Billing Log', icon: Receipt },
  { id: 'delivery', label: 'Delivery Logins', icon: Truck },
  { id: 'staff', label: 'Staff & Audit', icon: ShieldCheck },
];

const PIE_COLORS = ['#145339', '#34d399', '#f59e0b', '#0ea5e9', '#64748b'];

function exportCsv(filename: string, rows: (string | number)[][]) {
  const csv = rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function ShopAdminApp() {
  const {
    state,
    updateOrderStatus,
    assignDeliveryPartner,
    cancelOrder,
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
    addDeliveryPartner,
    togglePartnerActive,
    recordCodHandover,
    settlePartnerCommission,
    addStaffMember,
    availableStock,
    notify,
  } = useStore();

  const [tab, setTab] = useState<AdminTab>('overview');
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('all');
  const [stockFilter, setStockFilter] = useState<'all' | 'low' | 'expiring'>('all');
  const [orderFilter, setOrderFilter] = useState('all');
  const [posModeFilter, setPosModeFilter] = useState<'all' | 'Barcode POS' | 'Touch POS'>('all');
  const [revealedIds, setRevealedIds] = useState<Record<string, boolean>>({});
  const [reprintBill, setReprintBill] = useState<PosBill | null>(null);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);

  // Product modal
  const [productModalOpen, setProductModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [pName, setPName] = useState('');
  const [pBrand, setPBrand] = useState('');
  const [pCat, setPCat] = useState(state.categories[0]?.id ?? 'cat-staples');
  const [pDesc, setPDesc] = useState('');
  const [pImage, setPImage] = useState<string>(IMG.rice);
  const [pCrop, setPCrop] = useState<ImageCrop | undefined>(undefined);
  const [pVariant, setPVariant] = useState('1 kg');
  const [pSku, setPSku] = useState('');
  const [pBarcode, setPBarcode] = useState('');
  const [pMrp, setPMrp] = useState(120);
  const [pPrice, setPPrice] = useState(100);
  const [pCost, setPCost] = useState(78);
  const [pTax, setPTax] = useState(5);
  const [pStock, setPStock] = useState(25);
  const [pExpiry, setPExpiry] = useState('');
  const [pBest, setPBest] = useState(true);

  // Variant Manager Modal
  const [variantProduct, setVariantProduct] = useState<Product | null>(null);
  const [nvLabel, setNvLabel] = useState('');
  const [nvMrp, setNvMrp] = useState(100);
  const [nvPrice, setNvPrice] = useState(89);
  const [nvStock, setNvStock] = useState(15);

  // Category modal
  const [catModalOpen, setCatModalOpen] = useState(false);
  const [editingCat, setEditingCat] = useState<Category | null>(null);
  const [cName, setCName] = useState('');
  const [cShort, setCShort] = useState('');
  const [cImage, setCImage] = useState<string>(IMG.tomato);
  const [cDesc, setCDesc] = useState('');

  // Stock adjustment modal
  const [stockTarget, setStockTarget] = useState<{ product: Product; variant: ProductVariant } | null>(null);
  const [adjType, setAdjType] = useState<StockMovementType>('Purchase');
  const [adjQty, setAdjQty] = useState(10);
  const [adjReason, setAdjReason] = useState('New supplier batch received');

  // Delivery partner modal & history drawer
  const [partnerModalOpen, setPartnerModalOpen] = useState(false);
  const [dName, setDName] = useState('');
  const [dPhone, setDPhone] = useState('');
  const [dUser, setDUser] = useState('');
  const [dPass, setDPass] = useState('');
  const [dVehicle, setDVehicle] = useState('EV Scooter');
  const [dVNum, setDVNum] = useState('TN 09 EV ');
  const [dError, setDError] = useState('');
  const [historyPartner, setHistoryPartner] = useState<DeliveryPartner | null>(null);

  // Staff modal
  const [staffModalOpen, setStaffModalOpen] = useState(false);
  const [sName, setSName] = useState('');
  const [sPhone, setSPhone] = useState('');
  const [sUser, setSUser] = useState('');
  const [sPass, setSPass] = useState('');
  const [sRole, setSRole] = useState<StaffMember['role']>('Cashier');
  const [sPerm, setSPerm] = useState('POS Billing, Receipt Print');
  const [sError, setSError] = useState('');

  // Computed Metrics & Market Valuation
  const onlineRevenue = state.orders.filter((o) => o.status !== 'Cancelled').reduce((s, o) => s + o.grandTotal, 0);
  const posRevenue = state.posBills.reduce((s, b) => s + b.grandTotal, 0);
  const openOrders = state.orders.filter((o) => o.status !== 'Delivered' && o.status !== 'Cancelled').length;
  const codOutstanding = state.partners.reduce((s, p) => s + p.codOutstanding, 0);

  const allVariants = useMemo(
    () => state.products.flatMap((p) => p.variants.map((v) => ({ product: p, variant: v }))),
    [state.products]
  );

  const inventoryValuation = useMemo(() => {
    let costValue = 0;
    let sellingValue = 0;
    let mrpValue = 0;
    let totalUnits = 0;
    allVariants.forEach(({ variant }) => {
      totalUnits += variant.onHand;
      costValue += variant.onHand * (variant.costPrice ?? Math.round(variant.sellingPrice * 0.75));
      sellingValue += variant.onHand * variant.sellingPrice;
      mrpValue += variant.onHand * variant.mrp;
    });
    return { costValue, sellingValue, mrpValue, totalUnits, margin: sellingValue - costValue };
  }, [allVariants]);

  const isExpiringSoon = (expiryDate?: string) => {
    if (!expiryDate) return false;
    const diffDays = (new Date(expiryDate).getTime() - Date.now()) / 86_400_000;
    return diffDays <= 7;
  };

  const lowStockRows = allVariants.filter(({ variant }) => availableStock(variant) <= variant.reorderLevel);
  const expiringRows = allVariants.filter(({ variant }) => isExpiringSoon(variant.expiryDate));

  const categoryChartData = useMemo(() => {
    return state.categories.map((cat) => {
      const catProds = state.products.filter((p) => p.categoryId === cat.id);
      const stockVal = catProds.reduce(
        (s, p) => s + p.variants.reduce((vs, v) => vs + v.onHand * v.sellingPrice, 0),
        0
      );
      return { name: cat.shortName, value: Math.round(stockVal / 1000), products: catProds.length };
    });
  }, [state.categories, state.products]);

  const paymentSplitData = useMemo(() => {
    const map = new Map<string, number>();
    state.orders.filter((o) => o.status !== 'Cancelled').forEach((o) => {
      map.set(o.paymentMethod, (map.get(o.paymentMethod) ?? 0) + o.grandTotal);
    });
    state.posBills.forEach((b) => {
      map.set(b.paymentMethod, (map.get(b.paymentMethod) ?? 0) + b.grandTotal);
    });
    return Array.from(map.entries()).map(([name, value]) => ({ name, value }));
  }, [state.orders, state.posBills]);

  const cashierSummary = useMemo(() => {
    const map = new Map<string, { name: string; username: string; bills: number; total: number; cash: number; upi: number; card: number }>();
    state.posBills.forEach((b) => {
      const key = b.cashierUsername || b.cashierName;
      const cur = map.get(key) ?? { name: b.cashierName, username: b.cashierUsername || '—', bills: 0, total: 0, cash: 0, upi: 0, card: 0 };
      cur.bills += 1;
      cur.total += b.grandTotal;
      if (b.paymentMethod === 'Cash') cur.cash += b.grandTotal;
      if (b.paymentMethod === 'UPI') cur.upi += b.grandTotal;
      if (b.paymentMethod === 'Card') cur.card += b.grandTotal;
      map.set(key, cur);
    });
    return Array.from(map.values()).sort((a, b) => b.total - a.total);
  }, [state.posBills]);

  const toggleReveal = (id: string) => setRevealedIds((prev) => ({ ...prev, [id]: !prev[id] }));

  const openAddProduct = () => {
    setEditingProduct(null);
    setPName('');
    setPBrand('');
    setPCat(state.categories[0]?.id ?? 'cat-staples');
    setPDesc('');
    setPImage(IMG.rice);
    setPCrop(undefined);
    setPVariant('1 kg');
    setPSku(`SKU-${Math.floor(1000 + Math.random() * 8999)}`);
    setPBarcode(`890${Math.floor(1000000000 + Math.random() * 899999999)}`);
    setPMrp(150);
    setPPrice(125);
    setPCost(92);
    setPTax(5);
    setPStock(25);
    setPExpiry('');
    setPBest(true);
    setProductModalOpen(true);
  };

  const openEditProduct = (p: Product) => {
    setEditingProduct(p);
    setPName(p.name);
    setPBrand(p.brand);
    setPCat(p.categoryId);
    setPDesc(p.description);
    setPImage(p.imageUrl);
    setPCrop(p.imageCrop);
    setPBest(Boolean(p.isBestSeller));
    setProductModalOpen(true);
  };

  const saveProduct = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pName.trim()) return;
    if (editingProduct) {
      updateProduct({ productId: editingProduct.id, name: pName.trim(), brand: pBrand.trim() || 'SuperMart', categoryId: pCat, description: pDesc.trim(), imageUrl: pImage, imageCrop: pCrop, isBestSeller: pBest });
    } else {
      addNewProduct({
        categoryId: pCat,
        name: pName.trim(),
        brand: pBrand.trim() || 'SuperMart',
        description: pDesc.trim(),
        imageUrl: pImage,
        imageCrop: pCrop,
        variantLabel: pVariant.trim() || '1 unit',
        sku: pSku.trim() || `SKU-${Date.now()}`,
        barcode: pBarcode.trim() || String(Date.now()),
        mrp: Number(pMrp) || 100,
        sellingPrice: Number(pPrice) || 90,
        costPrice: Number(pCost) || 70,
        taxRate: Number(pTax) || 0,
        onHand: Number(pStock) || 0,
        expiryDate: pExpiry || undefined,
        isBestSeller: pBest,
      });
    }
    setProductModalOpen(false);
  };

  const filteredProducts = state.products.filter((p) => {
    if (catFilter !== 'all' && p.categoryId !== catFilter) return false;
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return p.name.toLowerCase().includes(q) || p.brand.toLowerCase().includes(q) || p.variants.some((v) => v.sku.toLowerCase().includes(q));
  });

  const filteredStockRows = allVariants.filter(({ product, variant }) => {
    if (stockFilter === 'low' && availableStock(variant) > variant.reorderLevel) return false;
    if (stockFilter === 'expiring' && !isExpiringSoon(variant.expiryDate)) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return product.name.toLowerCase().includes(q) || variant.sku.toLowerCase().includes(q);
    }
    return true;
  });

  const filteredOrders = state.orders.filter((o) => (orderFilter === 'all' ? true : o.status === orderFilter));
  const filteredPosBills = state.posBills.filter((b) => (posModeFilter === 'all' ? true : b.registerMode === posModeFilter));

  const liveVariantProduct = variantProduct ? state.products.find((p) => p.id === variantProduct.id) ?? variantProduct : null;
  const liveHistoryPartner = historyPartner ? state.partners.find((p) => p.id === historyPartner.id) ?? historyPartner : null;
  const liveSelectedOrder = selectedOrder ? state.orders.find((o) => o.id === selectedOrder.id) ?? selectedOrder : null;

  return (
    <div className="relative flex h-full bg-[#f4f6f4] text-[#141916]">
      {/* Dark Emerald Executive Sidebar */}
      <aside className="flex w-[228px] shrink-0 flex-col bg-[#0f2419] text-white">
        <div className="border-b border-white/10 px-4 py-3.5">
          <div className="flex items-center gap-2.5">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-white p-0.5 shadow-sm">
              <img
                src={SUPERMART_LOGO_URL}
                alt="SuperMart logo"
                className="h-full w-full object-contain"
              />
            </span>
            <div className="min-w-0">
              <p className="font-display text-[14px] font-bold leading-none truncate">SuperMart</p>
              <p className="mt-1 text-[10.5px] text-emerald-200/75 truncate">Enterprise Admin Suite</p>
            </div>
          </div>
        </div>

        <nav className="device-scroll flex-1 overflow-y-auto px-2.5 py-3 space-y-0.5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setTab(item.id)}
                className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-[12.5px] font-semibold transition-colors ${
                  active ? 'bg-emerald-500/20 text-white' : 'text-emerald-100/70 hover:bg-white/5 hover:text-white'
                }`}
              >
                <Icon className={`h-4 w-4 shrink-0 ${active ? 'text-emerald-300' : ''}`} />
                <span className="truncate">{item.label}</span>
                {item.id === 'orders' && openOrders > 0 && (
                  <span className="ml-auto rounded bg-emerald-400 px-1.5 py-0.5 text-[10px] font-bold text-[#0f2419] tabular-nums">{openOrders}</span>
                )}
                {item.id === 'stock' && lowStockRows.length > 0 && (
                  <span className="ml-auto rounded bg-amber-400 px-1.5 py-0.5 text-[10px] font-bold text-neutral-950 tabular-nums">{lowStockRows.length}</span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="border-t border-white/10 px-4 py-3 text-[11px] space-y-1">
          <div className="flex justify-between text-emerald-200/70">
            <span>Stock Market Value</span>
            <span className="font-bold text-white tabular-nums">₹{(inventoryValuation.sellingValue / 1000).toFixed(1)}k</span>
          </div>
          <div className="flex justify-between text-emerald-200/70">
            <span>Active POS Cashier</span>
            <span className="font-semibold text-emerald-300 truncate max-w-[95px]">{state.shift.cashierName.split(' ')[0]}</span>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex flex-1 min-w-0 flex-col">
        <header className="flex shrink-0 items-center justify-between gap-4 border-b border-neutral-200 bg-white px-5 py-3">
          <div>
            <h2 className="font-display text-[17px] font-bold text-neutral-900">
              {NAV_ITEMS.find((n) => n.id === tab)?.label}
            </h2>
            <p className="text-[11.5px] text-neutral-500">
              {state.products.length} products · {allVariants.length} SKUs · {state.categories.length} categories · Unified live sync
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {tab === 'products' && (
              <>
                <button
                  onClick={() => {
                    exportCsv('supermart360-catalogue.csv', [
                      ['Product', 'Brand', 'Category', 'Variant', 'SKU', 'MRP', 'Price', 'Stock'],
                      ...allVariants.map(({ product, variant }) => [
                        product.name,
                        product.brand,
                        state.categories.find((c) => c.id === product.categoryId)?.name ?? '',
                        variant.label,
                        variant.sku,
                        variant.mrp,
                        variant.sellingPrice,
                        variant.onHand,
                      ]),
                    ]);
                    notify('Exported catalogue CSV');
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-200 bg-white px-3 py-1.5 text-[12px] font-semibold text-neutral-700 hover:bg-neutral-50"
                >
                  <Download className="h-3.5 w-3.5" /> CSV
                </button>
                <button onClick={openAddProduct} className="inline-flex items-center gap-1.5 rounded-lg bg-[#145339] px-3.5 py-1.5 text-[12px] font-bold text-white">
                  <Plus className="h-4 w-4" /> Add Product
                </button>
              </>
            )}
            {tab === 'stock' && (
              <button
                onClick={() => {
                  exportCsv('supermart360-stock-valuation.csv', [
                    ['Product', 'SKU', 'OnHand', 'Reserved', 'Available', 'Cost', 'Selling', 'StockValue', 'Expiry'],
                    ...allVariants.map(({ product, variant }) => [
                      product.name,
                      variant.sku,
                      variant.onHand,
                      variant.reserved,
                      availableStock(variant),
                      variant.costPrice ?? '',
                      variant.sellingPrice,
                      variant.onHand * variant.sellingPrice,
                      variant.expiryDate ?? '',
                    ]),
                  ]);
                  notify('Exported inventory valuation CSV');
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-200 bg-white px-3 py-1.5 text-[12px] font-semibold text-neutral-700"
              >
                <Download className="h-3.5 w-3.5" /> Export Stock CSV
              </button>
            )}
            {tab === 'categories' && (
              <button onClick={() => { setEditingCat(null); setCName(''); setCShort(''); setCImage(IMG.tomato); setCDesc(''); setCatModalOpen(true); }} className="inline-flex items-center gap-1.5 rounded-lg bg-[#145339] px-3.5 py-1.5 text-[12px] font-bold text-white">
                <Plus className="h-4 w-4" /> Add Category
              </button>
            )}
            {tab === 'delivery' && (
              <button onClick={() => { setDError(''); setPartnerModalOpen(true); }} className="inline-flex items-center gap-1.5 rounded-lg bg-[#145339] px-3.5 py-1.5 text-[12px] font-bold text-white">
                <UserPlus className="h-4 w-4" /> Add Delivery Partner
              </button>
            )}
            {tab === 'staff' && (
              <button onClick={() => { setSError(''); setStaffModalOpen(true); }} className="inline-flex items-center gap-1.5 rounded-lg bg-[#145339] px-3.5 py-1.5 text-[12px] font-bold text-white">
                <UserPlus className="h-4 w-4" /> Add Staff / Cashier
              </button>
            )}
          </div>
        </header>

        <div className="device-scroll flex-1 min-h-0 overflow-y-auto p-5 space-y-5">
          {tab === 'overview' && (
            <>
              {/* Executive KPI Strip */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
                {[
                  { label: '7-Day Total Revenue', value: '₹2,28,350', sub: `Today: Online ₹${onlineRevenue} · POS ₹${posRevenue}` },
                  { label: 'Inventory Market Value', value: `₹${inventoryValuation.sellingValue.toLocaleString('en-IN')}`, sub: `MRP ₹${inventoryValuation.mrpValue.toLocaleString('en-IN')} · Est Margin ₹${inventoryValuation.margin.toLocaleString('en-IN')}` },
                  { label: 'Active Orders & Stock', value: `${openOrders} open`, sub: `${lowStockRows.length} low-stock · ${expiringRows.length} expiring soon` },
                  { label: 'COD Pending Handover', value: `₹${codOutstanding}`, sub: `${state.customers.length} registered customers` },
                ].map((kpi) => (
                  <div key={kpi.label} className="rounded-xl border border-neutral-200 bg-white p-4">
                    <p className="text-[11.5px] font-semibold text-neutral-500">{kpi.label}</p>
                    <p className="mt-1 font-display text-[22px] font-extrabold text-neutral-900 tabular-nums">{kpi.value}</p>
                    <p className="mt-1 text-[10.5px] text-neutral-500 tabular-nums">{kpi.sub}</p>
                  </div>
                ))}
              </div>

              {/* Charts Row */}
              <div className="grid grid-cols-1 lg:grid-cols-[1.5fr_1fr] gap-4">
                <div className="rounded-xl border border-neutral-200 bg-white p-4">
                  <div className="mb-3 flex items-center justify-between">
                    <h3 className="text-[13.5px] font-bold text-neutral-900">7-Day Sales Trend (Online vs Walk-in POS)</h3>
                    <span className="text-[11px] text-neutral-500">₹ Revenue</span>
                  </div>
                  <div className="h-[220px] w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={state.salesTrend}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                        <XAxis dataKey="day" tick={{ fontSize: 11 }} />
                        <YAxis tick={{ fontSize: 11 }} />
                        <Tooltip />
                        <Area type="monotone" dataKey="pos" stackId="1" stroke="#0f2419" fill="#0f2419" fillOpacity={0.18} name="POS Sales (₹)" />
                        <Area type="monotone" dataKey="online" stackId="1" stroke="#10b981" fill="#10b981" fillOpacity={0.28} name="Online Sales (₹)" />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="rounded-xl border border-neutral-200 bg-white p-4">
                  <h3 className="mb-3 text-[13.5px] font-bold text-neutral-900">Payment Mode Split</h3>
                  <div className="h-[180px] w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie data={paymentSplitData} dataKey="value" nameKey="name" innerRadius={48} outerRadius={72} paddingAngle={2}>
                          {paymentSplitData.map((_, i) => (
                            <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                          ))}
                        </Pie>
                        <Tooltip />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                  <div className="flex flex-wrap justify-center gap-x-4 gap-y-1 text-[11px] tabular-nums">
                    {paymentSplitData.map((d, i) => (
                      <span key={d.name} className="flex items-center gap-1.5 text-neutral-700">
                        <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: PIE_COLORS[i % PIE_COLORS.length] }} />
                        {d.name}: <strong>₹{d.value}</strong>
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              {/* Category Stock Valuation Chart + Expiring Alerts */}
              <div className="grid grid-cols-1 lg:grid-cols-[1.2fr_1fr] gap-4">
                <div className="rounded-xl border border-neutral-200 bg-white p-4">
                  <h3 className="mb-3 text-[13.5px] font-bold text-neutral-900">Stock Value by Category (₹ Thousands)</h3>
                  <div className="h-[190px] w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={categoryChartData}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                        <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                        <YAxis tick={{ fontSize: 11 }} />
                        <Tooltip />
                        <Bar dataKey="value" fill="#145339" radius={[6, 6, 0, 0]} name="Value (₹k)" />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="rounded-xl border border-neutral-200 bg-white p-4 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <h3 className="text-[13.5px] font-bold text-neutral-900">Priority Restock & Expiry</h3>
                    <button onClick={() => setTab('stock')} className="text-[11.5px] font-semibold text-[#145339] hover:underline">Manage</button>
                  </div>
                  {[...lowStockRows.slice(0, 2), ...expiringRows.slice(0, 2)].slice(0, 4).map(({ product, variant }) => (
                    <div key={variant.id} className="flex items-center gap-2.5 rounded-lg bg-amber-50/75 p-2">
                      <ProductPhoto src={product.imageUrl} crop={product.imageCrop} alt={product.name} className="h-9 w-9 rounded-lg shrink-0" />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[12px] font-bold">{product.name}</p>
                        <p className="text-[10.5px] text-amber-800 tabular-nums">
                          {availableStock(variant)} left {variant.expiryDate ? `· Exp ${variant.expiryDate}` : ''}
                        </p>
                      </div>
                      <button onClick={() => adjustStock(product.id, variant.id, 15, 'Purchase', 'Quick restock from dashboard')} className="rounded bg-white border border-amber-300 px-2 py-1 text-[10.5px] font-bold text-amber-900">
                        +15
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}

          {tab === 'orders' && (
            <div className="space-y-4">
              <div className="flex flex-wrap gap-2">
                {['all', 'Placed', 'Confirmed', 'Preparing', 'Packed', 'Assigned', 'Delivered', 'Cancelled'].map((st) => (
                  <button key={st} onClick={() => setOrderFilter(st)} className={`rounded-lg px-3 py-1.5 text-[12px] font-semibold ${orderFilter === st ? 'bg-[#0f2419] text-white' : 'bg-white border border-neutral-200 text-neutral-600'}`}>
                    {st === 'all' ? 'All Orders' : st}
                  </button>
                ))}
              </div>
              <div className="space-y-3">
                {filteredOrders.length === 0 && (
                  <div className="rounded-xl border border-dashed border-neutral-300 bg-white px-6 py-10 text-center text-[13px] text-neutral-500">
                    No online orders yet for this filter. Place an order from Customer Web or Customer App to inspect items and accept/cancel here.
                  </div>
                )}
                {filteredOrders.map((o) => {
                  const assigned = state.partners.find((p) => p.id === o.assignedPartnerId);
                  const totalUnits = o.items.reduce((s, it) => s + it.quantity, 0);
                  return (
                    <div key={o.id} className="rounded-xl border border-neutral-200 bg-white p-4 space-y-3">
                      <div className="flex flex-wrap justify-between gap-4">
                        <div className="flex items-start gap-3 min-w-0 flex-1">
                          <div className="flex -space-x-2 shrink-0">
                            {o.items.slice(0, 3).map((it) => (
                              <ProductPhoto key={it.variantId} src={it.imageUrl} crop={it.imageCrop} alt={it.name} className="h-12 w-12 rounded-lg ring-2 ring-white" />
                            ))}
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="text-[14px] font-bold">
                              <span className="font-mono text-[#145339]">{o.orderNumber}</span> · {o.customerName}
                              <span className="ml-2 rounded bg-neutral-100 px-1.5 py-0.5 text-[10.5px] font-semibold text-neutral-600 tabular-nums">
                                {o.items.length} item{o.items.length === 1 ? '' : 's'} ({totalUnits} qty)
                              </span>
                            </p>
                            <p className="text-[11.5px] text-neutral-500">{o.customerPhone} · {o.address.line1}, {o.address.area} · {o.deliverySlot}</p>
                            {/* Ordered products preview */}
                            <div className="mt-2 flex flex-wrap gap-1.5">
                              {o.items.slice(0, 4).map((it) => (
                                <span
                                  key={it.variantId}
                                  className="inline-flex items-center gap-1 rounded-md border border-neutral-200 bg-[#f7faf8] px-2 py-0.5 text-[11px] font-medium text-neutral-800"
                                >
                                  <span className="truncate max-w-[160px]">{it.name}</span>
                                  <span className="text-neutral-500">({it.variantLabel})</span>
                                  <span className="font-bold text-[#145339]">×{it.quantity}</span>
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
                        <div className="text-right tabular-nums shrink-0">
                          <p className="text-[15px] font-extrabold">₹{o.grandTotal}</p>
                          <p className="text-[11px] text-neutral-500">{o.paymentMethod} · {o.paymentStatus}</p>
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-neutral-100 pt-2.5 text-[12px]">
                        <span>Status: <strong>{o.status}</strong>{assigned ? ` · Rider: ${assigned.name}` : ''}</span>
                        <div className="flex flex-wrap gap-2">
                          <button
                            onClick={() => setSelectedOrder(o)}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-300 bg-white px-3 py-1.5 font-semibold text-neutral-800 hover:bg-neutral-50"
                          >
                            <Eye className="h-3.5 w-3.5" /> View Order
                          </button>
                          {o.status === 'Placed' && <button onClick={() => updateOrderStatus(o.id, 'Confirmed', 'Store Manager')} className="rounded-lg bg-[#145339] px-3 py-1.5 font-semibold text-white hover:bg-[#0e3d29]">Accept</button>}
                          {o.status === 'Confirmed' && <button onClick={() => updateOrderStatus(o.id, 'Preparing', 'Store Manager')} className="rounded-lg bg-[#145339] px-3 py-1.5 font-semibold text-white">Prepare</button>}
                          {o.status === 'Preparing' && <button onClick={() => updateOrderStatus(o.id, 'Packed', 'Store Manager')} className="rounded-lg bg-[#145339] px-3 py-1.5 font-semibold text-white">Mark Packed</button>}
                          {o.status === 'Packed' && (
                            <select defaultValue="" onChange={(e) => e.target.value && assignDeliveryPartner(o.id, e.target.value)} className="rounded-lg border border-[#145339] bg-[#eef5f1] px-3 py-1.5 font-semibold">
                              <option value="">Assign Delivery Boy...</option>
                              {state.partners.filter((p) => p.active).map((p) => <option key={p.id} value={p.id}>{p.name} ({p.username})</option>)}
                            </select>
                          )}
                          {['Placed', 'Confirmed', 'Preparing'].includes(o.status) && (
                            <button onClick={() => cancelOrder(o.id, 'Cancelled by admin', 'Store Manager')} className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 font-semibold text-rose-700 hover:bg-rose-100">Cancel</button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {tab === 'products' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-3">
                <div className="relative flex-1 max-w-sm">
                  <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
                  <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search products, brand, SKU..." className="w-full rounded-lg border border-neutral-200 bg-white py-2 pl-9 pr-3 text-[12.5px]" />
                </div>
                <select value={catFilter} onChange={(e) => setCatFilter(e.target.value)} className="rounded-lg border border-neutral-200 bg-white px-3 py-2 text-[12.5px]">
                  <option value="all">All Categories ({state.categories.length})</option>
                  {state.categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>

              <div className="overflow-hidden rounded-xl border border-neutral-200 bg-white">
                <table className="w-full text-left border-collapse text-[12.5px]">
                  <thead className="bg-neutral-50 border-b border-neutral-200 text-[11px] font-semibold uppercase tracking-wider text-neutral-500">
                    <tr>
                      <th className="py-2.5 pl-4">Product & Photo</th>
                      <th className="py-2.5">Category</th>
                      <th className="py-2.5 text-center">Variants</th>
                      <th className="py-2.5 text-right">Base Price</th>
                      <th className="py-2.5 text-right">Total Stock</th>
                      <th className="py-2.5 pr-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-100">
                    {filteredProducts.map((p) => {
                      const v0 = p.variants[0];
                      const totalStock = p.variants.reduce((s, v) => s + availableStock(v), 0);
                      return (
                        <tr key={p.id} className="hover:bg-[#f9fbf9]">
                          <td className="py-2 pl-4">
                            <div className="flex items-center gap-3">
                              <ProductPhoto src={p.imageUrl} crop={p.imageCrop} alt={p.name} className="h-10 w-10 rounded-lg border border-neutral-200 shrink-0" />
                              <div>
                                <p className="font-bold text-neutral-900">{p.name}</p>
                                <p className="text-[11px] text-neutral-500">{p.brand} · ★ {p.rating}</p>
                              </div>
                            </div>
                          </td>
                          <td className="py-2 text-neutral-600">{state.categories.find((c) => c.id === p.categoryId)?.shortName}</td>
                          <td className="py-2 text-center">
                            <button onClick={() => setVariantProduct(p)} className="inline-flex items-center gap-1 rounded-md bg-[#eef5f1] px-2 py-1 text-[11px] font-bold text-[#145339] hover:bg-[#145339] hover:text-white transition-colors">
                              <Layers className="h-3 w-3" /> {p.variants.length} pack(s)
                            </button>
                          </td>
                          <td className="py-2 text-right tabular-nums">
                            <input
                              type="number"
                              defaultValue={v0.sellingPrice}
                              onBlur={(e) => {
                                const val = Number(e.target.value);
                                if (val > 0 && val !== v0.sellingPrice) updateVariantPrice(p.id, v0.id, val);
                              }}
                              className="w-16 rounded border border-neutral-200 px-1.5 py-0.5 text-right font-bold"
                            />
                          </td>
                          <td className="py-2 text-right font-bold tabular-nums">{totalStock}</td>
                          <td className="py-2 pr-4 text-right">
                            <div className="inline-flex gap-1.5">
                              <button onClick={() => openEditProduct(p)} className="rounded border border-neutral-200 p-1.5 hover:bg-neutral-100"><Edit3 className="h-3.5 w-3.5" /></button>
                              <button onClick={() => deleteProduct(p.id)} className="rounded border border-rose-200 p-1.5 text-rose-600 hover:bg-rose-50"><Trash2 className="h-3.5 w-3.5" /></button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {tab === 'categories' && (
            <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
              {state.categories.map((cat) => {
                const prods = state.products.filter((p) => p.categoryId === cat.id);
                const stockVal = prods.reduce((s, p) => s + p.variants.reduce((vs, v) => vs + v.onHand * v.sellingPrice, 0), 0);
                return (
                  <div key={cat.id} className="overflow-hidden rounded-xl border border-neutral-200 bg-white flex flex-col">
                    <ProductPhoto src={cat.imageUrl} crop={cat.imageCrop} alt={cat.name} className="h-32 w-full" />
                    <div className="p-4 flex-1 flex flex-col">
                      <h4 className="text-[14px] font-bold">{cat.name}</h4>
                      <p className="mt-0.5 text-[11.5px] text-neutral-500 line-clamp-2">{cat.description}</p>
                      <div className="mt-3 grid grid-cols-2 gap-2 text-center text-[11px] tabular-nums">
                        <div className="rounded bg-neutral-50 py-1.5"><strong>{prods.length}</strong> products</div>
                        <div className="rounded bg-[#eef5f1] py-1.5 text-[#145339]"><strong>₹{(stockVal / 1000).toFixed(1)}k</strong> value</div>
                      </div>
                      <div className="mt-3 flex justify-between items-center">
                        <button onClick={() => { setCatFilter(cat.id); setTab('products'); }} className="text-[11.5px] font-bold text-[#145339] hover:underline">View Products →</button>
                        <div className="flex gap-1.5">
                          <button onClick={() => { setEditingCat(cat); setCName(cat.name); setCShort(cat.shortName); setCImage(cat.imageUrl); setCDesc(cat.description ?? ''); setCatModalOpen(true); }} className="rounded border border-neutral-200 px-2 py-1 text-[11px] font-semibold">Edit</button>
                          <button onClick={() => deleteCategory(cat.id)} className="rounded border border-rose-200 p-1 text-rose-600"><Trash2 className="h-3.5 w-3.5" /></button>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'stock' && (
            <div className="space-y-4">
              <div className="grid grid-cols-4 gap-3 tabular-nums">
                <div className="rounded-xl border border-neutral-200 bg-white p-3.5"><p className="text-[11px] text-neutral-500">Total Units</p><p className="text-[20px] font-extrabold">{inventoryValuation.totalUnits}</p></div>
                <div className="rounded-xl border border-neutral-200 bg-white p-3.5"><p className="text-[11px] text-neutral-500">Cost Value</p><p className="text-[20px] font-extrabold">₹{inventoryValuation.costValue.toLocaleString('en-IN')}</p></div>
                <div className="rounded-xl border border-neutral-200 bg-white p-3.5"><p className="text-[11px] text-neutral-500">Market Selling Value</p><p className="text-[20px] font-extrabold text-[#145339]">₹{inventoryValuation.sellingValue.toLocaleString('en-IN')}</p></div>
                <div className="rounded-xl border border-neutral-200 bg-white p-3.5"><p className="text-[11px] text-neutral-500">MRP Value</p><p className="text-[20px] font-extrabold">₹{inventoryValuation.mrpValue.toLocaleString('en-IN')}</p></div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {(['all', 'low', 'expiring'] as const).map((f) => (
                  <button key={f} onClick={() => setStockFilter(f)} className={`rounded-lg px-3 py-1.5 text-[12px] font-semibold ${stockFilter === f ? 'bg-[#0f2419] text-white' : 'bg-white border border-neutral-200 text-neutral-600'}`}>
                    {f === 'all' ? `All SKUs (${allVariants.length})` : f === 'low' ? `Low Stock (${lowStockRows.length})` : `Expiring Soon (${expiringRows.length})`}
                  </button>
                ))}
                <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search SKU or name..." className="ml-auto rounded-lg border border-neutral-200 bg-white px-3 py-1.5 text-[12px]" />
              </div>

              <div className="overflow-hidden rounded-xl border border-neutral-200 bg-white">
                <table className="w-full text-left border-collapse text-[12px]">
                  <thead className="bg-neutral-50 border-b border-neutral-200 text-[10.5px] font-semibold uppercase tracking-wider text-neutral-500">
                    <tr>
                      <th className="py-2.5 pl-4">Item</th>
                      <th className="py-2.5">SKU / Expiry</th>
                      <th className="py-2.5 text-right">On Hand</th>
                      <th className="py-2.5 text-right">Avail</th>
                      <th className="py-2.5 text-right">Market Val</th>
                      <th className="py-2.5 pr-4 text-right">Quick Adjust</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-100 tabular-nums">
                    {filteredStockRows.map(({ product, variant }) => (
                      <tr key={variant.id} className="hover:bg-[#f9fbf9]">
                        <td className="py-2 pl-4">
                          <div className="flex items-center gap-2">
                            <ProductPhoto src={product.imageUrl} crop={product.imageCrop} alt={product.name} className="h-8 w-8 rounded shrink-0" />
                            <div><p className="font-semibold">{product.name}</p><p className="text-[10.5px] text-neutral-500">{variant.label}</p></div>
                          </div>
                        </td>
                        <td className="py-2 font-mono text-[10.5px] text-neutral-500">
                          <div>{variant.sku}</div>
                          {variant.expiryDate && <div className={isExpiringSoon(variant.expiryDate) ? 'text-rose-600 font-bold' : ''}>Exp: {variant.expiryDate}</div>}
                        </td>
                        <td className="py-2 text-right font-semibold">{variant.onHand}</td>
                        <td className={`py-2 text-right font-extrabold ${availableStock(variant) <= variant.reorderLevel ? 'text-amber-700' : 'text-[#145339]'}`}>{availableStock(variant)}</td>
                        <td className="py-2 text-right">₹{(variant.onHand * variant.sellingPrice).toLocaleString('en-IN')}</td>
                        <td className="py-2 pr-4 text-right">
                          <div className="inline-flex gap-1">
                            <button onClick={() => adjustStock(product.id, variant.id, 10, 'Purchase', 'Quick +10 restock')} className="rounded bg-[#eef5f1] px-2 py-1 text-[10.5px] font-bold text-[#145339]">+10</button>
                            <button onClick={() => { setStockTarget({ product, variant }); setAdjType('Purchase'); setAdjQty(10); }} className="rounded border border-neutral-200 px-2 py-1 text-[10.5px] font-semibold">Edit</button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {tab === 'customers' && (
            <div className="overflow-hidden rounded-xl border border-neutral-200 bg-white">
              <div className="border-b border-neutral-200 px-4 py-3 flex items-center justify-between">
                <h3 className="text-[14px] font-bold">Registered Customer Directory & Loyalty</h3>
                <span className="text-[11px] text-neutral-500">{state.customers.length} members</span>
              </div>
              <table className="w-full text-left border-collapse text-[12.5px]">
                <thead className="bg-neutral-50 border-b border-neutral-200 text-[11px] font-semibold uppercase tracking-wider text-neutral-500">
                  <tr>
                    <th className="py-2.5 pl-4">Customer</th>
                    <th className="py-2.5">Tier</th>
                    <th className="py-2.5 text-right">Orders</th>
                    <th className="py-2.5 text-right">Loyalty Pts</th>
                    <th className="py-2.5 text-right">Wallet</th>
                    <th className="py-2.5 pr-4 text-right">Lifetime Spend</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100 tabular-nums">
                  {state.customers.map((c) => (
                    <tr key={c.id} className="hover:bg-[#f9fbf9]">
                      <td className="py-3 pl-4">
                        <p className="font-bold text-neutral-900">{c.name}</p>
                        <p className="text-[11px] text-neutral-500">{c.phone} · {c.email}</p>
                      </td>
                      <td className="py-3 font-semibold text-[#145339]">{c.tier}</td>
                      <td className="py-3 text-right">{c.totalOrders}</td>
                      <td className="py-3 text-right font-semibold">{c.loyaltyPoints}</td>
                      <td className="py-3 text-right">₹{c.walletBalance}</td>
                      <td className="py-3 pr-4 text-right font-extrabold">₹{c.lifetimeSpend.toLocaleString('en-IN')}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {tab === 'pos-log' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="rounded-xl bg-[#0f2419] p-4 text-white">
                  <p className="text-[11px] text-emerald-200">Active POS Cashier</p>
                  <p className="mt-1 font-display text-[19px] font-bold">{state.shift.cashierName}</p>
                  <p className="font-mono text-[11px] text-emerald-300">@{state.shift.cashierUsername} · {state.shift.isOpen ? 'Shift Open' : 'Closed'}</p>
                </div>
                {cashierSummary.map((cs) => (
                  <div key={cs.username + cs.name} className="rounded-xl border border-neutral-200 bg-white p-4 tabular-nums">
                    <p className="text-[12.5px] font-bold">{cs.name} <span className="font-mono text-[11px] text-neutral-400">@{cs.username}</span></p>
                    <p className="mt-1 font-display text-[22px] font-extrabold text-[#145339]">₹{cs.total}</p>
                    <p className="text-[11px] text-neutral-500">{cs.bills} bill(s) · Cash ₹{cs.cash} · UPI ₹{cs.upi}</p>
                  </div>
                ))}
              </div>

              <div className="flex gap-2">
                {(['all', 'Barcode POS', 'Touch POS'] as const).map((m) => (
                  <button key={m} onClick={() => setPosModeFilter(m)} className={`rounded-lg px-3 py-1.5 text-[12px] font-semibold ${posModeFilter === m ? 'bg-[#0f2419] text-white' : 'bg-white border border-neutral-200 text-neutral-600'}`}>
                    {m === 'all' ? 'All POS Modes' : m}
                  </button>
                ))}
              </div>

              <div className="overflow-hidden rounded-xl border border-neutral-200 bg-white">
                <table className="w-full text-left border-collapse text-[12.5px]">
                  <thead className="bg-neutral-50 border-b border-neutral-200 text-[11px] font-semibold uppercase tracking-wider text-neutral-500">
                    <tr>
                      <th className="py-2.5 pl-4">Invoice</th>
                      <th className="py-2.5">Register Mode</th>
                      <th className="py-2.5">Cashier</th>
                      <th className="py-2.5">Payment</th>
                      <th className="py-2.5 text-right">Total</th>
                      <th className="py-2.5 pr-4 text-right">Receipt</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-100 tabular-nums">
                    {filteredPosBills.map((b) => (
                      <tr key={b.id} className="hover:bg-[#f9fbf9]">
                        <td className="py-2.5 pl-4 font-mono font-bold text-[#145339]">{b.invoiceNumber}</td>
                        <td className="py-2.5 font-semibold">{b.registerMode}</td>
                        <td className="py-2.5">{b.cashierName} <span className="font-mono text-[10.5px] text-neutral-400">@{b.cashierUsername}</span></td>
                        <td className="py-2.5">{b.paymentMethod}</td>
                        <td className="py-2.5 text-right font-extrabold">₹{b.grandTotal}</td>
                        <td className="py-2.5 pr-4 text-right">
                          <button onClick={() => setReprintBill(b)} className="inline-flex items-center gap-1 rounded border border-neutral-200 px-2.5 py-1 text-[11px] font-semibold hover:bg-neutral-50">
                            <Printer className="h-3.5 w-3.5" /> Reprint
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {tab === 'delivery' && (
            <div className="space-y-4">
              <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 px-4 py-2.5 text-[12px] text-emerald-950 flex items-center gap-2">
                <KeyRound className="h-4 w-4 shrink-0 text-[#145339]" />
                Create or suspend delivery boy logins. These exact credentials work live on the <strong>Delivery App</strong>.
              </div>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {state.partners.map((p) => {
                  const revealed = Boolean(revealedIds[p.id]);
                  const pOrders = state.orders.filter((o) => o.assignedPartnerId === p.id);
                  return (
                    <div key={p.id} className="rounded-xl border border-neutral-200 bg-white p-4 space-y-3">
                      <div className="flex items-start justify-between">
                        <div>
                          <p className="text-[15px] font-bold">{p.name}</p>
                          <p className="text-[11.5px] text-neutral-500">{p.phone} · {p.vehicle} ({p.vehicleNumber})</p>
                        </div>
                        <button onClick={() => togglePartnerActive(p.id)} className={`rounded-lg px-2.5 py-1 text-[11px] font-bold ${p.active ? 'bg-[#eef5f1] text-[#145339]' : 'bg-rose-50 text-rose-700'}`}>
                          {p.active ? 'Active' : 'Suspended'}
                        </button>
                      </div>
                      <div className="grid grid-cols-2 gap-2.5 rounded-lg bg-[#f6f8f6] border border-neutral-200/80 p-3 text-[12px]">
                        <div><p className="text-[10px] uppercase text-neutral-500 font-semibold">Username</p><p className="font-mono font-bold">{p.username}</p></div>
                        <div className="flex items-center justify-between">
                          <div><p className="text-[10px] uppercase text-neutral-500 font-semibold">Password</p><p className="font-mono font-bold">{revealed ? p.password : '••••••••'}</p></div>
                          <button onClick={() => toggleReveal(p.id)} className="text-neutral-500">{revealed ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}</button>
                        </div>
                      </div>
                      <div className="grid grid-cols-3 gap-2 text-center tabular-nums text-[12px]">
                        <div className="rounded bg-neutral-50 py-1.5"><p className="text-[10px] text-neutral-500">Delivered</p><p className="font-bold">{pOrders.filter((o) => o.status === 'Delivered').length}</p></div>
                        <div className="rounded bg-neutral-50 py-1.5"><p className="text-[10px] text-neutral-500">COD Held</p><p className="font-bold text-amber-800">₹{p.codOutstanding}</p></div>
                        <div className="rounded bg-neutral-50 py-1.5"><p className="text-[10px] text-neutral-500">Comm Due</p><p className="font-bold text-[#145339]">₹{p.commissionPending}</p></div>
                      </div>
                      <div className="flex gap-2">
                        <button onClick={() => setHistoryPartner(p)} className="flex-1 inline-flex items-center justify-center gap-1 rounded-lg border border-neutral-200 py-1.5 text-[12px] font-semibold">
                          <History className="h-3.5 w-3.5" /> History ({pOrders.length})
                        </button>
                        {p.codOutstanding > 0 && <button onClick={() => recordCodHandover(p.id, p.codOutstanding)} className="rounded-lg bg-amber-600 px-3 py-1.5 text-[11px] font-bold text-white"><Wallet className="inline h-3.5 w-3.5 mr-1" />COD</button>}
                        {p.commissionPending > 0 && <button onClick={() => settlePartnerCommission(p.id)} className="rounded-lg bg-[#145339] px-3 py-1.5 text-[11px] font-bold text-white">Pay ₹{p.commissionPending}</button>}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {tab === 'staff' && (
            <div className="space-y-4">
              <div className="overflow-hidden rounded-xl border border-neutral-200 bg-white">
                <table className="w-full text-left border-collapse text-[12.5px]">
                  <thead className="bg-neutral-50 border-b border-neutral-200 text-[11px] font-semibold uppercase tracking-wider text-neutral-500">
                    <tr>
                      <th className="py-2.5 pl-4">Name</th>
                      <th className="py-2.5">Role</th>
                      <th className="py-2.5">Username</th>
                      <th className="py-2.5">Password</th>
                      <th className="py-2.5 pr-4">Permissions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-100">
                    {state.staff.map((s) => {
                      const rev = Boolean(revealedIds[s.id]);
                      return (
                        <tr key={s.id}>
                          <td className="py-2.5 pl-4 font-bold">{s.name}</td>
                          <td className="py-2.5 font-semibold text-[#145339]">{s.role}</td>
                          <td className="py-2.5 font-mono">{s.username}</td>
                          <td className="py-2.5 font-mono flex items-center gap-1.5">
                            {rev ? s.password : '••••••'}
                            <button onClick={() => toggleReveal(s.id)} className="text-neutral-400">{rev ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}</button>
                          </td>
                          <td className="py-2.5 pr-4 text-[11px] text-neutral-500">{s.permissions}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              <div className="overflow-hidden rounded-xl border border-neutral-200 bg-white">
                <div className="border-b border-neutral-200 px-4 py-2.5 font-bold text-[13.5px]">Audit Trail</div>
                <div className="device-scroll max-h-[220px] overflow-y-auto divide-y divide-neutral-100">
                  {state.auditLogs.slice(0, 20).map((l) => (
                    <div key={l.id} className="flex justify-between px-4 py-2 text-[12px]">
                      <div><strong>{l.action}</strong> · <span className="font-mono text-[#145339]">{l.entity}</span> — <span className="text-neutral-500">{l.summary}</span></div>
                      <span className="text-[11px] text-neutral-500">{l.actor}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Add / Edit Product Modal */}
      {productModalOpen && (
        <div className="absolute inset-0 z-40 flex items-center justify-center bg-black/45 p-4">
          <form onSubmit={saveProduct} className="device-scroll max-h-[92%] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl space-y-3.5">
            <div className="flex justify-between items-center">
              <h3 className="font-display text-[17px] font-bold">{editingProduct ? 'Edit Product' : 'Add New Product'}</h3>
              <button type="button" onClick={() => setProductModalOpen(false)}><X className="h-5 w-5 text-neutral-400" /></button>
            </div>
            <ImagePickerField value={pImage} crop={pCrop} label="Product photo" onChange={(u, c) => { setPImage(u); setPCrop(c); }} />
            <div className="grid grid-cols-2 gap-2.5 text-[12px]">
              <input required value={pName} onChange={(e) => setPName(e.target.value)} placeholder="Product Name" className="col-span-2 rounded-lg border border-neutral-200 px-3 py-2" />
              <input value={pBrand} onChange={(e) => setPBrand(e.target.value)} placeholder="Brand" className="rounded-lg border border-neutral-200 px-3 py-2" />
              <select value={pCat} onChange={(e) => setPCat(e.target.value)} className="rounded-lg border border-neutral-200 px-3 py-2 bg-white">
                {state.categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
              {!editingProduct && (
                <>
                  <input value={pVariant} onChange={(e) => setPVariant(e.target.value)} placeholder="Pack size (e.g. 1 kg)" className="rounded-lg border border-neutral-200 px-3 py-2" />
                  <input type="number" value={pStock} onChange={(e) => setPStock(Number(e.target.value))} placeholder="Opening Stock" className="rounded-lg border border-neutral-200 px-3 py-2" />
                  <input type="number" value={pMrp} onChange={(e) => setPMrp(Number(e.target.value))} placeholder="MRP" className="rounded-lg border border-neutral-200 px-3 py-2" />
                  <input type="number" value={pPrice} onChange={(e) => setPPrice(Number(e.target.value))} placeholder="Selling Price" className="rounded-lg border border-neutral-200 px-3 py-2" />
                  <input type="number" value={pCost} onChange={(e) => setPCost(Number(e.target.value))} placeholder="Cost Price" className="rounded-lg border border-neutral-200 px-3 py-2" />
                  <input type="date" value={pExpiry} onChange={(e) => setPExpiry(e.target.value)} className="rounded-lg border border-neutral-200 px-3 py-2" />
                </>
              )}
              <textarea rows={2} value={pDesc} onChange={(e) => setPDesc(e.target.value)} placeholder="Description" className="col-span-2 rounded-lg border border-neutral-200 px-3 py-2" />
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setProductModalOpen(false)} className="rounded-lg border border-neutral-200 px-4 py-2 text-[12px] font-semibold">Cancel</button>
              <button type="submit" className="rounded-lg bg-[#145339] px-5 py-2 text-[12px] font-bold text-white">Save</button>
            </div>
          </form>
        </div>
      )}

      {/* Multi-Variant Pack Manager Modal */}
      {liveVariantProduct && (
        <div className="absolute inset-0 z-40 flex items-center justify-center bg-black/45 p-4">
          <div className="w-full max-w-xl rounded-2xl bg-white p-6 shadow-2xl space-y-4">
            <div className="flex justify-between items-center">
              <h3 className="font-display text-[17px] font-bold">Manage Pack Variants — {liveVariantProduct.name}</h3>
              <button onClick={() => setVariantProduct(null)}><X className="h-5 w-5 text-neutral-400" /></button>
            </div>
            <div className="space-y-2 max-h-[260px] overflow-y-auto device-scroll">
              {liveVariantProduct.variants.map((v) => (
                <div key={v.id} className="grid grid-cols-[1.2fr_0.8fr_0.8fr_0.7fr] gap-2 items-center rounded-lg border border-neutral-200 p-2.5 text-[12px]">
                  <div><p className="font-bold">{v.label}</p><p className="font-mono text-[10px] text-neutral-500">{v.sku}</p></div>
                  <input type="number" defaultValue={v.mrp} onBlur={(e) => updateVariant(liveVariantProduct.id, v.id, { mrp: Number(e.target.value) })} className="rounded border px-2 py-1 text-right" title="MRP" />
                  <input type="number" defaultValue={v.sellingPrice} onBlur={(e) => updateVariant(liveVariantProduct.id, v.id, { sellingPrice: Number(e.target.value) })} className="rounded border px-2 py-1 text-right font-bold" title="Selling Price" />
                  <span className="text-right font-bold text-[#145339] tabular-nums">{v.onHand} qty</span>
                </div>
              ))}
            </div>
            <div className="grid grid-cols-4 gap-2 border-t border-neutral-200 pt-3 text-[12px]">
              <input value={nvLabel} onChange={(e) => setNvLabel(e.target.value)} placeholder="New e.g. 2 kg" className="rounded border px-2.5 py-1.5" />
              <input type="number" value={nvMrp} onChange={(e) => setNvMrp(Number(e.target.value))} placeholder="MRP" className="rounded border px-2 py-1.5" />
              <input type="number" value={nvPrice} onChange={(e) => setNvPrice(Number(e.target.value))} placeholder="Price" className="rounded border px-2 py-1.5" />
              <button
                onClick={() => {
                  if (!nvLabel.trim()) return;
                  addVariantToProduct(liveVariantProduct.id, {
                    label: nvLabel.trim(),
                    sku: `${liveVariantProduct.variants[0].sku.split('-').slice(0, 2).join('-')}-${Date.now().toString().slice(-3)}`,
                    barcode: `890${Math.floor(100000000 + Math.random() * 899999999)}`,
                    unit: 'pack',
                    packSize: nvLabel.trim(),
                    mrp: nvMrp,
                    sellingPrice: nvPrice,
                    costPrice: Math.round(nvPrice * 0.74),
                    taxRate: liveVariantProduct.variants[0].taxRate,
                    onHand: nvStock,
                    reserved: 0,
                    reorderLevel: 6,
                  });
                  setNvLabel('');
                }}
                className="rounded-lg bg-[#145339] font-bold text-white"
              >
                + Add
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Category Modal */}
      {catModalOpen && (
        <div className="absolute inset-0 z-40 flex items-center justify-center bg-black/45 p-4">
          <form onSubmit={(e) => { e.preventDefault(); if (!cName.trim()) return; editingCat ? updateCategory({ id: editingCat.id, name: cName, shortName: cShort || cName, imageUrl: cImage, description: cDesc }) : addCategory({ name: cName, shortName: cShort || cName, imageUrl: cImage, description: cDesc }); setCatModalOpen(false); }} className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl space-y-3.5">
            <h3 className="font-display text-[17px] font-bold">{editingCat ? 'Edit Category' : 'Add Category'}</h3>
            <ImagePickerField value={cImage} label="Category photo" onChange={(u) => setCImage(u)} />
            <input required value={cName} onChange={(e) => setCName(e.target.value)} placeholder="Category Name" className="w-full rounded-lg border px-3 py-2 text-[12px]" />
            <input value={cShort} onChange={(e) => setCShort(e.target.value)} placeholder="Short Label" className="w-full rounded-lg border px-3 py-2 text-[12px]" />
            <input value={cDesc} onChange={(e) => setCDesc(e.target.value)} placeholder="Description" className="w-full rounded-lg border px-3 py-2 text-[12px]" />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setCatModalOpen(false)} className="rounded-lg border px-4 py-2 text-[12px]">Cancel</button>
              <button type="submit" className="rounded-lg bg-[#145339] px-5 py-2 text-[12px] font-bold text-white">Save</button>
            </div>
          </form>
        </div>
      )}

      {/* Stock Adjustment Modal */}
      {stockTarget && (
        <div className="absolute inset-0 z-40 flex items-center justify-center bg-black/45 p-4">
          <form onSubmit={(e) => { e.preventDefault(); adjustStock(stockTarget.product.id, stockTarget.variant.id, adjType === 'Damaged' ? -Math.abs(adjQty) : adjQty, adjType, adjReason); setStockTarget(null); }} className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-2xl space-y-3">
            <h3 className="font-bold text-[15px]">Adjust Stock: {stockTarget.product.name}</h3>
            <select value={adjType} onChange={(e) => setAdjType(e.target.value as StockMovementType)} className="w-full rounded-lg border px-3 py-2 text-[12px]">
              <option value="Purchase">Purchase In (+)</option>
              <option value="Adjustment">Manual Adjust (+/-)</option>
              <option value="Damaged">Damaged / Expired (-)</option>
            </select>
            <input type="number" value={adjQty} onChange={(e) => setAdjQty(Number(e.target.value))} className="w-full rounded-lg border px-3 py-2 text-[13px]" />
            <input value={adjReason} onChange={(e) => setAdjReason(e.target.value)} className="w-full rounded-lg border px-3 py-2 text-[12px]" />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setStockTarget(null)} className="rounded-lg border px-3 py-1.5 text-[12px]">Cancel</button>
              <button type="submit" className="rounded-lg bg-[#145339] px-4 py-1.5 text-[12px] font-bold text-white">Save</button>
            </div>
          </form>
        </div>
      )}

      {/* Delivery Partner Modal */}
      {partnerModalOpen && (
        <div className="absolute inset-0 z-40 flex items-center justify-center bg-black/45 p-4">
          <form onSubmit={(e) => { e.preventDefault(); const r = addDeliveryPartner({ name: dName, phone: dPhone, username: dUser, password: dPass, vehicle: dVehicle, vehicleNumber: dVNum }); if (!r.ok) { setDError(r.error ?? ''); return; } setPartnerModalOpen(false); }} className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl space-y-3">
            <h3 className="font-display text-[17px] font-bold">Create Delivery Boy Login</h3>
            <div className="grid grid-cols-2 gap-2.5 text-[12px]">
              <input required value={dName} onChange={(e) => setDName(e.target.value)} placeholder="Full Name" className="col-span-2 rounded border px-3 py-2" />
              <input required value={dPhone} onChange={(e) => setDPhone(e.target.value)} placeholder="Mobile" className="col-span-2 rounded border px-3 py-2" />
              <input required value={dUser} onChange={(e) => setDUser(e.target.value)} placeholder="Username" className="rounded border px-3 py-2 font-mono" />
              <input required value={dPass} onChange={(e) => setDPass(e.target.value)} placeholder="Password" className="rounded border px-3 py-2 font-mono" />
              <input value={dVehicle} onChange={(e) => setDVehicle(e.target.value)} placeholder="Vehicle" className="rounded border px-3 py-2" />
              <input value={dVNum} onChange={(e) => setDVNum(e.target.value)} placeholder="Vehicle No" className="rounded border px-3 py-2 font-mono" />
            </div>
            {dError && <p className="text-[12px] text-rose-600">{dError}</p>}
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setPartnerModalOpen(false)} className="rounded-lg border px-4 py-2 text-[12px]">Cancel</button>
              <button type="submit" className="rounded-lg bg-[#145339] px-5 py-2 text-[12px] font-bold text-white">Create</button>
            </div>
          </form>
        </div>
      )}

      {/* Partner History Drawer */}
      {liveHistoryPartner && (
        <div className="absolute inset-0 z-40 flex justify-end bg-black/40">
          <div className="flex h-full w-full max-w-md flex-col bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b px-5 py-4">
              <div><h3 className="text-[15px] font-bold">{liveHistoryPartner.name} History</h3><p className="font-mono text-[11px] text-neutral-500">@{liveHistoryPartner.username}</p></div>
              <button onClick={() => setHistoryPartner(null)}><X className="h-5 w-5 text-neutral-400" /></button>
            </div>
            <div className="device-scroll flex-1 overflow-y-auto p-4 space-y-2.5">
              {state.orders.filter((o) => o.assignedPartnerId === liveHistoryPartner.id).map((o) => (
                <div key={o.id} className="rounded-xl border border-neutral-200 p-3 text-[12px] space-y-1">
                  <div className="flex justify-between font-bold"><span className="font-mono text-[#145339]">{o.orderNumber}</span><span>₹{o.grandTotal}</span></div>
                  <p>{o.customerName} · {o.address.area}</p>
                  <p className="flex items-center gap-1 text-[11px] text-emerald-700"><CheckCircle2 className="h-3.5 w-3.5" />{o.status} ({o.paymentMethod})</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Staff Modal */}
      {staffModalOpen && (
        <div className="absolute inset-0 z-40 flex items-center justify-center bg-black/45 p-4">
          <form onSubmit={(e) => { e.preventDefault(); const r = addStaffMember({ name: sName, phone: sPhone, username: sUser, password: sPass, role: sRole, permissions: sPerm }); if (!r.ok) { setSError(r.error ?? ''); return; } setStaffModalOpen(false); }} className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl space-y-3">
            <h3 className="font-display text-[17px] font-bold">Add Staff / Cashier</h3>
            <div className="grid grid-cols-2 gap-2.5 text-[12px]">
              <input required value={sName} onChange={(e) => setSName(e.target.value)} placeholder="Full Name" className="col-span-2 rounded border px-3 py-2" />
              <input required value={sPhone} onChange={(e) => setSPhone(e.target.value)} placeholder="Mobile" className="col-span-2 rounded border px-3 py-2" />
              <input required value={sUser} onChange={(e) => setSUser(e.target.value)} placeholder="Username" className="rounded border px-3 py-2 font-mono" />
              <input required value={sPass} onChange={(e) => setSPass(e.target.value)} placeholder="Password" className="rounded border px-3 py-2 font-mono" />
              <select value={sRole} onChange={(e) => setSRole(e.target.value as StaffMember['role'])} className="col-span-2 rounded border px-3 py-2 bg-white">
                <option>Cashier</option><option>Inventory Staff</option><option>Order Manager</option><option>Store Manager</option><option>Accounts Staff</option>
              </select>
              <input value={sPerm} onChange={(e) => setSPerm(e.target.value)} className="col-span-2 rounded border px-3 py-2" />
            </div>
            {sError && <p className="text-[12px] text-rose-600">{sError}</p>}
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setStaffModalOpen(false)} className="rounded-lg border px-4 py-2 text-[12px]">Cancel</button>
              <button type="submit" className="rounded-lg bg-[#145339] px-5 py-2 text-[12px] font-bold text-white">Create</button>
            </div>
          </form>
        </div>
      )}

      {/* Admin Order Details Modal */}
      {liveSelectedOrder && (
        <div className="absolute inset-0 z-40 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[1px]">
          <div className="flex max-h-[92%] w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
            <div className="flex shrink-0 items-center justify-between border-b border-neutral-200 bg-[#f7faf8] px-5 py-3.5">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-[14px] font-bold text-[#145339]">{liveSelectedOrder.orderNumber}</span>
                  <span className={`rounded-md px-2 py-0.5 text-[11px] font-bold ${
                    liveSelectedOrder.status === 'Cancelled'
                      ? 'bg-rose-100 text-rose-700'
                      : liveSelectedOrder.status === 'Delivered'
                      ? 'bg-emerald-100 text-emerald-800'
                      : 'bg-amber-100 text-amber-800'
                  }`}>
                    {liveSelectedOrder.status}
                  </span>
                </div>
                <p className="mt-0.5 text-[11.5px] text-neutral-500">
                  Placed {new Date(liveSelectedOrder.createdAt).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })} · {liveSelectedOrder.deliverySlot}
                </p>
              </div>
              <button
                onClick={() => setSelectedOrder(null)}
                className="rounded-lg p-1.5 text-neutral-400 hover:bg-neutral-200/70 hover:text-neutral-800"
                aria-label="Close order details"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="device-scroll flex-1 overflow-y-auto p-5 space-y-4">
              {/* Customer & Address */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-[12px]">
                <div className="rounded-xl border border-neutral-200 p-3 space-y-0.5">
                  <p className="text-[10.5px] font-bold uppercase tracking-wider text-neutral-400">Customer</p>
                  <p className="font-bold text-neutral-900">{liveSelectedOrder.customerName}</p>
                  <p className="text-neutral-600">{liveSelectedOrder.customerPhone}</p>
                  <p className="text-neutral-500">
                    {liveSelectedOrder.paymentMethod} · <span className="font-semibold text-neutral-700">{liveSelectedOrder.paymentStatus}</span>
                  </p>
                </div>
                <div className="rounded-xl border border-neutral-200 p-3 space-y-0.5">
                  <p className="text-[10.5px] font-bold uppercase tracking-wider text-neutral-400">Delivery Address</p>
                  <p className="font-semibold text-neutral-900">{liveSelectedOrder.address.label} · {liveSelectedOrder.address.recipient}</p>
                  <p className="text-neutral-600">{liveSelectedOrder.address.line1}</p>
                  <p className="text-neutral-500">{liveSelectedOrder.address.area} - {liveSelectedOrder.address.pincode}</p>
                </div>
              </div>

              {liveSelectedOrder.note && (
                <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-[12px] text-amber-900">
                  <strong>Customer Note:</strong> {liveSelectedOrder.note}
                </div>
              )}

              {/* Ordered Products Table */}
              <div className="overflow-hidden rounded-xl border border-neutral-200">
                <div className="bg-neutral-50 px-4 py-2 text-[11px] font-bold uppercase tracking-wider text-neutral-500 border-b border-neutral-200 flex justify-between">
                  <span>Ordered Products ({liveSelectedOrder.items.length})</span>
                  <span>Qty · {liveSelectedOrder.items.reduce((s, it) => s + it.quantity, 0)}</span>
                </div>
                <div className="divide-y divide-neutral-100">
                  {liveSelectedOrder.items.map((it) => (
                    <div key={it.variantId} className="flex items-center gap-3 px-4 py-2.5 text-[12.5px]">
                      <ProductPhoto src={it.imageUrl} crop={it.imageCrop} alt={it.name} className="h-12 w-12 rounded-lg border border-neutral-200 shrink-0" />
                      <div className="min-w-0 flex-1">
                        <p className="font-bold text-neutral-900 truncate">{it.name}</p>
                        <p className="text-[11px] text-neutral-500">
                          Pack: <strong>{it.variantLabel}</strong> · SKU: <span className="font-mono">{it.sku}</span> · GST {it.taxRate}%
                        </p>
                      </div>
                      <div className="text-right tabular-nums shrink-0">
                        <p className="text-[11.5px] text-neutral-600">
                          {it.quantity} × ₹{it.unitPrice}
                          {it.mrp > it.unitPrice && <span className="ml-1 line-through text-neutral-400">₹{it.mrp}</span>}
                        </p>
                        <p className="font-extrabold text-neutral-900">₹{it.lineTotal}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Bill Summary */}
              <div className="rounded-xl border border-neutral-200 bg-neutral-50/70 p-4 text-[12.5px] space-y-1.5 tabular-nums">
                <div className="flex justify-between text-neutral-600">
                  <span>Items Subtotal</span>
                  <span>₹{liveSelectedOrder.subtotal}</span>
                </div>
                {liveSelectedOrder.discount > 0 && (
                  <div className="flex justify-between font-semibold text-emerald-700">
                    <span>Discount {liveSelectedOrder.couponCode ? `(${liveSelectedOrder.couponCode})` : ''}</span>
                    <span>-₹{liveSelectedOrder.discount}</span>
                  </div>
                )}
                <div className="flex justify-between text-neutral-600">
                  <span>GST Tax</span>
                  <span>₹{liveSelectedOrder.taxTotal}</span>
                </div>
                <div className="flex justify-between text-neutral-600">
                  <span>Delivery Fee</span>
                  <span>{liveSelectedOrder.deliveryFee === 0 ? 'FREE' : `₹${liveSelectedOrder.deliveryFee}`}</span>
                </div>
                <div className="flex justify-between border-t border-neutral-200 pt-2 text-[15px] font-extrabold text-neutral-900">
                  <span>Grand Total</span>
                  <span>₹{liveSelectedOrder.grandTotal}</span>
                </div>
              </div>

              {/* Timeline Events */}
              {liveSelectedOrder.events.length > 0 && (
                <div className="space-y-1.5">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-neutral-400">Order History</p>
                  <div className="space-y-1.5 border-l-2 border-neutral-200 pl-3 text-[11.5px]">
                    {liveSelectedOrder.events.map((ev, i) => (
                      <div key={i}>
                        <p className="font-semibold text-neutral-800">{ev.status} <span className="font-normal text-neutral-500">· {ev.actor}</span></p>
                        <p className="text-neutral-500">{ev.note} ({new Date(ev.timestamp).toLocaleTimeString('en-IN', { timeStyle: 'short' })})</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Footer Actions */}
            <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-neutral-200 bg-white px-5 py-3">
              <button
                onClick={() => setSelectedOrder(null)}
                className="rounded-lg border border-neutral-300 px-4 py-2 text-[12px] font-semibold text-neutral-700 hover:bg-neutral-50"
              >
                Close
              </button>
              <div className="flex flex-wrap gap-2">
                {['Placed', 'Confirmed', 'Preparing'].includes(liveSelectedOrder.status) && (
                  <button
                    onClick={() => {
                      cancelOrder(liveSelectedOrder.id, 'Cancelled after item review by admin', 'Store Manager');
                    }}
                    className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-2 text-[12px] font-bold text-rose-700 hover:bg-rose-100"
                  >
                    Cancel Order
                  </button>
                )}
                {liveSelectedOrder.status === 'Placed' && (
                  <button
                    onClick={() => updateOrderStatus(liveSelectedOrder.id, 'Confirmed', 'Store Manager', 'Items verified and accepted by admin')}
                    className="rounded-lg bg-[#145339] px-5 py-2 text-[12px] font-bold text-white hover:bg-[#0e3d29]"
                  >
                    Accept Order
                  </button>
                )}
                {liveSelectedOrder.status === 'Confirmed' && (
                  <button
                    onClick={() => updateOrderStatus(liveSelectedOrder.id, 'Preparing', 'Store Manager')}
                    className="rounded-lg bg-[#145339] px-5 py-2 text-[12px] font-bold text-white"
                  >
                    Start Preparing
                  </button>
                )}
                {liveSelectedOrder.status === 'Preparing' && (
                  <button
                    onClick={() => updateOrderStatus(liveSelectedOrder.id, 'Packed', 'Store Manager')}
                    className="rounded-lg bg-[#145339] px-5 py-2 text-[12px] font-bold text-white"
                  >
                    Mark Packed
                  </button>
                )}
                {liveSelectedOrder.status === 'Packed' && (
                  <select
                    defaultValue=""
                    onChange={(e) => e.target.value && assignDeliveryPartner(liveSelectedOrder.id, e.target.value)}
                    className="rounded-lg border border-[#145339] bg-[#eef5f1] px-3 py-2 text-[12px] font-semibold"
                  >
                    <option value="">Assign Delivery Boy...</option>
                    {state.partners.filter((p) => p.active).map((p) => (
                      <option key={p.id} value={p.id}>{p.name} ({p.username})</option>
                    ))}
                  </select>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {reprintBill && <ThermalReceiptModal bill={reprintBill} onClose={() => setReprintBill(null)} />}
    </div>
  );
}
