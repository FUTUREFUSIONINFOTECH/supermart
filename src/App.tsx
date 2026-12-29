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
import { FUTURE_FUSION_LOGO_URL, SUPERMART_LOGO_URL } from './data/seedData';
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
          {/* Left: Brand Logo & Wordmark */}
          <div className="flex items-center gap-2.5 shrink-0">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-neutral-200 bg-white p-0.5 shadow-xs">
              <img
                src={SUPERMART_LOGO_URL}
                alt="SuperMart logo"
                className="h-full w-full object-contain"
              />
            </span>
            <div className="leading-tight">
              <span className="block font-display text-[15px] font-extrabold tracking-tight text-neutral-900 whitespace-nowrap">
                {lang === 'ta' ? 'சூப்பர்மார்ட் 360' : 'SuperMart'}
              </span>
              <span className="hidden sm:block text-[10.5px] font-medium text-neutral-500 whitespace-nowrap">
                Shop Smart... Live Better...
              </span>
            </div>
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
          {/* Future Fusion Info Tech Official Logo */}
          <a
            href="https://futurefusioninfotech.com/"
            target="_blank"
            rel="noreferrer"
            className="flex items-center shrink-0 rounded-lg bg-white px-1 py-0.5"
            aria-label="Future Fusion Info Tech"
          >
            <img
              src={FUTURE_FUSION_LOGO_URL}
              alt="Future Fusion Info Tech — connecting ideas..."
              className="h-12 w-auto max-w-[260px] object-contain"
            />
          </a>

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
