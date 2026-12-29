import { useState } from 'react';
import {
  Barcode,
  Bike,
  Globe,
  LayoutDashboard,
  LayoutGrid,
  Mail,
  MessageCircle,
  Monitor,
  RotateCcw,
  Smartphone,
} from 'lucide-react';
import { StoreProvider, THEME_OPTIONS, useStore } from './store/StoreContext';
import { DemoViewMode } from './types/supermart';
import { DesktopMonitor, MobileFrame } from './components/frames/DeviceFrames';
import { CustomerWebsite } from './components/apps/CustomerWebsite';
import { CustomerApp } from './components/apps/CustomerApp';
import { ShopAdminApp } from './components/apps/ShopAdminApp';
import { BarcodePosApp } from './components/apps/BarcodePosApp';
import { TouchPosApp } from './components/apps/TouchPosApp';
import { DeliveryPartnerApp } from './components/apps/DeliveryPartnerApp';

const VIEWS: {
  id: DemoViewMode;
  label: string;
  device: 'Desktop Monitor' | 'Mobile App';
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'customer-web', label: 'Customer Web', device: 'Desktop Monitor', icon: Monitor },
  { id: 'customer-app', label: 'Customer App', device: 'Mobile App', icon: Smartphone },
  { id: 'admin', label: 'Shop Admin', device: 'Desktop Monitor', icon: LayoutDashboard },
  { id: 'pos-barcode', label: 'Barcode POS', device: 'Desktop Monitor', icon: Barcode },
  { id: 'pos-touch', label: 'Touch POS', device: 'Desktop Monitor', icon: LayoutGrid },
  { id: 'delivery', label: 'Delivery App', device: 'Mobile App', icon: Bike },
];

