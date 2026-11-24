import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { X, ChevronRight, Package, Truck, RotateCcw, ShieldCheck, HelpCircle, FileText } from 'lucide-react';

interface MobileDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  categories: any[];
  onSelectCategory?: (catSlug: string) => void;
}

export const MobileDrawer: React.FC<MobileDrawerProps> = ({
  isOpen,
  onClose,
  categories,
  onSelectCategory
}) => {
  const navigate = useNavigate();

  if (!isOpen) return null;

  const handleCategorySelect = (name: string) => {
    onClose();
    if (onSelectCategory) {
      onSelectCategory(name);
    } else {
      navigate(`/?category=${encodeURIComponent(name)}`);
    }
  };

  return (
    <div className="fixed inset-0 z-50 md:hidden flex">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/60 transition-opacity backdrop-blur-xs"
        onClick={onClose}
      />

      {/* Drawer */}
      <div className="relative w-4/5 max-w-sm bg-[#174E37] text-white h-full shadow-2xl flex flex-col z-10 overflow-y-auto">
        {/* Header */}
        <div className="p-4 border-b border-emerald-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-full bg-white flex items-center justify-center">
              <span className="w-2.5 h-2.5 rounded-full bg-[#174E37] transform rotate-45" />
            </div>
            <span className="text-xl font-bold tracking-tight">MedStore</span>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-emerald-800 text-emerald-100 transition-colors"
            title="Close menu"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 py-4 px-4 space-y-6">
          {/* Categories section */}
          <div>
            <div className="text-xs font-bold text-emerald-200 uppercase tracking-wider mb-2">
              Browse Categories
            </div>
            <div className="space-y-1">
              <Link
                to="/"
                onClick={onClose}
                className="w-full flex items-center justify-between py-2 px-3 rounded-md hover:bg-emerald-800/60 transition-colors text-sm"
              >
                <span>All Products</span>
                <ChevronRight className="w-4 h-4 text-emerald-300" />
              </Link>
              {categories.map((c) => (
                <button
                  key={c.id || c.slug || c.name}
                  onClick={() => handleCategorySelect(c.name || c.slug)}
                  className="w-full flex items-center justify-between py-2 px-3 rounded-md hover:bg-emerald-800/60 transition-colors text-sm text-left"
                >
                  <span>{c.name}</span>
                  <span className="text-xs text-emerald-300 bg-emerald-900/50 px-2 py-0.5 rounded-full">
                    {c.productCount || c.count || 28}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Quick links */}
          <div className="border-t border-emerald-800/60 pt-4">
            <div className="text-xs font-bold text-emerald-200 uppercase tracking-wider mb-2">
              Orders & Support
            </div>
            <div className="space-y-1 text-sm">
              <Link
                to="/orders"
                onClick={onClose}
                className="flex items-center gap-3 py-2 px-3 rounded-md hover:bg-emerald-800/60 transition-colors"
              >
                <Truck className="w-4 h-4 text-emerald-300" />
                <span>Track Order</span>
              </Link>
              <Link
                to="/orders"
                onClick={onClose}
                className="flex items-center gap-3 py-2 px-3 rounded-md hover:bg-emerald-800/60 transition-colors"
              >
                <RotateCcw className="w-4 h-4 text-emerald-300" />
                <span>Return / Exchange</span>
              </Link>
              <Link
                to="/#help"
                onClick={onClose}
                className="flex items-center gap-3 py-2 px-3 rounded-md hover:bg-emerald-800/60 transition-colors"
              >
                <HelpCircle className="w-4 h-4 text-emerald-300" />
                <span>Customer Support</span>
              </Link>
            </div>
          </div>

          {/* Admin link */}
          <div className="border-t border-emerald-800/60 pt-4">
            <Link
              to="/admin"
              onClick={onClose}
              className="flex items-center justify-between py-2.5 px-3 rounded-md bg-emerald-900/60 hover:bg-emerald-800 transition-colors text-sm font-medium border border-emerald-700/50"
            >
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-300" />
                <span>Admin Portal</span>
              </div>
              <ChevronRight className="w-4 h-4 text-emerald-300" />
            </Link>
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-emerald-800 text-xs text-emerald-200 space-y-1">
          <div>Licensed Online Pharmacy</div>
          <div className="text-emerald-300">DL: 20B/21B-TS-HYD-10928</div>
        </div>
      </div>
    </div>
  );
};
