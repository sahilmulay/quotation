import React, { useState } from 'react';
import { QuotationItem } from '../../types';
import { Plus, Trash2, Layers, Sparkles, AlertCircle, X, Check } from 'lucide-react';
import { formatCurrency } from '../../utils/formatters';

interface Step3LineItemsProps {
  items: QuotationItem[];
  onUpdateItems: (items: QuotationItem[]) => void;
}

const POPULAR_ITEMS_STORAGE_KEY = 'apex_popular_items';

const DEFAULT_PRESETS = [
  'VFD Control Panel 5 HP',
  'PLC Automation Panel',
  'Digital Temperature Controller',
  'AC Drive 3-Phase',
  'RTD PT-100 Sensor',
  'Installation & Commissioning Charges',
  'Panel Wiring & Testing Charges',
];

function loadPresets(): string[] {
  try {
    const raw = localStorage.getItem(POPULAR_ITEMS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed.filter((item): item is string => typeof item === 'string' && item.trim().length > 0);
      }
    }
  } catch {
    // fallback to defaults
  }
  return DEFAULT_PRESETS;
}

export const Step3LineItems: React.FC<Step3LineItemsProps> = ({
  items,
  onUpdateItems,
}) => {
  const [presets, setPresets] = useState<string[]>(loadPresets);
  const [showAddPreset, setShowAddPreset] = useState(false);
  const [newPresetName, setNewPresetName] = useState('');

  const savePresets = (updated: string[]) => {
    setPresets(updated);
    try {
      localStorage.setItem(POPULAR_ITEMS_STORAGE_KEY, JSON.stringify(updated));
    } catch {
      // ignore storage errors
    }
  };

  const handleSaveNewPreset = () => {
    const trimmed = newPresetName.trim();
    if (!trimmed) return;
    if (!presets.some((p) => p.toLowerCase() === trimmed.toLowerCase())) {
      savePresets([...presets, trimmed]);
    }
    setNewPresetName('');
    setShowAddPreset(false);
  };
  const handleAddItem = (presetDescription?: string) => {
    // If there is only 1 item and it is empty, fill it instead of creating a 2nd item
    if (
      items.length === 1 &&
      !items[0].description.trim() &&
      (!items[0].unitRate || items[0].unitRate === 0)
    ) {
      const updated = [
        {
          ...items[0],
          description: presetDescription || '',
        },
      ];
      onUpdateItems(updated);
      return;
    }

    const newItem: QuotationItem = {
      id: `item-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
      srNo: items.length + 1,
      description: presetDescription || '',
      quantity: 1,
      unitRate: 0,
      amount: 0,
    };
    onUpdateItems([...items, newItem]);
  };

  const handleRemoveItem = (index: number) => {
    const updated = items
      .filter((_, i) => i !== index)
      .map((item, i) => ({
        ...item,
        srNo: i + 1,
      }));
    onUpdateItems(updated);
  };

  const handleItemChange = (index: number, field: keyof QuotationItem, value: any) => {
    const updated = [...items];
    const item = { ...updated[index], [field]: value };

    if (field === 'quantity' || field === 'unitRate') {
      const qty = field === 'quantity' ? Number(value) || 0 : item.quantity;
      const rate = field === 'unitRate' ? Number(value) || 0 : item.unitRate;
      item.amount = qty * rate;
    }

    updated[index] = item;
    onUpdateItems(updated);
  };

  const subtotal = items.reduce((sum, item) => sum + (Number(item.amount) || 0), 0);
  const hasIncompletePrices = items.some(
    (it) => it.description.trim().length > 0 && (!it.unitRate || it.unitRate <= 0)
  );

  return (
    <div className="space-y-4">
      {/* Banner */}
      <div className="flex items-center justify-between bg-white border border-neutral-200 rounded-2xl p-3.5">
        <div className="flex items-center space-x-2.5">
          <div className="w-8 h-8 rounded-xl bg-neutral-900 text-white flex items-center justify-center font-bold">
            3
          </div>
          <div>
            <h3 className="font-bold text-neutral-900 text-sm">Line Items & Rates</h3>
            <p className="text-xs text-neutral-500">Add products, parts & automated calculations</p>
          </div>
        </div>

        <div className="text-right">
          <span className="text-[10px] text-neutral-500 font-semibold uppercase tracking-wider block">Subtotal</span>
          <span className="text-sm font-bold text-neutral-900">₹{formatCurrency(subtotal)}</span>
        </div>
      </div>

      {/* Warning message if prices are missing */}
      {hasIncompletePrices && (
        <div className="bg-neutral-100 border border-neutral-300 text-neutral-900 p-3 rounded-xl text-xs font-semibold flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-neutral-700 shrink-0" />
          <span>Please enter Unit Rate (₹) for all items before continuing to Next Step.</span>
        </div>
      )}

      {/* Quick Preset Chips */}
      <div>
        <div className="flex items-center gap-1 text-[11px] font-semibold text-neutral-500 uppercase tracking-wider mb-2">
          <Sparkles className="w-3.5 h-3.5 text-neutral-500" />
          <span>Quick Add Popular Items</span>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {presets.map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => handleAddItem(preset)}
              className="text-xs bg-white border border-neutral-200 hover:border-neutral-400 hover:bg-neutral-50 text-neutral-800 font-medium px-2.5 py-1 rounded-lg transition active:scale-95 flex items-center gap-1"
            >
              <Plus className="w-3 h-3 text-neutral-500" />
              <span>{preset}</span>
            </button>
          ))}
          <button
            type="button"
            onClick={() => setShowAddPreset((prev) => !prev)}
            className="text-xs bg-neutral-900 hover:bg-neutral-800 text-white font-semibold px-2.5 py-1 rounded-lg transition active:scale-95 flex items-center gap-1"
          >
            <Plus className="w-3 h-3" />
            <span>Add New</span>
          </button>
        </div>

        {showAddPreset && (
          <div className="mt-2.5 flex items-center gap-2 bg-white border border-neutral-300 rounded-xl p-2">
            <input
              type="text"
              value={newPresetName}
              onChange={(e) => setNewPresetName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleSaveNewPreset();
                } else if (e.key === 'Escape') {
                  setShowAddPreset(false);
                  setNewPresetName('');
                }
              }}
              placeholder="Enter new popular item name..."
              autoFocus
              className="flex-1 text-xs font-medium px-2.5 py-1.5 rounded-lg border border-neutral-300 text-neutral-900 focus:ring-1 focus:ring-neutral-900 focus:border-neutral-900 outline-none bg-white"
            />
            <button
              type="button"
              onClick={handleSaveNewPreset}
              disabled={!newPresetName.trim()}
              className="px-3 py-1.5 rounded-lg bg-neutral-900 text-white text-xs font-semibold hover:bg-neutral-800 disabled:opacity-40 flex items-center gap-1 transition"
            >
              <Check className="w-3.5 h-3.5" />
              <span>Save</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setShowAddPreset(false);
                setNewPresetName('');
              }}
              className="p-1.5 rounded-lg text-neutral-400 hover:text-neutral-700 hover:bg-neutral-100 transition"
              title="Cancel"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>

      {/* Line Items List */}
      <div className="space-y-3">
        {items.length === 0 ? (
          <div className="bg-white rounded-2xl p-8 text-center border border-dashed border-neutral-300">
            <Layers className="w-10 h-10 text-neutral-300 mx-auto mb-2" />
            <p className="text-sm font-bold text-neutral-800">No items added yet</p>
            <p className="text-xs text-neutral-500 mb-4">Click the button below to add your first line item</p>
            <button
              type="button"
              onClick={() => handleAddItem()}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-neutral-900 text-white font-semibold text-xs rounded-xl hover:bg-neutral-800 active:scale-95 transition"
            >
              <Plus className="w-4 h-4" />
              <span>Add First Item</span>
            </button>
          </div>
        ) : (
          items.map((item, index) => {
            const isMissingRate = item.description.trim().length > 0 && (!item.unitRate || item.unitRate <= 0);

            return (
              <div
                key={item.id || index}
                className={`bg-white rounded-2xl p-3.5 border space-y-3 relative group transition ${
                  isMissingRate ? 'border-neutral-900 ring-1 ring-neutral-900/20' : 'border-neutral-200'
                }`}
              >
                {/* Item Card Header */}
                <div className="flex items-center justify-between">
                  <span className="w-6 h-6 rounded-lg bg-neutral-100 text-neutral-800 font-bold text-xs flex items-center justify-center">
                    #{item.srNo}
                  </span>

                  <div className="flex items-center gap-3">
                    <div className="text-right">
                      <span className="text-[10px] text-neutral-400 font-semibold uppercase">Row Amount</span>
                      <div className="text-sm font-bold text-neutral-900">
                        ₹{formatCurrency(item.amount)}
                      </div>
                    </div>

                    {items.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleRemoveItem(index)}
                        className="p-1.5 rounded-lg text-red-600 hover:bg-red-50 transition active:scale-90"
                        title="Remove Item"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Description */}
                <div>
                  <label className="block text-[11px] font-semibold text-neutral-600 uppercase tracking-wider mb-1">
                    Item Description <span className="text-red-500">*</span>
                  </label>
                  <textarea
                    rows={2}
                    required
                    value={item.description}
                    onChange={(e) => handleItemChange(index, 'description', e.target.value)}
                    placeholder="e.g. 5 HP AC Drive Panel with Schneider VFD and Enclosure"
                    className="w-full text-sm font-medium px-3 py-2 rounded-xl border border-neutral-300 text-neutral-900 focus:ring-1 focus:ring-neutral-900 focus:border-neutral-900 bg-white outline-none resize-none"
                  />
                </div>

                {/* Quantity & Unit Rate Grid */}
                <div className="grid grid-cols-2 gap-3">
                  {/* Quantity */}
                  <div>
                    <label className="block text-[11px] font-semibold text-neutral-600 uppercase tracking-wider mb-1">
                      Quantity <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="number"
                      min="1"
                      step="any"
                      value={item.quantity || ''}
                      onChange={(e) => handleItemChange(index, 'quantity', parseFloat(e.target.value) || 0)}
                      placeholder="1"
                      className="w-full text-base font-bold px-3 py-2 rounded-xl border border-neutral-300 text-neutral-900 focus:ring-1 focus:ring-neutral-900 focus:border-neutral-900 bg-white outline-none text-center"
                    />
                  </div>

                  {/* Unit Rate */}
                  <div>
                    <label className="block text-[11px] font-semibold text-neutral-600 uppercase tracking-wider mb-1 flex items-center justify-between">
                      <span>Unit Rate (₹) <span className="text-red-500">*</span></span>
                      {isMissingRate && <span className="text-neutral-700 text-[10px]">Required</span>}
                    </label>
                    <input
                      type="number"
                      min="1"
                      step="any"
                      value={item.unitRate ? item.unitRate : ''}
                      onChange={(e) => handleItemChange(index, 'unitRate', parseFloat(e.target.value) || 0)}
                      placeholder="Enter price..."
                      className={`w-full text-base font-bold px-3 py-2 rounded-xl border outline-none text-right transition ${
                        isMissingRate
                          ? 'border-neutral-900 bg-neutral-50 focus:ring-1 focus:ring-neutral-900 text-neutral-900'
                          : 'border-neutral-300 bg-white focus:ring-1 focus:ring-neutral-900 focus:border-neutral-900 text-neutral-900'
                      }`}
                    />
                  </div>
                </div>
              </div>
            );
          })
        )}

        {/* Add More Items Button */}
        {items.length > 0 && (
          <button
            type="button"
            onClick={() => handleAddItem()}
            className="w-full py-3 bg-white hover:bg-neutral-50 border border-dashed border-neutral-300 text-neutral-800 font-semibold text-xs rounded-2xl flex items-center justify-center gap-1.5 transition active:scale-[0.99]"
          >
            <Plus className="w-4 h-4 text-neutral-700" />
            <span>Add Another Item</span>
          </button>
        )}
      </div>
    </div>
  );
};
