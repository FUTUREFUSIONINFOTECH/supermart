import { useState } from 'react';
import { Printer, X } from 'lucide-react';
import { PosBill } from '../../types/supermart';
import { SUPERMART_LOGO_URL } from '../../data/seedData';

interface ThermalReceiptModalProps {
  bill: PosBill;
  onClose: () => void;
}

function buildBarcodeBars(seed: string): number[] {
  const bars: number[] = [];
  for (let i = 0; i < seed.length; i++) {
    const code = seed.charCodeAt(i);
    bars.push((code % 3) + 1, ((code >> 2) % 2) + 1, ((code >> 4) % 3) + 1);
  }
  return bars;
}

export function ThermalReceiptModal({ bill, onClose }: ThermalReceiptModalProps) {
  const [paperWidth, setPaperWidth] = useState<'58mm' | '80mm'>('80mm');

  const mrpTotal = bill.items.reduce((s, it) => s + Math.max(it.mrp, it.unitPrice) * it.quantity, 0);
  const mrpSavings = Math.max(0, mrpTotal - bill.subtotal);
  const totalSavings = mrpSavings + bill.discount;
  const cgst = (bill.taxTotal / 2).toFixed(2);
  const sgst = (bill.taxTotal / 2).toFixed(2);
  const bars = buildBarcodeBars(bill.invoiceNumber);

  return (
    <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/50 p-3 backdrop-blur-[2px]">
      <div className="flex max-h-full w-full max-w-[420px] flex-col overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-2xl">
        <div className="flex shrink-0 items-center justify-between border-b border-neutral-200 px-4 py-3">
          <div>
            <h3 className="text-[14px] font-bold text-neutral-900">Tax Invoice Preview</h3>
            <p className="text-[11px] text-neutral-500">
              {bill.registerMode} · Cashier: {bill.cashierName}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex rounded-lg bg-neutral-100 p-0.5 text-[11px] font-semibold">
              <button
                onClick={() => setPaperWidth('58mm')}
                className={`rounded-md px-2.5 py-1 transition-colors ${
                  paperWidth === '58mm'
                    ? 'bg-white text-neutral-900 shadow-xs'
                    : 'text-neutral-500 hover:text-neutral-800'
                }`}
              >
                58mm
              </button>
              <button
                onClick={() => setPaperWidth('80mm')}
                className={`rounded-md px-2.5 py-1 transition-colors ${
                  paperWidth === '80mm'
                    ? 'bg-white text-neutral-900 shadow-xs'
                    : 'text-neutral-500 hover:text-neutral-800'
                }`}
              >
                80mm
              </button>
            </div>
            <button
              onClick={onClose}
              className="rounded-lg p-1.5 text-neutral-400 hover:bg-neutral-100 hover:text-neutral-700"
              aria-label="Close receipt"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="device-scroll flex-1 min-h-0 overflow-y-auto bg-neutral-100 px-4 py-5">
          <div
            id="thermal-receipt-print"
            className={`mx-auto h-auto bg-white font-mono text-[11px] leading-relaxed text-neutral-900 shadow-md border border-neutral-200 px-4 py-4 ${
              paperWidth === '58mm' ? 'w-[244px]' : 'w-[316px]'
            }`}
          >
            <div className="text-center border-b border-dashed border-neutral-400 pb-2.5">
              <img
                src={SUPERMART_LOGO_URL}
                alt="SuperMart logo"
                className="mx-auto mb-1.5 h-14 w-14 object-contain"
              />
              <p className="text-[15px] font-bold tracking-tight">SuperMart</p>
              <p className="text-[9.5px] text-neutral-600">12th Main, Indiranagar, Bengaluru</p>
              <p className="text-[9.5px] text-neutral-600">GSTIN: 29AABCS1429B1Z5</p>
              <p className="mt-1 text-[9.5px] font-bold tracking-wider uppercase text-neutral-800">
                Tax Invoice
              </p>
            </div>

            <div className="space-y-0.5 border-b border-dashed border-neutral-400 py-2 text-[10px]">
              <div className="flex justify-between">
                <span>Bill No</span>
                <span className="font-bold">{bill.invoiceNumber}</span>
              </div>
              <div className="flex justify-between">
                <span>Counter</span>
                <span>{bill.registerMode}</span>
              </div>
              <div className="flex justify-between">
                <span>Cashier</span>
                <span>{bill.cashierName}</span>
              </div>
              <div className="flex justify-between">
                <span>Date</span>
                <span>{new Date(bill.createdAt).toLocaleString('en-IN', { dateStyle: 'short', timeStyle: 'short' })}</span>
              </div>
              {bill.customerPhone && (
                <div className="flex justify-between">
                  <span>Customer</span>
                  <span>{bill.customerPhone}</span>
                </div>
              )}
            </div>

            <div className="border-b border-dashed border-neutral-400 py-2">
              <div className="grid grid-cols-12 gap-1 pb-1 font-bold text-[9.5px] border-b border-neutral-200">
                <span className="col-span-6">Item</span>
                <span className="col-span-2 text-right">Qty</span>
                <span className="col-span-2 text-right">Rate</span>
                <span className="col-span-2 text-right">Amt</span>
              </div>
              <div className="pt-1.5 space-y-1.5">
                {bill.items.map((it) => (
                  <div key={it.variantId} className="text-[9.5px]">
                    <p className="font-semibold truncate">
                      {it.name} ({it.variantLabel})
                    </p>
                    <div className="grid grid-cols-12 gap-1 text-neutral-700 tabular-nums">
                      <span className="col-span-6 text-[9px] text-neutral-500">
                        {it.mrp > it.unitPrice ? `MRP ₹${it.mrp}` : `GST ${it.taxRate}%`}
                      </span>
                      <span className="col-span-2 text-right">{it.quantity}</span>
                      <span className="col-span-2 text-right">₹{it.unitPrice}</span>
                      <span className="col-span-2 text-right font-semibold text-neutral-900">
                        ₹{it.lineTotal}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-1 py-2 text-[10px] tabular-nums border-b border-dashed border-neutral-400">
              <div className="flex justify-between">
                <span>Items ({bill.items.reduce((s, i) => s + i.quantity, 0)}) Subtotal</span>
                <span>₹{bill.subtotal.toFixed(2)}</span>
              </div>
              {bill.discount > 0 && (
                <div className="flex justify-between">
                  <span>Bill Discount</span>
                  <span>-₹{bill.discount.toFixed(2)}</span>
                </div>
              )}
              <div className="flex justify-between text-neutral-600">
                <span>CGST</span>
                <span>₹{cgst}</span>
              </div>
              <div className="flex justify-between text-neutral-600">
                <span>SGST</span>
                <span>₹{sgst}</span>
              </div>
              {bill.rounding !== 0 && (
                <div className="flex justify-between text-neutral-600">
                  <span>Round Off</span>
                  <span>{bill.rounding > 0 ? `+₹${bill.rounding.toFixed(2)}` : `-₹${Math.abs(bill.rounding).toFixed(2)}`}</span>
                </div>
              )}
              <div className="flex justify-between text-[13px] font-bold pt-1.5 mt-1 border-t border-neutral-300">
                <span>NET TOTAL</span>
                <span>₹{bill.grandTotal.toFixed(2)}</span>
              </div>
              <div className="flex justify-between pt-1">
                <span>Payment Mode</span>
                <span className="font-bold">{bill.paymentMethod}</span>
              </div>
              {bill.paymentMethod === 'Cash' && bill.cashReceived !== undefined && (
                <>
                  <div className="flex justify-between">
                    <span>Cash Tendered</span>
                    <span>₹{bill.cashReceived.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between font-bold">
                    <span>Change Returned</span>
                    <span>₹{(bill.changeDue ?? 0).toFixed(2)}</span>
                  </div>
                </>
              )}
            </div>

            {totalSavings > 0 && (
              <div className="border-b border-dashed border-neutral-400 py-1.5 text-center text-[10px] font-bold">
                You saved ₹{totalSavings.toFixed(0)} on this bill
              </div>
            )}

            <div className="pt-3 flex flex-col items-center gap-1.5">
              <div className="flex h-8 items-stretch gap-[1.5px]" aria-hidden="true">
                {bars.map((w, idx) => (
                  <span
                    key={idx}
                    style={{ width: `${w}px` }}
                    className={idx % 2 === 0 ? 'bg-neutral-900' : 'bg-transparent'}
                  />
                ))}
              </div>
              <span className="text-[9px] tracking-[0.2em] text-neutral-500">
                {bill.invoiceNumber}
              </span>
              <p className="pt-1 text-center text-[9.5px] text-neutral-600 leading-snug">
                Thank you for shopping at SuperMart.
                <br />
                Exchange within 7 days with original bill.
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 border-t border-neutral-200 px-5 py-3.5 bg-white">
          <button
            onClick={() => window.print()}
            className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[var(--brand)] py-2.5 text-[12.5px] font-bold text-white hover:bg-[var(--brand-hover)] transition-colors"
          >
            <Printer className="h-4 w-4" />
            Print {paperWidth} Receipt
          </button>
          <button
            onClick={onClose}
            className="rounded-xl border border-neutral-200 bg-white px-4 py-2.5 text-[12.5px] font-semibold text-neutral-700 hover:bg-neutral-50"
          >
            New Bill
          </button>
        </div>
      </div>
    </div>
  );
}
