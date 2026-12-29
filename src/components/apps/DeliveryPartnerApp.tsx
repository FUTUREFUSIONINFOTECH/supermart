import { useState } from 'react';
import {
  Bike,
  CheckCircle2,
  ClipboardList,
  Eye,
  EyeOff,
  History,
  KeyRound,
  LogOut,
  MapPin,
  Navigation,
  PackageCheck,
  ShieldCheck,
  User,
  Wallet,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
} from 'recharts';
import { useStore } from '../../store/StoreContext';
import { ProductPhoto } from '../ui/ProductPhoto';

const SUPERMART_LOGO_URL = `${import.meta.env.BASE_URL}assets/aistudio/supermartlogo.jpeg`;

type PartnerTab = 'tasks' | 'history' | 'earnings' | 'profile';

export function DeliveryPartnerApp() {
  const {
    state,
    loginDeliveryPartner,
    logoutDeliveryPartner,
    togglePartnerAvailability,
    partnerAcceptOrder,
    partnerRejectOrder,
    partnerConfirmPickup,
    partnerStartDelivery,
    partnerVerifyOtpAndComplete,
  } = useStore();

  const [username, setUsername] = useState('arun.dlv');
  const [password, setPassword] = useState('arun@123');
  const [showPass, setShowPass] = useState(false);
  const [loginError, setLoginError] = useState('');

  const [tab, setTab] = useState<PartnerTab>('tasks');
  const [otpInput, setOtpInput] = useState('');
  const [otpError, setOtpError] = useState('');
  const [activeOtpOrderId, setActiveOtpOrderId] = useState<string | null>(null);

  const partner =
    state.partners.find((p) => p.id === state.activePartnerId) ?? state.partners[0];

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');
    const res = loginDeliveryPartner(username, password);
    if (!res.ok) setLoginError(res.error ?? 'Sign in failed');
  };

  if (!state.partnerLoggedIn) {
    return (
      <div className="flex flex-1 min-h-0 flex-col bg-[#0f2419] text-white">
        <div className="flex flex-1 flex-col justify-center px-5 py-6 overflow-y-auto device-scroll">
          <div className="mx-auto flex h-16 w-16 items-center justify-center overflow-hidden rounded-2xl border border-white/15 bg-white shadow-sm">
            <img
              src={SUPERMART_LOGO_URL}
              alt="SuperMart logo"
              className="h-full w-full object-contain p-1"
            />
          </div>
          <h2 className="mt-3 text-center font-display text-[20px] font-extrabold tracking-tight">
            SuperMart Rider
          </h2>
          <p className="mt-1 text-center text-[12px] text-emerald-200/80">
            Sign in with the login created by Shop Admin
          </p>

          <form onSubmit={handleLogin} className="mt-5 space-y-3">
            <div>
              <label className="block text-[11px] font-semibold text-emerald-100/80 mb-1">
                Username
              </label>
              <input
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="arun.dlv"
                className="w-full rounded-xl border border-white/15 bg-white/10 px-3.5 py-2.5 font-mono text-[13px] text-white placeholder:text-white/40 outline-none focus:border-emerald-300"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-emerald-100/80 mb-1">
                Password
              </label>
              <div className="relative">
                <input
                  required
                  type={showPass ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-xl border border-white/15 bg-white/10 py-2.5 pl-3.5 pr-10 font-mono text-[13px] text-white placeholder:text-white/40 outline-none focus:border-emerald-300"
                />
                <button
                  type="button"
                  onClick={() => setShowPass((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-white/60 hover:text-white"
                >
                  {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {loginError && (
              <p className="rounded-lg bg-rose-500/20 border border-rose-400/30 px-3 py-2 text-[11px] text-rose-100">
                {loginError}
              </p>
            )}

            <button
              type="submit"
              className="w-full rounded-xl bg-emerald-400 py-3 text-[13px] font-extrabold text-[#0f2419] hover:bg-emerald-300 transition-colors"
            >
              Sign In to Delivery App
            </button>
          </form>

          {/* Dynamic Accounts Created in Shop Admin */}
          <div className="mt-6 border-t border-white/10 pt-4">
            <p className="mb-2 flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-emerald-200/70">
              <KeyRound className="h-3 w-3" />
              Active accounts (tap to fill)
            </p>
            <div className="space-y-1.5">
              {state.partners.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => {
                    setUsername(p.username);
                    setPassword(p.password);
                    setLoginError('');
                  }}
                  className="flex w-full items-center justify-between rounded-lg bg-white/5 px-3 py-2 text-left text-[11px] hover:bg-white/10 transition-colors"
                >
                  <div>
                    <p className="font-semibold text-white">{p.name}</p>
                    <p className="font-mono text-[10px] text-emerald-200/80">
                      {p.username} / {p.password}
                    </p>
                  </div>
                  <span
                    className={`text-[10px] font-semibold ${
                      p.active ? 'text-emerald-300' : 'text-rose-300'
                    }`}
                  >
                    {p.active ? 'Active' : 'Suspended'}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  const assignedOrders = state.orders.filter(
    (o) =>
      o.assignedPartnerId === partner.id &&
      o.status !== 'Delivered' &&
      o.status !== 'Cancelled'
  );
  const completedOrders = state.orders.filter(
    (o) => o.assignedPartnerId === partner.id && o.status === 'Delivered'
  );

  const handleOtpSubmit = (orderId: string, isCod: boolean, amount: number) => {
    setOtpError('');
    const res = partnerVerifyOtpAndComplete(orderId, otpInput, isCod ? amount : 0);
    if (!res.ok) {
      setOtpError(res.error ?? 'Invalid OTP');
      return;
    }
    setOtpInput('');
    setActiveOtpOrderId(null);
  };

  return (
    <div className="flex flex-1 min-h-0 flex-col bg-[#f4f6f4] text-[#141916]">
      {/* Dark Emerald Partner Header */}
      <header className="shrink-0 bg-[#0f2419] px-4 py-3 text-white">
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-white">
              <img
                src={SUPERMART_LOGO_URL}
                alt="SuperMart logo"
                className="h-full w-full object-contain p-0.5"
              />
            </div>
            <div className="min-w-0">
            <p className="text-[11px] text-emerald-300 font-mono truncate">
              @{partner.username} · {partner.vehicleNumber}
            </p>
            <h3 className="font-display text-[15px] font-bold truncate">{partner.name}</h3>
            </div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              onClick={() => togglePartnerAvailability(partner.id)}
              className={`rounded-lg px-2.5 py-1 text-[11px] font-bold ${
                partner.available
                  ? 'bg-emerald-400 text-[#0f2419]'
                  : 'bg-white/15 text-white/80'
              }`}
            >
              {partner.available ? 'Online' : 'Offline'}
            </button>
            <button
              onClick={logoutDeliveryPartner}
              title="Logout"
              className="rounded-lg bg-white/10 p-1.5 text-white hover:bg-white/20"
            >
              <LogOut className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <div className="device-scroll flex-1 min-h-0 overflow-y-auto p-3.5 space-y-3">
        {tab === 'tasks' && (
          <>
            <div className="grid grid-cols-2 gap-2.5 tabular-nums">
              <div className="rounded-xl border border-neutral-200 bg-white p-3">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-neutral-500">
                  COD To Handover
                </p>
                <p className="mt-0.5 text-[18px] font-extrabold text-amber-800">
                  ₹{partner.codOutstanding}
                </p>
              </div>
              <div className="rounded-xl border border-neutral-200 bg-white p-3">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-neutral-500">
                  Comm Pending
                </p>
                <p className="mt-0.5 text-[18px] font-extrabold text-[#145339]">
                  ₹{partner.commissionPending}
                </p>
              </div>
            </div>

            {assignedOrders.length === 0 ? (
              <div className="rounded-2xl border border-neutral-200 bg-white p-8 text-center">
                <PackageCheck className="mx-auto h-9 w-9 text-neutral-300" />
                <p className="mt-2 text-[13px] font-bold text-neutral-800">
                  No active deliveries right now
                </p>
                <p className="mt-1 text-[11px] text-neutral-500">
                  Assign a packed order to <strong>{partner.name}</strong> from Shop Admin.
                </p>
              </div>
            ) : (
              assignedOrders.map((o) => {
                const isCod = o.paymentMethod === 'COD';
                const otpOpen = activeOtpOrderId === o.id;
                return (
                  <div
                    key={o.id}
                    className="rounded-2xl border border-neutral-200 bg-white p-3.5 space-y-3 shadow-xs"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-mono text-[12px] font-bold text-[#145339]">
                          {o.orderNumber}
                        </p>
                        <p className="text-[14px] font-bold text-neutral-900">{o.customerName}</p>
                        <p className="text-[11px] text-neutral-500">{o.customerPhone}</p>
                      </div>
                      <span className="text-[11px] font-bold text-neutral-700 bg-neutral-100 rounded-md px-2 py-0.5">
                        {o.status}
                      </span>
                    </div>

                    {/* Clear COD vs Prepaid Instruction */}
                    <div
                      className={`rounded-xl px-3 py-2 text-[12px] font-bold flex items-center justify-between ${
                        isCod
                          ? 'bg-amber-50 border border-amber-200 text-amber-900'
                          : 'bg-emerald-50 border border-emerald-200 text-emerald-900'
                      }`}
                    >
                      <span>
                        {isCod ? `Collect Cash: ₹${o.grandTotal}` : 'Paid – Do not collect'}
                      </span>
                      <span className="text-[10px] font-semibold opacity-80">
                        {o.packageCount ?? 1} bag(s)
                      </span>
                    </div>

                    {/* Real Item Thumbnails */}
                    <div className="flex items-center gap-1.5">
                      {o.items.slice(0, 4).map((it) => (
                        <ProductPhoto
                          key={it.variantId}
                          src={it.imageUrl}
                          crop={it.imageCrop}
                          alt={it.name}
                          className="h-10 w-10 rounded-lg border border-neutral-100"
                        />
                      ))}
                      <span className="ml-1 text-[11px] text-neutral-500">
                        {o.items.length} item(s) · {o.storeLocation ?? 'Bay A2'}
                      </span>
                    </div>

                    {/* Stylized SVG Delivery Route & Distance Preview */}
                    <div className="overflow-hidden rounded-xl border border-neutral-200 bg-[#f0f5f2]">
                      <div className="relative h-[86px] w-full">
                        <svg
                          viewBox="0 0 320 86"
                          className="h-full w-full"
                          preserveAspectRatio="none"
                          aria-label="Route map preview"
                        >
                          <defs>
                            <pattern
                              id={`grid-${o.id}`}
                              width="20"
                              height="20"
                              patternUnits="userSpaceOnUse"
                            >
                              <path
                                d="M 20 0 L 0 0 0 20"
                                fill="none"
                                stroke="#d6e2dc"
                                strokeWidth="0.8"
                              />
                            </pattern>
                          </defs>
                          <rect width="320" height="86" fill={`url(#grid-${o.id})`} />
                          {/* Main roads */}
                          <path
                            d="M 0 58 Q 85 52, 160 44 T 320 28"
                            fill="none"
                            stroke="#ffffff"
                            strokeWidth="6"
                          />
                          <path
                            d="M 118 0 L 128 86"
                            fill="none"
                            stroke="#ffffff"
                            strokeWidth="4"
                          />
                          <path
                            d="M 235 0 L 218 86"
                            fill="none"
                            stroke="#ffffff"
                            strokeWidth="3.5"
                          />
                          {/* Active Route Line */}
                          <path
                            d="M 44 62 C 102 62, 134 24, 198 30 C 234 33, 250 28, 276 28"
                            fill="none"
                            stroke="#145339"
                            strokeWidth="3"
                            strokeDasharray="6 4"
                            strokeLinecap="round"
                          />
                          {/* Store Pin */}
                          <circle cx="44" cy="62" r="8" fill="#0f2419" />
                          <circle cx="44" cy="62" r="3" fill="#6ee7b7" />
                          {/* Customer Pin */}
                          <circle cx="276" cy="28" r="9" fill="#145339" fillOpacity="0.2" />
                          <circle cx="276" cy="28" r="5" fill="#145339" />
                          <circle cx="276" cy="28" r="2" fill="#ffffff" />
                        </svg>
                        <div className="pointer-events-none absolute left-2.5 top-2 rounded-md bg-white/95 px-2 py-0.5 text-[10px] font-bold text-[#0f2419] shadow-xs">
                          {o.storeLocation ?? 'Bay A2'} → {o.address.area}
                        </div>
                        <div className="pointer-events-none absolute right-2.5 bottom-2 rounded-md bg-[#0f2419]/90 px-2 py-0.5 text-[10px] font-semibold text-emerald-200 tabular-nums">
                          {o.status === 'Out for Delivery' ? '1.4 km · 6 min' : '2.8 km · 12 min'}
                        </div>
                      </div>
                      <div className="flex items-start gap-2 bg-white px-2.5 py-2 text-[11px] text-neutral-600 border-t border-neutral-100">
                        <MapPin className="h-3.5 w-3.5 shrink-0 text-[#145339] mt-0.5" />
                        <span>
                          {o.address.line1}, {o.address.area} - {o.address.pincode}
                        </span>
                      </div>
                    </div>

                    {/* Step Actions */}
                    {o.status === 'Assigned' && (
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          onClick={() => partnerRejectOrder(o.id, 'Partner unavailable')}
                          className="rounded-xl border border-rose-200 bg-rose-50 py-2.5 text-[12px] font-bold text-rose-700"
                        >
                          Reject
                        </button>
                        <button
                          onClick={() => partnerAcceptOrder(o.id)}
                          className="rounded-xl bg-[#145339] py-2.5 text-[12px] font-bold text-white"
                        >
                          Accept Order
                        </button>
                      </div>
                    )}

                    {o.status === 'Accepted by Partner' && (
                      <button
                        onClick={() => partnerConfirmPickup(o.id)}
                        className="w-full rounded-xl bg-[#145339] py-2.5 text-[12px] font-bold text-white"
                      >
                        Confirm Store Pickup ({o.storeLocation ?? 'Bay A2'})
                      </button>
                    )}

                    {o.status === 'Picked Up' && (
                      <button
                        onClick={() => partnerStartDelivery(o.id)}
                        className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#0f2419] py-2.5 text-[12px] font-bold text-white"
                      >
                        <Navigation className="h-3.5 w-3.5" />
                        Start Out for Delivery
                      </button>
                    )}

                    {o.status === 'Out for Delivery' && !otpOpen && (
                      <button
                        onClick={() => {
                          setActiveOtpOrderId(o.id);
                          setOtpInput('');
                          setOtpError('');
                        }}
                        className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#145339] py-2.5 text-[12px] font-bold text-white"
                      >
                        <ShieldCheck className="h-4 w-4" />
                        Enter Customer OTP to Deliver
                      </button>
                    )}

                    {otpOpen && (
                      <div className="rounded-xl border border-[#145339]/30 bg-[#eef5f1] p-3 space-y-2.5">
                        <p className="text-[11px] font-bold text-[#0f2419]">
                          Enter 4-digit OTP from customer
                        </p>
                        <input
                          value={otpInput}
                          maxLength={4}
                          onChange={(e) => setOtpInput(e.target.value.replace(/\D/g, ''))}
                          placeholder="0000"
                          className="w-full rounded-lg border border-neutral-300 bg-white py-2 text-center font-mono text-[20px] font-bold tracking-[0.4em] outline-none focus:border-[#145339]"
                        />
                        {otpError && (
                          <p className="text-[11px] font-semibold text-rose-600">{otpError}</p>
                        )}
                        <div className="grid grid-cols-2 gap-2">
                          <button
                            onClick={() => setActiveOtpOrderId(null)}
                            className="rounded-lg border border-neutral-300 bg-white py-2 text-[12px] font-semibold"
                          >
                            Cancel
                          </button>
                          <button
                            onClick={() => handleOtpSubmit(o.id, isCod, o.grandTotal)}
                            className="rounded-lg bg-[#145339] py-2 text-[12px] font-bold text-white"
                          >
                            Verify & Finish
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </>
        )}

        {tab === 'history' && (
          <div className="space-y-2.5">
            <h4 className="font-display text-[14px] font-bold text-neutral-900">
              Completed Deliveries ({completedOrders.length})
            </h4>
            {completedOrders.length === 0 ? (
              <p className="py-10 text-center text-[12px] text-neutral-500">
                No completed deliveries yet.
              </p>
            ) : (
              completedOrders.map((o) => (
                <div
                  key={o.id}
                  className="rounded-xl border border-neutral-200 bg-white p-3 space-y-1 text-[12px]"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono font-bold text-[#145339]">{o.orderNumber}</span>
                    <span className="font-bold tabular-nums">₹{o.grandTotal}</span>
                  </div>
                  <p className="font-semibold text-neutral-800">{o.customerName}</p>
                  <p className="flex items-center gap-1 text-[11px] text-emerald-700">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    OTP verified · {o.paymentMethod}
                  </p>
                </div>
              ))
            )}
          </div>
        )}

        {tab === 'earnings' && (
          <div className="space-y-3">
            <div className="rounded-xl bg-[#0f2419] p-4 text-white tabular-nums">
              <p className="text-[11px] text-emerald-200">Commission Pending Payout</p>
              <p className="mt-1 font-display text-[26px] font-extrabold">
                ₹{partner.commissionPending}
              </p>
              <div className="mt-2 flex justify-between border-t border-white/10 pt-2 text-[11px] text-emerald-100/80">
                <span>Settled: ₹{partner.commissionSettled}</span>
                <span>Points: {partner.pointsBalance} pts</span>
              </div>
            </div>

            {/* Weekly Earnings Trend Chart */}
            <div className="rounded-xl border border-neutral-200 bg-white p-3">
              <div className="mb-2 flex items-center justify-between">
                <p className="text-[12px] font-bold text-neutral-800">Daily Payout Trend</p>
                <span className="text-[10px] font-semibold text-[#145339]">Last 7 days</span>
              </div>
              <div className="h-[130px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={[
                      { day: 'Mon', amt: 150 },
                      { day: 'Tue', amt: 210 },
                      { day: 'Wed', amt: 180 },
                      { day: 'Thu', amt: 240 },
                      { day: 'Fri', amt: 270 },
                      { day: 'Sat', amt: 330 },
                      { day: 'Sun', amt: Math.max(120, partner.commissionPending) },
                    ]}
                    margin={{ top: 4, right: 4, left: 4, bottom: 0 }}
                  >
                    <XAxis
                      dataKey="day"
                      axisLine={false}
                      tickLine={false}
                      tick={{ fontSize: 10, fill: '#6b7280' }}
                    />
                    <Tooltip
                      cursor={{ fill: '#eef5f1' }}
                      formatter={(val) => [`₹${val}`, 'Earned']}
                      contentStyle={{
                        borderRadius: '10px',
                        border: '1px solid #e5e7eb',
                        fontSize: '11px',
                        padding: '6px 8px',
                      }}
                    />
                    <Bar dataKey="amt" fill="#145339" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="space-y-2">
              <p className="text-[12px] font-bold text-neutral-800">Commission Ledger</p>
              {state.commissions
                .filter((c) => c.partnerId === partner.id)
                .map((c) => (
                  <div
                    key={c.id}
                    className="flex items-center justify-between rounded-xl border border-neutral-200 bg-white px-3 py-2.5 text-[12px]"
                  >
                    <div>
                      <p className="font-mono font-bold text-[#145339]">{c.orderNumber}</p>
                      <p className="text-[10px] text-neutral-500">{c.status}</p>
                    </div>
                    <div className="text-right tabular-nums">
                      <p className="font-bold text-neutral-900">₹{c.amount}</p>
                      <p className="text-[10px] text-neutral-500">+{c.points} pts</p>
                    </div>
                  </div>
                ))}
            </div>
          </div>
        )}

        {tab === 'profile' && (
          <div className="space-y-3">
            <div className="rounded-2xl border border-neutral-200 bg-white p-4 space-y-2.5 text-[12px]">
              <div className="flex items-center gap-3 pb-2 border-b border-neutral-100">
                <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#eef5f1] text-[#145339] font-bold text-[15px]">
                  {partner.name.charAt(0)}
                </span>
                <div>
                  <p className="text-[14px] font-bold text-neutral-900">{partner.name}</p>
                  <p className="font-mono text-[11px] text-neutral-500">@{partner.username}</p>
                </div>
              </div>
              <div className="flex justify-between">
                <span className="text-neutral-500">Phone</span>
                <span className="font-semibold">{partner.phone}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-neutral-500">Vehicle</span>
                <span className="font-semibold">
                  {partner.vehicle} ({partner.vehicleNumber})
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-neutral-500">Total Deliveries</span>
                <span className="font-bold tabular-nums">{partner.completedDeliveries}</span>
              </div>
            </div>
            <button
              onClick={logoutDeliveryPartner}
              className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 py-2.5 text-[12px] font-bold text-rose-700"
            >
              <LogOut className="h-4 w-4" />
              Sign Out
            </button>
          </div>
        )}
      </div>

      {/* Bottom Tabs */}
      <div className="grid shrink-0 grid-cols-4 border-t border-neutral-200 bg-white px-1 py-1.5">
        {[
          { id: 'tasks', label: `Tasks${assignedOrders.length ? ` (${assignedOrders.length})` : ''}`, icon: ClipboardList },
          { id: 'history', label: 'History', icon: History },
          { id: 'earnings', label: 'Earnings', icon: Wallet },
          { id: 'profile', label: 'Profile', icon: User },
        ].map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setTab(item.id as PartnerTab)}
              className={`flex flex-col items-center py-1 text-[11px] font-semibold ${
                active ? 'text-[#145339]' : 'text-neutral-500'
              }`}
            >
              <Icon className="h-4 w-4" />
              <span className="mt-0.5 whitespace-nowrap">{item.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
