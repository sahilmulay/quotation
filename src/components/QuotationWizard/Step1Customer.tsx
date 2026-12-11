import React, { useState, useRef, useEffect } from 'react';
import { Customer } from '../../types';
import { Building2, MapPin, Check } from 'lucide-react';

interface Step1CustomerProps {
  customerName: string;
  customerAddress: string;
  onUpdate: (fields: { customerName: string; customerAddress: string }) => void;
  savedCustomers: Customer[];
  onSaveNewCustomer?: (cust: Customer) => void;
}

export const Step1Customer: React.FC<Step1CustomerProps> = ({
  customerName,
  customerAddress,
  onUpdate,
  savedCustomers,
}) => {
  const [activeField, setActiveField] = useState<'name' | 'address' | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setActiveField(null);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const getFilteredCustomers = (query: string) => {
    const q = query.trim().toLowerCase();
    if (!q) return savedCustomers.slice(0, 6);
    return savedCustomers
      .filter(
        (c) =>
          c.name.toLowerCase().includes(q) ||
          c.address.toLowerCase().includes(q)
      )
      .slice(0, 8);
  };

  const nameMatches = activeField === 'name' ? getFilteredCustomers(customerName) : [];
  const addressMatches = activeField === 'address' ? getFilteredCustomers(customerAddress) : [];

  const handleSelectCustomer = (customer: Customer) => {
    onUpdate({
      customerName: customer.name,
      customerAddress: customer.address,
    });
    setActiveField(null);
  };

  const renderSuggestions = (matches: Customer[]) => {
    if (matches.length === 0) return null;

    return (
      <div className="mt-2 rounded-xl border border-sky-200 bg-white shadow-lg overflow-hidden divide-y divide-slate-100 max-h-56 overflow-y-auto z-20 relative">
        <div className="px-3 py-1.5 bg-sky-50/80 text-[10px] font-bold uppercase tracking-wider text-sky-700">
          Saved Customers
        </div>
        {matches.map((cust) => {
          const isExact =
            cust.name.trim().toLowerCase() === customerName.trim().toLowerCase() &&
            cust.address.trim().toLowerCase() === customerAddress.trim().toLowerCase();
          return (
            <button
              key={cust.id || `${cust.name}-${cust.address}`}
              type="button"
              onMouseDown={(e) => {
                e.preventDefault();
                handleSelectCustomer(cust);
              }}
              className="w-full text-left px-3.5 py-2.5 hover:bg-sky-50 active:bg-sky-100 transition flex items-start justify-between gap-2"
            >
              <div className="min-w-0 flex-1">
                <div className="font-bold text-slate-800 text-sm truncate">
                  {cust.name}
                </div>
                <div className="text-xs text-slate-500 line-clamp-2 mt-0.5">
                  {cust.address}
                </div>
              </div>
              {isExact && (
                <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              )}
            </button>
          );
        })}
      </div>
    );
  };

  return (
    <div ref={containerRef} className="space-y-4">
      {/* Single Divided Card: Customer Name & Customer Address */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200/80 divide-y divide-slate-100">
        {/* Top Section: Customer / Company Name */}
        <div className="p-4">
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5 flex items-center gap-1">
            <Building2 className="w-3.5 h-3.5 text-sky-600" />
            Customer / Company Name <span className="text-red-500">*</span>
          </label>
          <input
            type="text"
            required
            value={customerName}
            onFocus={() => setActiveField('name')}
            onChange={(e) => {
              onUpdate({ customerName: e.target.value, customerAddress });
              setActiveField('name');
            }}
            placeholder="e.g. Kirloskar Brothers Limited"
            className="w-full text-base font-semibold px-3.5 py-3 rounded-xl border border-slate-300 focus:ring-2 focus:ring-sky-500 focus:border-sky-500 bg-slate-50/50 transition outline-none"
          />
          {activeField === 'name' && renderSuggestions(nameMatches)}
        </div>

        {/* Bottom Section: Customer Address */}
        <div className="p-4">
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5 flex items-center gap-1">
            <MapPin className="w-3.5 h-3.5 text-sky-600" />
            Customer Address <span className="text-red-500">*</span>
          </label>
          <textarea
            rows={3}
            required
            value={customerAddress}
            onFocus={() => setActiveField('address')}
            onChange={(e) => {
              onUpdate({ customerName, customerAddress: e.target.value });
              setActiveField('address');
            }}
            placeholder="e.g. Plot No. 12, Kirloskarwadi, Dist. Sangli - 416308, Maharashtra"
            className="w-full text-sm px-3.5 py-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-sky-500 focus:border-sky-500 bg-slate-50/50 transition outline-none resize-none"
          />
          {activeField === 'address' && renderSuggestions(addressMatches)}
        </div>
      </div>
    </div>
  );
};
