import React from 'react';
import { X } from 'lucide-react';

interface FilterBottomSheetProps {
  isOpen: boolean;
  onClose: () => void;
  categories: { name: string; count: number }[];
  selectedForms: string[];
  onToggleForm: (form: string) => void;
  selectedAvailability: string;
  onSelectAvailability: (avail: string) => void;
  maxPrice: number;
  onChangeMaxPrice: (val: number) => void;
  onReset: () => void;
  onApply: () => void;
  totalCount: number;
}

export const FilterBottomSheet: React.FC<FilterBottomSheetProps> = ({
  isOpen,
  onClose,
  categories,
  selectedForms,
  onToggleForm,
  selectedAvailability,
  onSelectAvailability,
  maxPrice,
  onChangeMaxPrice,
  onReset,
  onApply,
  totalCount
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 md:hidden flex flex-col justify-end">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/60 transition-opacity backdrop-blur-xs"
        onClick={onClose}
      />

      {/* Bottom Sheet Card matching M7. Filter bottom sheet.png */}
      <div className="relative w-full max-h-[85vh] bg-[#E6ECE4] rounded-t-2xl shadow-2xl flex flex-col z-10 animate-in slide-in-from-bottom duration-300">
        
        {/* Top Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-200">
          <h2 className="text-xl font-bold text-gray-900">Filters</h2>
          <button
            type="button"
            onClick={onClose}
            className="text-sm font-semibold text-gray-700 hover:text-black py-1 px-2"
          >
            Close
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="p-5 space-y-6 overflow-y-auto">
          {/* Category Section */}
          <div>
            <h3 className="text-sm font-bold text-gray-900 mb-3">Category</h3>
            <div className="space-y-3">
              {categories.map((c) => {
                const checked = selectedForms.includes(c.name);
                return (
                  <label
                    key={c.name}
                    className="flex items-center gap-3 cursor-pointer text-sm text-gray-800"
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => onToggleForm(c.name)}
                      className="w-4 h-4 rounded border-gray-300 text-[#174E37] focus:ring-[#174E37]"
                    />
                    <span>
                      {c.name} <span className="text-gray-500">({c.count})</span>
                    </span>
                  </label>
                );
              })}
            </div>
          </div>

          <div className="border-t border-gray-200/80 pt-5">
            {/* Availability Section */}
            <h3 className="text-sm font-bold text-gray-900 mb-3">Availability</h3>
            <div className="space-y-3">
              <label className="flex items-center gap-3 cursor-pointer text-sm text-gray-800">
                <input
                  type="checkbox"
                  checked={selectedAvailability === 'in_stock'}
                  onChange={() => onSelectAvailability('in_stock')}
                  className="w-4 h-4 rounded border-gray-300 text-[#174E37] focus:ring-[#174E37]"
                />
                <span>In stock</span>
              </label>
              <label className="flex items-center gap-3 cursor-pointer text-sm text-gray-800">
                <input
                  type="checkbox"
                  checked={selectedAvailability === 'out_of_stock'}
                  onChange={() => onSelectAvailability('out_of_stock')}
                  className="w-4 h-4 rounded border-gray-300 text-[#174E37] focus:ring-[#174E37]"
                />
                <span>Out of stock</span>
              </label>
            </div>
          </div>

          <div className="border-t border-gray-200/80 pt-5">
            {/* Price Section */}
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-sm font-bold text-gray-900">Price</h3>
              <span className="text-xs font-semibold text-gray-700">
                Up to Rs. {maxPrice.toLocaleString('en-IN')}
              </span>
            </div>
            <div className="border border-dashed border-gray-400/80 rounded-lg p-3 bg-white/50">
              <div className="text-xs text-gray-500 text-center mb-2">
                Range slider Rs. 0 - Rs. 6,000
              </div>
              <input
                type="range"
                min="0"
                max="6000"
                step="50"
                value={maxPrice}
                onChange={(e) => onChangeMaxPrice(Number(e.target.value))}
                className="w-full accent-[#174E37] cursor-pointer"
              />
            </div>
          </div>
        </div>

        {/* Bottom Action Buttons matching M7 */}
        <div className="p-4 bg-white border-t border-gray-200 grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={onReset}
            className="w-full py-2.5 rounded-lg border border-[#174E37] text-[#174E37] font-semibold text-sm hover:bg-emerald-50 transition-colors"
          >
            Reset
          </button>
          <button
            type="button"
            onClick={() => {
              onApply();
              onClose();
            }}
            className="w-full py-2.5 rounded-lg bg-[#174E37] text-white font-semibold text-sm hover:bg-[#123E2C] transition-colors shadow-sm"
          >
            Show {totalCount} items
          </button>
        </div>
      </div>
    </div>
  );
};
