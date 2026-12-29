import React from 'react';
import { BatteryFull, Lock, Signal, Wifi } from 'lucide-react';

interface DesktopMonitorProps {
  url: string;
  label?: string;
  heightClass?: string;
  maxWidthClass?: string;
  children: React.ReactNode;
  chromeAction?: React.ReactNode;
}

export function DesktopMonitor({
  url,
  label,
  heightClass = 'h-[700px]',
  maxWidthClass = 'w-full',
  children,
  chromeAction,
}: DesktopMonitorProps) {
  return (
    <div className={`flex flex-col items-center ${maxWidthClass}`}>
      {/* Monitor Chassis */}
      <div className="w-full rounded-[20px] bg-[#141715] p-[12px] pb-[15px] shadow-[0_32px_68px_-24px_rgba(10,16,12,0.5)] ring-1 ring-black/25">
        {/* Camera Dot Row */}
        <div className="flex items-center justify-center pb-[8px]">
          <span className="h-[6px] w-[6px] rounded-full bg-[#2c322e] ring-1 ring-white/10" />
        </div>

        {/* Display Panel */}
        <div className={`flex flex-col overflow-hidden rounded-[10px] bg-white ${heightClass}`}>
          {/* Clean Browser Chrome */}
          <div className="flex shrink-0 items-center justify-between gap-3 border-b border-neutral-200 bg-[#f6f7f5] px-4 py-2.5">
            <div className="flex items-center gap-1.5">
              <span className="h-3 w-3 rounded-full bg-[#e5a29b]" />
              <span className="h-3 w-3 rounded-full bg-[#e6c98a]" />
              <span className="h-3 w-3 rounded-full bg-[#9cc9a8]" />
            </div>

            <div className="flex min-w-0 flex-1 max-w-lg items-center gap-2 rounded-md border border-neutral-200/90 bg-white px-3 py-1 text-[13px] text-neutral-600">
              <Lock className="h-3.5 w-3.5 shrink-0 text-neutral-400" />
              <span className="truncate font-mono">{url}</span>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {chromeAction}
              {label && (
                <span className="hidden sm:inline text-[13px] font-medium text-neutral-500 whitespace-nowrap">
                  {label}
                </span>
              )}
            </div>
          </div>

          {/* Screen Viewport */}
          <div className="relative flex-1 min-h-0 overflow-hidden bg-white">
            {children}
          </div>
        </div>
      </div>

      {/* Matte Black Stand Neck */}
      <div
        className="h-12 w-[124px] bg-gradient-to-b from-[#0d100e] via-[#222623] to-[#131614] shadow-[inset_0_2px_6px_rgba(255,255,255,0.06)]"
        style={{ clipPath: 'polygon(12% 0%, 88% 0%, 100% 100%, 0% 100%)' }}
      />
      {/* Matte Black Stand Base */}
      <div className="h-[12px] w-[264px] rounded-full bg-gradient-to-b from-[#2b302d] via-[#171a18] to-[#0a0c0b] ring-1 ring-white/5 shadow-[0_14px_26px_-6px_rgba(10,14,12,0.45)]" />
    </div>
  );
}

interface MobileFrameProps {
  title?: string;
  heightClass?: string;
  widthClass?: string;
  children: React.ReactNode;
  statusTheme?: 'light' | 'dark';
}

export function MobileFrame({
  heightClass = 'h-[700px]',
  widthClass = 'w-[356px]',
  children,
  statusTheme = 'light',
}: MobileFrameProps) {
  const isDark = statusTheme === 'dark';

  return (
    <div className={`relative shrink-0 ${widthClass}`}>
      {/* Subtle Side Buttons */}
      <span className="absolute -left-[3px] top-[118px] h-7 w-[3px] rounded-l bg-[#2d322f]" />
      <span className="absolute -left-[3px] top-[156px] h-11 w-[3px] rounded-l bg-[#2d322f]" />
      <span className="absolute -left-[3px] top-[208px] h-11 w-[3px] rounded-l bg-[#2d322f]" />
      <span className="absolute -right-[3px] top-[148px] h-14 w-[3px] rounded-r bg-[#2d322f]" />

      {/* Titanium Chassis */}
      <div className="rounded-[44px] bg-[#161917] p-[10px] shadow-[0_28px_56px_-22px_rgba(12,24,18,0.45)] ring-1 ring-white/10">
        {/* Inner Display */}
        <div className={`relative flex flex-col overflow-hidden rounded-[34px] ${isDark ? 'bg-[#101814]' : 'bg-[#fbfcfb]'} ${heightClass}`}>
          {/* Top Status Bar & Dynamic Island */}
          <div className={`flex shrink-0 items-center justify-between px-6 pt-2.5 pb-1.5 text-[12px] font-semibold ${isDark ? 'text-white/90 bg-[#101814]' : 'text-neutral-900 bg-white'}`}>
            <span className="tabular-nums">9:41</span>
            <div className="h-[20px] w-[78px] rounded-full bg-[#0d100e]" />
            <div className="flex items-center gap-1">
              <Signal className="h-3.5 w-3.5" />
              <Wifi className="h-3.5 w-3.5" />
              <BatteryFull className="h-4 w-4" />
            </div>
          </div>

          {/* App Viewport */}
          <div className="relative flex-1 min-h-0 overflow-hidden flex flex-col">
            {children}
          </div>

          {/* Bottom Home Indicator */}
          <div className={`flex shrink-0 items-center justify-center py-2 ${isDark ? 'bg-[#101814]' : 'bg-white'}`}>
            <span className={`h-[4px] w-[104px] rounded-full ${isDark ? 'bg-white/30' : 'bg-neutral-900/20'}`} />
          </div>
        </div>
      </div>
    </div>
  );
}
