
export type DemoViewMode =
  | 'customer-web'
  | 'customer-app'
  | 'admin'
  | 'pos-barcode'
  | 'pos-touch'
  | 'delivery';

export type OrderStatus =
  | 'Placed'
  | 'Confirmed'
  | 'Preparing'
  | 'Packed'
  | 'Assigned'
  | 'Accepted by Partner'
  | 'Picked Up'
  | 'Out for Delivery'
  | 'Delivered'
  | 'Cancelled';

export type PaymentMethod = 'Online' | 'COD' | 'Cash' | 'UPI' | 'Card';
export type PaymentStatus = 'Paid' | 'Pending Collection' | 'Failed' | 'Refunded';
export type SettlementStatus = 'Pending' | 'Settled' | 'Not Applicable';

export type ShippingMethodId = 'express' | 'standard' | 'scheduled' | 'pickup';

export interface ShippingOption {
  id: ShippingMethodId;
  label: string;
  description: string;
  baseFee: number;
  freeAbove: number;
}

export interface StudioGalleryItem {
  id: string;
  name: string;
  imageUrl: string;
}

export type StockMovementType =
  | 'Opening'
  | 'Purchase'
  | 'Order Reserved'
  | 'Reservation Released'
  | 'Online Sale'
  | 'POS Sale'
  | 'Adjustment'
  | 'Damaged'
  | 'Returned';

export interface ImageCrop {
  position: string;
  scale?: number;
}

export interface Category {
  id: string;
  name: string;
  shortName: string;
  imageUrl: string;
  imageCrop?: ImageCrop;
  description?: string;
  accentBg: string;
  accentText: string;
  sortOrder: number;
}

export interface ProductVariant {
  id: string;
  productId: string;
  label: string;
  sku: string;
  barcode: string;
  unit: string;
  packSize: string;
  mrp: number;
  sellingPrice: number;
  costPrice?: number;
  taxRate: number;
  onHand: number;
  reserved: number;
  reorderLevel: number;
  expiryDate?: string;
}

export interface Product {
  id: string;
  categoryId: string;
  name: string;
  brand: string;
  description: string;
  imageUrl: string;
  imageCrop?: ImageCrop;
  bgTint: string;
  isVariableWeight?: boolean;
  weightPolicy?: string;
  isBestSeller?: boolean;
  isNewArrival?: boolean;
  tags?: string[];
  rating: number;
  reviewCount: number;
  active: boolean;
  variants: ProductVariant[];
}

export interface CartItem {
  productId: string;
  variantId: string;
  quantity: number;
}

export interface Address {
  id: string;
  label: string;
  recipient: string;
  phone: string;
  line1: string;
  area: string;
  pincode: string;
  serviceable: boolean;
  isDefault?: boolean;
}

export interface CustomerProfile {
  id: string;
  name: string;
  phone: string;
  email: string;
  tier: 'Silver' | 'Gold' | 'Platinum';
  loyaltyPoints: number;
  walletBalance: number;
  totalOrders: number;
  lifetimeSpend: number;
  memberSince: string;
}

export interface Coupon {
  code: string;
  title: string;
  description: string;
  discountAmount: number;
  minOrder: number;
  tag: string;
}

export interface OrderItemSnapshot {
  productId: string;
  variantId: string;
  name: string;
  variantLabel: string;
  sku: string;
  imageUrl: string;
  imageCrop?: ImageCrop;
  bgTint: string;
  quantity: number;
  unitPrice: number;
  mrp: number;
  taxRate: number;
  lineTotal: number;
  isVariableWeight?: boolean;
  estimatedWeight?: string;
  finalWeight?: string;
}

export interface OrderEvent {
  status: OrderStatus;
  timestamp: string;
  note: string;
  actor: string;
}

export interface Order {
  id: string;
  orderNumber: string;
  customerId?: string;
  customerName: string;
  customerPhone: string;
  address: Address;
  shippingMethod?: ShippingMethodId;
  deliverySlot: string;
  note?: string;
  items: OrderItemSnapshot[];
  subtotal: number;
  mrpTotal?: number;
  discount: number;
  couponCode?: string;
  taxTotal: number;
  deliveryFee: number;
  grandTotal: number;
  paymentMethod: 'Online' | 'COD';
  paymentStatus: PaymentStatus;
  paymentRef?: string;
  settlementStatus: SettlementStatus;
  status: OrderStatus;
  assignedPartnerId?: string;
  packageCount?: number;
  storeLocation?: string;
  otpCode: string;
  otpAttempts: number;
  otpMaxAttempts: number;
  otpVerifiedAt?: string;
  codCollectedAmount?: number;
  createdAt: string;
  updatedAt: string;
  events: OrderEvent[];
}

