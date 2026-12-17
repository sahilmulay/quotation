import React from 'react';
import { ShieldCheck, Package, Truck, CreditCard, Clock, Calendar, Percent } from 'lucide-react';
import { formatCurrency, numberToWordsIndian } from '../../utils/formatters';

interface Step4TermsProps {
  warranty: string;
  packingForwarding: string;
  freight: string;
  paymentTerms: string;
  validity: string;
  deliveryPeriod: string;
  gstRate: number;
  subtotal: number;
  onUpdate: (fields: {
    warranty: string;
    packingForwarding: string;
    freight: string;
    paymentTerms: string;
    validity: string;
    deliveryPeriod: string;
    gstRate: number;
  }) => void;
}

export const Step4Terms: React.FC<Step4TermsProps> = ({
  warranty,
  packingForwarding,
  freight,
  paymentTerms,
  validity,
  deliveryPeriod,
  gstRate,
  subtotal,
  onUpdate,
}) => {
  const gstAmount = Math.round((subtotal * (gstRate || 0)) / 100);
  const grandTotal = subtotal; // Total without GST, since GST is extra as per quotation terms

  const handleField = (key: string, val: any) => {
    onUpdate({
      warranty,
      packingForwarding,
      freight,
      paymentTerms,
      validity,
      deliveryPeriod,
      gstRate,
      [key]: val,
    });
  };

  return (
    <div className="space-y-4">
      {/* Banner */}
      <div className="flex items-center space-x-2.5 bg-white border border-neutral-200 rounded-2xl p-3.5">
        <div className="w-8 h-8 rounded-xl bg-neutral-900 text-white flex items-center justify-center font-bold">
          4
        </div>
        <div>
          <h3 className="font-bold text-neutral-900 text-sm">Terms & Tax Summary</h3>
          <p className="text-xs text-neutral-500">Commercial conditions and tax settings (GST is Extra)</p>
        </div>
      </div>

      {/* Live Financial Summary Card - Clean White Design */}
      <div className="bg-white rounded-2xl p-4 border border-neutral-200 space-y-3">
        <div className="flex items-center justify-between border-b border-neutral-100 pb-2.5">
          <span className="text-xs font-semibold uppercase tracking-wider text-neutral-500">Total Products Amount (Basic)</span>
          <span className="text-base font-bold text-neutral-900 tracking-tight">₹{formatCurrency(subtotal)}</span>
        </div>

        <div className="flex items-center justify-between border-b border-neutral-100 pb-2.5">
          <div className="flex items-center gap-1.5">
            <span className="text-xs font-semibold uppercase tracking-wider text-neutral-700">GST ({gstRate}%)</span>
            <span className="text-[10px] px-2 py-0.5 rounded-md bg-neutral-100 text-neutral-700 border border-neutral-200 font-semibold">
              Extra as Applicable
            </span>
          </div>
          <span className="text-sm font-bold text-neutral-800">₹{formatCurrency(gstAmount)}</span>
        </div>

        <div className="flex items-baseline justify-between pt-1 bg-neutral-50 p-3 rounded-xl border border-neutral-200">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-neutral-800 block">Total Quotation Value</span>
            <span className="text-[11px] text-neutral-500 italic line-clamp-1 max-w-[200px] sm:max-w-xs mt-0.5">
              {numberToWordsIndian(grandTotal)}
            </span>
          </div>
          <div className="text-right">
            <span className="text-2xl font-bold text-neutral-900 tracking-tight">
              ₹{formatCurrency(grandTotal)}
            </span>
            <span className="block text-[10px] text-neutral-500 font-medium mt-0.5">+ GST Extra</span>
          </div>
        </div>
      </div>

      {/* Commercial Terms Form */}
      <div className="bg-white rounded-2xl p-4 border border-neutral-200 space-y-4">
        {/* GST Rate Selector */}
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-neutral-600 mb-1.5 flex items-center gap-1">
            <Percent className="w-3.5 h-3.5 text-neutral-500" />
            GST Tax Percentage <span className="text-red-500">*</span>
          </label>
          <div className="grid grid-cols-5 gap-2">
            {[0, 5, 12, 18, 28].map((rate) => (
              <button
                key={rate}
                type="button"
                onClick={() => handleField('gstRate', rate)}
                className={`py-2 rounded-xl text-xs font-semibold border transition active:scale-95 ${
                  gstRate === rate
                    ? 'bg-neutral-900 border-neutral-900 text-white'
                    : 'bg-white border-neutral-200 text-neutral-700 hover:bg-neutral-50'
                }`}
              >
                {rate}%
              </button>
            ))}
          </div>
        </div>

        {/* Warranty */}
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-neutral-600 mb-1.5 flex items-center gap-1">
            <ShieldCheck className="w-3.5 h-3.5 text-neutral-500" />
            Warranty
          </label>
          <input
            type="text"
            value={warranty}
            onChange={(e) => handleField('warranty', e.target.value)}
            placeholder="e.g. 12 Months against manufacturing defects"
            className="w-full text-xs font-semibold px-3 py-2 rounded-xl border border-neutral-300 text-neutral-900 focus:ring-1 focus:ring-neutral-900 focus:border-neutral-900 bg-white outline-none"
          />
          <div className="flex flex-wrap gap-1 mt-1.5">
            {['12 Months', '18 Months', '6 Months', 'No Warranty'].map((opt) => (
              <button
                key={opt}
                type="button"
                onClick={() => handleField('warranty', opt)}
                className="text-[11px] px-2 py-0.5 rounded-md bg-neutral-100 text-neutral-700 hover:bg-neutral-200 transition"
              >
                {opt}
              </button>
            ))}
          </div>
        </div>

        {/* Packing & Forwarding */}
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-neutral-600 mb-1.5 flex items-center gap-1">
            <Package className="w-3.5 h-3.5 text-neutral-500" />
            Packing & Forwarding
          </label>
          <input
            type="text"
            value={packingForwarding}
            onChange={(e) => handleField('packingForwarding', e.target.value)}
            placeholder="e.g. Included in above rates"
            className="w-full text-xs font-semibold px-3 py-2 rounded-xl border border-neutral-300 text-neutral-900 focus:ring-1 focus:ring-neutral-900 focus:border-neutral-900 bg-white outline-none"
          />
          <div className="flex flex-wrap gap-1 mt-1.5">
            {['Included', 'Extra at actual', '2% Extra', '3% Extra'].map((opt) => (
              <button
                key={opt}
                type="button"
                onClick={() => handleField('packingForwarding', opt)}
                className="text-[11px] px-2 py-0.5 rounded-md bg-neutral-100 text-neutral-700 hover:bg-neutral-200 transition"
              >
                {opt}
              </button>
            ))}
          </div>
        </div>

        {/* Freight */}
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-neutral-600 mb-1.5 flex items-center gap-1">
            <Truck className="w-3.5 h-3.5 text-neutral-500" />
            Freight
          </label>
          <input
            type="text"
            value={freight}
            onChange={(e) => handleField('freight', e.target.value)}
            placeholder="e.g. Extra / To Pay"
            className="w-full text-xs font-semibold px-3 py-2 rounded-xl border border-neutral-300 text-neutral-900 focus:ring-1 focus:ring-neutral-900 focus:border-neutral-900 bg-white outline-none"
          />
          <div className="flex flex-wrap gap-1 mt-1.5">
            {['Extra / To Pay', 'Included / Door Delivery', 'At Actual'].map((opt) => (
              <button
                key={opt}
                type="button"
                onClick={() => handleField('freight', opt)}
                className="text-[11px] px-2 py-0.5 rounded-md bg-neutral-100 text-neutral-700 hover:bg-neutral-200 transition"
              >
                {opt}
              </button>
            ))}
          </div>
        </div>

        {/* Payment Terms */}
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-neutral-600 mb-1.5 flex items-center gap-1">
            <CreditCard className="w-3.5 h-3.5 text-neutral-500" />
            Payment Terms
          </label>
          <input
            type="text"
            value={paymentTerms}
            onChange={(e) => handleField('paymentTerms', e.target.value)}
            placeholder="e.g. 100% Against Delivery"
            className="w-full text-xs font-semibold px-3 py-2 rounded-xl border border-neutral-300 text-neutral-900 focus:ring-1 focus:ring-neutral-900 focus:border-neutral-900 bg-white outline-none"
          />
          <div className="flex flex-wrap gap-1 mt-1.5">
            {['100% against delivery', '30% Adv, 70% against delivery', '100% Advance', '30 Days Credit'].map((opt) => (
              <button
                key={opt}
                type="button"
                onClick={() => handleField('paymentTerms', opt)}
                className="text-[11px] px-2 py-0.5 rounded-md bg-neutral-100 text-neutral-700 hover:bg-neutral-200 transition"
              >
                {opt}
              </button>
            ))}
          </div>
        </div>

        {/* Delivery Period & Validity Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {/* Delivery Period */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-neutral-600 mb-1.5 flex items-center gap-1">
              <Clock className="w-3.5 h-3.5 text-neutral-500" />
              Delivery Period
            </label>
            <input
              type="text"
              value={deliveryPeriod}
              onChange={(e) => handleField('deliveryPeriod', e.target.value)}
              placeholder="e.g. 1 to 2 Weeks"
              className="w-full text-xs font-semibold px-3 py-2 rounded-xl border border-neutral-300 text-neutral-900 focus:ring-1 focus:ring-neutral-900 focus:border-neutral-900 bg-white outline-none"
            />
            <div className="flex flex-wrap gap-1 mt-1.5">
              {['1 to 2 Weeks', '2 to 3 Weeks', 'Ready Stock'].map((opt) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => handleField('deliveryPeriod', opt)}
                  className="text-[11px] px-2 py-0.5 rounded-md bg-neutral-100 text-neutral-700 hover:bg-neutral-200 transition"
                >
                  {opt}
                </button>
              ))}
            </div>
          </div>

          {/* Validity */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-neutral-600 mb-1.5 flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5 text-neutral-500" />
              Offer Validity
            </label>
            <input
              type="text"
              value={validity}
              onChange={(e) => handleField('validity', e.target.value)}
              placeholder="e.g. 30 Days"
              className="w-full text-xs font-semibold px-3 py-2 rounded-xl border border-neutral-300 text-neutral-900 focus:ring-1 focus:ring-neutral-900 focus:border-neutral-900 bg-white outline-none"
            />
            <div className="flex flex-wrap gap-1 mt-1.5">
              {['30 Days', '15 Days', '45 Days'].map((opt) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => handleField('validity', opt)}
                  className="text-[11px] px-2 py-0.5 rounded-md bg-neutral-100 text-neutral-700 hover:bg-neutral-200 transition"
                >
                  {opt}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
