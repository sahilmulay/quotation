import React, { useState, useRef, useEffect } from 'react';
import { Customer } from '../../types';
import { Building2, Check } from 'lucide-react';

interface Step1CustomerProps {
  customerName: string;
  customerAddress: string;
  onUpdate: (fields: { customerName: string; customerAddress: string }) => void;
  savedCustomers: Customer[];
  onSaveNewCustomer?: (cust: Customer) => void;
}

function combineNameAndAddress(name: string, address: string): string {
  const n = name || '';
  const a = address || '';
  if (n && a) return `${n}\n${a}`;
  return n || a;
}

function parseRawText(text: string): { name: string; address: string } {
  const normalized = text.replace(/\r\n/g, '\n');
  const lines = normalized.split('\n');
  const name = (lines[0] || '').trim();
  const address = lines.slice(1).join('\n').trim();
  return { name, address };
}

export const Step1Customer: React.FC<Step1CustomerProps> = ({
  customerName,
  customerAddress,
  onUpdate,
  savedCustomers,
}) => {
  const [rawText, setRawText] = useState<string>(() =>
    combineNameAndAddress(customerName, customerAddress)
  );
  const [showSuggestions, setShowSuggestions] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const parsed = parseRawText(rawText);
    if (parsed.name !== customerName.trim() || parsed.address !== customerAddress.trim()) {
      setRawText(combineNameAndAddress(customerName, customerAddress));
    }
  }, [customerName, customerAddress]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const isTypingAddressLine = rawText.includes('\n');
  const firstLineQuery = (rawText.split('\n')[0] || '').trim().toLowerCase();

  const matches =
    showSuggestions && !isTypingAddressLine
      ? (firstLineQuery
          ? savedCustomers.filter(
              (c) =>
                c.name.toLowerCase().includes(firstLineQuery) ||
                c.address.toLowerCase().includes(firstLineQuery)
            )
          : savedCustomers
        ).slice(0, 8)
      : [];

  const handleTextChange = (value: string) => {
    setRawText(value);
    const parsed = parseRawText(value);
    onUpdate({
      customerName: parsed.name,
      customerAddress: parsed.address,
    });
    setShowSuggestions(!value.includes('\n'));
  };

  const handleSelectCustomer = (customer: Customer) => {
    const combined = combineNameAndAddress(customer.name, customer.address);
    setRawText(combined);
    onUpdate({
      customerName: customer.name,
      customerAddress: customer.address,
    });
    setShowSuggestions(false);
  };

  return (
    <div ref={containerRef} className="space-y-4">
      <div className="bg-white rounded-2xl border border-neutral-200 p-4">
        <label className="block text-xs font-semibold uppercase tracking-wider text-neutral-600 mb-1.5 flex items-center gap-1.5">
          <Building2 className="w-3.5 h-3.5 text-neutral-500" />
          <span>Customer Name & Address</span>
          <span className="text-red-500">*</span>
        </label>

        <textarea
          rows={4}
          required
          value={rawText}
          onFocus={() => {
            if (!rawText.includes('\n')) setShowSuggestions(true);
          }}
          onChange={(e) => handleTextChange(e.target.value)}
          placeholder={'Kirloskar Brothers Limited\nPlot No. 12, Kirloskarwadi, Dist. Sangli (Optional)'}
          className="w-full text-sm font-medium px-3.5 py-3 rounded-xl border border-neutral-300 text-neutral-900 placeholder-neutral-400 focus:ring-1 focus:ring-neutral-900 focus:border-neutral-900 bg-white transition outline-none resize-y leading-relaxed"
        />

        <p className="mt-2 text-[11px] text-neutral-500">
          Type Customer Name on line 1, then press <span className="font-semibold text-neutral-700">Enter</span> to optionally add Address on the next line.
        </p>

        {matches.length > 0 && (
          <div className="mt-2.5 rounded-xl border border-neutral-200 bg-white shadow-sm overflow-hidden divide-y divide-neutral-100 max-h-56 overflow-y-auto z-20 relative">
            <div className="px-3 py-1.5 bg-neutral-50 text-[10px] font-bold uppercase tracking-wider text-neutral-500">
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
                  className="w-full text-left px-3.5 py-2.5 hover:bg-neutral-50 active:bg-neutral-100 transition flex items-start justify-between gap-2"
                >
                  <div className="min-w-0 flex-1">
                    <div className="font-semibold text-neutral-900 text-sm truncate">
                      {cust.name}
                    </div>
                    {cust.address && (
                      <div className="text-xs text-neutral-500 line-clamp-2 mt-0.5">
                        {cust.address}
                      </div>
                    )}
                  </div>
                  {isExact && (
                    <Check className="w-4 h-4 text-neutral-900 shrink-0 mt-0.5" />
                  )}
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