export interface PosBillItem {
  productId: string;
  variantId: string;
  name: string;
  variantLabel: string;
  sku: string;
  barcode: string;
  imageUrl?: string;
  imageCrop?: ImageCrop;
  quantity: number;
  mrp: number;
  unitPrice: number;
  taxRate: number;
  lineTotal: number;
}

export interface PosBill {
  id: string;
  invoiceNumber: string;
  registerMode: 'Barcode POS' | 'Touch POS';
  cashierName: string;
  cashierUsername?: string;
  customerPhone?: string;
  items: PosBillItem[];
  subtotal: number;
  discount: number;
  taxTotal: number;
  rounding: number;
  grandTotal: number;
  paymentMethod: 'Cash' | 'UPI' | 'Card';
  cashReceived?: number;
  changeDue?: number;
  createdAt: string;
}

export interface HeldPosBill {
  id: string;
  label: string;
  customerPhone: string;
  items: PosBillItem[];
  discount: number;
  heldAt: string;
}

export interface DeliveryPartner {
  id: string;
  name: string;
  phone: string;
  username: string;
  password: string;
  vehicle: string;
  vehicleNumber: string;
  available: boolean;
  active: boolean;
  completedDeliveries: number;
  avgMinutes: number;
  codOutstanding: number;
  commissionPending: number;
  commissionSettled: number;
  pointsBalance: number;
  lastLoginAt?: string;
}

export interface StockMovement {
  id: string;
  variantId: string;
  sku: string;
  productName: string;
  variantLabel: string;
  type: StockMovementType;
  delta: number;
  balanceAfter: number;
  reference: string;
  reason: string;
  actor: string;
  timestamp: string;
}

export interface CommissionEntry {
  id: string;
  partnerId: string;
  orderNumber: string;
  rule: string;
  amount: number;
  points: number;
  status: 'Calculated' | 'Approved' | 'Payable' | 'Settled';
  createdAt: string;
}

export interface SettlementRecord {
  id: string;
  partnerId: string;
  partnerName: string;
  type: 'COD Handover' | 'Commission Payout';
  amount: number;
  reference: string;
  actor: string;
  createdAt: string;
}

export interface AuditLog {
  id: string;
  actor: string;
  role: string;
  action: string;
  entity: string;
  summary: string;
  timestamp: string;
}

export interface ShiftState {
  isOpen: boolean;
  cashierName: string;
  cashierUsername: string;
  openedAt: string;
  openingFloat: number;
  cashSales: number;
  upiSales: number;
  cardSales: number;
  billsCount: number;
  lastCountedCash?: number;
  lastVariance?: number;
}

export interface StaffMember {
  id: string;
  name: string;
  phone: string;
  username: string;
  password: string;
  role:
    | 'Owner / Admin'
    | 'Store Manager'
    | 'Order Manager'
    | 'Inventory Staff'
    | 'Cashier'
    | 'Accounts Staff';
  permissions: string;
  active: boolean;
  lastLoginAt?: string;
}

export interface DailySalesPoint {
  day: string;
  online: number;
  pos: number;
  orders: number;
}

export interface AppState {
  categories: Category[];
  products: Product[];
  addresses: Address[];
  customers: CustomerProfile[];
  activeCustomerId: string;
  customerLoggedIn: boolean;
  coupons: Coupon[];
  recentSearches: string[];
  salesTrend: DailySalesPoint[];
  orders: Order[];
  posBills: PosBill[];
  heldBills: HeldPosBill[];
  partners: DeliveryPartner[];
  stockMovements: StockMovement[];
  commissions: CommissionEntry[];
  settlements: SettlementRecord[];
  auditLogs: AuditLog[];
  staff: StaffMember[];
  shift: ShiftState;
  wishlist: string[];
  customerCart: CartItem[];
  activePartnerId: string;
  partnerLoggedIn: boolean;
  commissionPerDelivery: number;
  pointsPerDelivery: number;
  freeDeliveryThreshold: number;
  deliveryFee: number;
}