function ShowcaseShell() {
  const { state, lang, setLang, theme, setTheme, toast, clearToast, resetDemo } = useStore();
  const [view, setView] = useState<DemoViewMode>('customer-web');

  const activeOrders = state.orders.filter(
    (o) => o.status !== 'Delivered' && o.status !== 'Cancelled'
  );

  return (
    <div className="flex min-h-screen flex-col bg-[#eceef0] text-[#14171a]">
      {/* Clean 3-Zone Top Switcher Bar */}
      <header className="sticky top-0 z-30 border-b border-neutral-200 bg-white">
        <div className="mx-auto flex max-w-[1520px] items-center justify-between gap-4 px-5 py-2.5">
          {/* Left: Brand Wordmark */}
          <div className="flex items-center gap-2.5 shrink-0">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--brand)] font-display text-[14px] font-extrabold text-white transition-colors">
              S
            </span>
            <span className="font-display text-[15px] font-extrabold tracking-tight text-neutral-900 whitespace-nowrap">
              {lang === 'ta' ? 'சூப்பர்மார்ட் 360' : 'SuperMart 360'}
            </span>
          </div>

          {/* Center: 6 Separate Standalone Screen Tabs */}
          <nav
            className="flex items-center gap-1 overflow-x-auto device-scroll-hide"
            aria-label="Application screens"
          >
            {VIEWS.map((item) => {
              const Icon = item.icon;
              const active = view === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setView(item.id)}
                  className={`flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-[12.5px] font-semibold whitespace-nowrap transition-colors ${
                    active
                      ? 'bg-[var(--brand)] text-white'
                      : 'text-neutral-600 hover:bg-neutral-100 hover:text-neutral-900'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Right: 1-Swatch Theme Dots + Language + Reset */}
          <div className="flex items-center gap-2.5 shrink-0">
            <div
              className="flex items-center gap-1.5 rounded-lg border border-neutral-200 bg-neutral-50 px-2 py-1.5"
              title="App theme color"
            >
              {THEME_OPTIONS.map((opt) => {
                const active = theme === opt.id;
                return (
                  <button
                    key={opt.id}
                    onClick={() => setTheme(opt.id)}
                    aria-label={opt.label}
                    title={opt.label}
                    style={{ backgroundColor: opt.swatch }}
                    className={`h-4 w-4 rounded-full transition-transform ${
                      active ? 'scale-110 ring-2 ring-offset-1 ring-neutral-900' : 'opacity-70 hover:opacity-100'
                    }`}
                  />
                );
              })}
            </div>

            <div className="flex items-center overflow-hidden rounded-lg border border-neutral-200 bg-neutral-50 p-0.5 text-[11.5px] font-semibold">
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
              onClick={resetDemo}
              className="flex shrink-0 items-center gap-1.5 rounded-lg border border-neutral-200 bg-white px-2.5 py-1.5 text-[12px] font-semibold text-neutral-700 hover:bg-neutral-50 whitespace-nowrap"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset
            </button>
          </div>
        </div>
      </header>

      {/* Main Dedicated Single-Device Canvas */}
      <main className="mx-auto flex w-full max-w-[1480px] flex-1 flex-col items-center justify-center px-5 py-6">
        {view === 'customer-web' && (
          <DesktopMonitor
            url="https://shop.supermart360.in"
            label="Customer Website"
            heightClass="h-[720px]"
            maxWidthClass="w-full"
          >
            <CustomerWebsite />
          </DesktopMonitor>
        )}

        {view === 'customer-app' && (
          <div className="flex flex-col items-center">
            <MobileFrame widthClass="w-[392px]" heightClass="h-[740px]">
              <CustomerApp />
            </MobileFrame>
          </div>
        )}

        {view === 'admin' && (
          <DesktopMonitor
            url="https://admin.supermart360.in"
            label="Shop & Stock Admin"
            heightClass="h-[720px]"
            maxWidthClass="w-full"
          >
            <ShopAdminApp />
          </DesktopMonitor>
        )}

        {view === 'pos-barcode' && (
          <DesktopMonitor
            url="https://admin.supermart360.in/pos/barcode"
            label="Barcode POS · USB HID"
            heightClass="h-[720px]"
            maxWidthClass="w-full"
          >
            <BarcodePosApp />
          </DesktopMonitor>
        )}

        {view === 'pos-touch' && (
          <DesktopMonitor
            url="https://admin.supermart360.in/pos/touch"
            label="Touchscreen POS"
            heightClass="h-[720px]"
            maxWidthClass="w-full"
          >
            <TouchPosApp />
          </DesktopMonitor>
        )}

        {view === 'delivery' && (
          <div className="flex flex-col items-center gap-4">
            <MobileFrame
              widthClass="w-[392px]"
              heightClass="h-[740px]"
              statusTheme={state.partnerLoggedIn ? 'dark' : 'dark'}
            >
              <DeliveryPartnerApp />
            </MobileFrame>

            {/* Quiet Demo Testing Note (Only for testing OTP handover) */}
            {activeOrders.length > 0 && (
              <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-[12px] text-neutral-600">
                <span className="font-medium text-neutral-500">
                  Demo OTP (masked from Admin in production):
                </span>
                {activeOrders.slice(0, 3).map((o) => (
                  <span key={o.id} className="font-mono text-neutral-800">
                    {o.orderNumber} → <strong className="text-[var(--brand)]">{o.otpCode}</strong>
                  </span>
                ))}
              </div>
            )}
          </div>
        )}
      </main>

      {/* Future Fusion Info Tech Contact & Branding Footer */}
      <footer className="border-t border-black/10 bg-white/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-[1480px] flex-wrap items-center justify-between gap-4 px-5 py-3.5">
          {/* Custom Blue-Cyan Interlocking FF Brand Mark */}
          <div className="flex items-center gap-3">
            <svg
              viewBox="0 0 64 56"
              className="h-10 w-11 shrink-0"
              aria-label="Future Fusion Info Tech logo"
            >
              <defs>
                <linearGradient id="ffGradA" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#00d2ff" />
                  <stop offset="55%" stopColor="#0052d4" />
                  <stop offset="100%" stopColor="#002b99" />
                </linearGradient>
                <linearGradient id="ffGradB" x1="0%" y1="100%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#0039a6" />
                  <stop offset="55%" stopColor="#0066ff" />
                  <stop offset="100%" stopColor="#00e1ff" />
                </linearGradient>
              </defs>
              {/* Left sweeping F stroke */}
              <path
                d="M 8 10 C 8 5, 16 3, 28 3 L 28 11 C 20 11, 15 13, 15 20 C 15 27, 22 33, 29 41 L 24 49 C 12 37, 4 27, 4 17 C 4 13, 6 11, 8 10 Z"
                fill="url(#ffGradA)"
              />
              {/* Right interlocking F ribbon */}
              <path
                d="M 33 15 C 33 7, 42 3, 56 3 L 56 12 C 46 12, 41 15, 41 21 L 41 37 C 41 47, 34 53, 25 53 C 20 53, 17 51, 15 48 L 23 43 C 25 45, 29 46, 31 43 C 33 41, 33 38, 33 35 L 33 15 Z"
                fill="url(#ffGradB)"
              />
              {/* Center connecting bridge */}
              <path
                d="M 14 28 C 19 22, 29 20, 48 20 L 45 28 C 30 28, 22 29, 17 34 Z"
                fill="url(#ffGradA)"
              />
            </svg>
            <div className="border-l-2 border-[#0052d4] pl-3 leading-none">
              <p className="font-display text-[14px] font-extrabold tracking-tight text-[#0039a6] uppercase">
                Future Fusion Info Tech
              </p>
              <p className="mt-1 text-[11px] font-medium tracking-wide text-[#0052d4]">
                connecting ideas...
              </p>
            </div>
          </div>

          {/* Clickable Contact Links */}
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-[12.5px] font-semibold text-neutral-700">
            <a
              href="mailto:futurefusioninfotech@gmail.com"
              className="flex items-center gap-1.5 hover:text-[#0052d4] transition-colors"
            >
              <Mail className="h-3.5 w-3.5 text-[#0052d4]" />
              <span>futurefusioninfotech@gmail.com</span>
            </a>
            <a
              href="https://wa.me/919500553499"
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-1.5 hover:text-emerald-700 transition-colors"
            >
              <MessageCircle className="h-3.5 w-3.5 text-emerald-600" />
              <span>95005 53499</span>
            </a>
            <a
              href="https://futurefusioninfotech.com/"
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-1.5 hover:text-[#0052d4] transition-colors"
            >
              <Globe className="h-3.5 w-3.5 text-[#0052d4]" />
              <span>futurefusioninfotech.com</span>
            </a>
          </div>
        </div>
      </footer>

      {/* Non-Blocking Toast Notification */}
      {toast && (
        <div
          onClick={clearToast}
          className={`fixed bottom-5 right-5 z-50 cursor-pointer rounded-xl px-4 py-2.5 text-[13px] font-semibold text-white shadow-lg transition-all ${
            toast.tone === 'error'
              ? 'bg-rose-700'
              : toast.tone === 'info'
              ? 'bg-neutral-900'
              : 'bg-[var(--brand-dark)]'
          }`}
        >
          {toast.text}
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <StoreProvider>
      <ShowcaseShell />
    </StoreProvider>
  );
}
