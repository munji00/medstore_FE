import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { X, Trash2, Plus, Minus, Tag, ArrowRight } from 'lucide-react';
import { api } from '../lib/api';

interface CartDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  cart: any;
  onRefreshCart: () => void;
}

export const CartDrawer: React.FC<CartDrawerProps> = ({
  isOpen,
  onClose,
  cart,
  onRefreshCart
}) => {
  const navigate = useNavigate();
  const [couponInput, setCouponInput] = useState('');
  const [couponError, setCouponError] = useState('');
  const [isApplying, setIsApplying] = useState(false);

  if (!isOpen) return null;

  const items = cart?.items || [];
  const subtotal = cart?.subtotal || 0;
  const discount = cart?.couponDiscount || 0;
  const delivery = cart?.deliveryFee || 0;
  const total = cart?.total || 0;

  const handleUpdateQty = async (productId: string, newQty: number) => {
    try {
      await api.addToCart(productId, newQty);
      onRefreshCart();
    } catch (e: any) {
      alert(e.message || 'Failed to update quantity');
    }
  };

  const handleRemove = async (productId: string) => {
    try {
      await api.removeFromCart(productId);
      onRefreshCart();
    } catch (e: any) {
      alert(e.message || 'Failed to remove item');
    }
  };

  const handleApplyCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!couponInput.trim()) return;
    setIsApplying(true);
    setCouponError('');
    try {
      await api.applyCoupon(couponInput.trim(), subtotal);
      setCouponInput('');
      onRefreshCart();
    } catch (err: any) {
      setCouponError(err.message || 'Invalid coupon code');
    } finally {
      setIsApplying(false);
    }
  };

  const handleRemoveCoupon = async () => {
    try {
      await api.removeCoupon();
      onRefreshCart();
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-hidden">
      {/* Backdrop */}
      <div
        onClick={onClose}
        className="absolute inset-0 bg-black/40 backdrop-blur-xs transition-opacity"
      />

      {/* Drawer */}
      <div className="absolute inset-y-0 right-0 max-w-full flex pl-10">
        <div className="w-screen max-w-md bg-white shadow-2xl flex flex-col">
          {/* Header */}
          <div className="p-4 border-b border-gray-100 flex items-center justify-between bg-gray-50/50">
            <h2 className="text-lg font-bold text-gray-900">
              Shopping Cart ({items.length})
            </h2>
            <button
              onClick={onClose}
              className="p-1.5 text-gray-400 hover:text-gray-700 rounded-full hover:bg-gray-100"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Items List */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {items.length === 0 ? (
              <div className="text-center py-16 text-gray-500">
                <div className="w-16 h-16 mx-auto mb-4 bg-gray-100 rounded-full flex items-center justify-center text-gray-400">
                  <Tag className="w-8 h-8" />
                </div>
                <p className="font-medium text-base text-gray-700">Your cart is empty</p>
                <p className="text-sm mt-1">Browse our medicines and wellness products to add items.</p>
              </div>
            ) : (
              items.map((item: any) => (
                <div
                  key={item.productId}
                  className="flex gap-3 pb-3 border-b border-gray-100 last:border-b-0"
                >
                  <img
                    src={item.image || '/dummy-product.jpg'}
                    alt={item.name}
                    className="w-16 h-16 object-contain rounded-md bg-gray-50 border border-gray-100 flex-shrink-0"
                    onError={(e) => { (e.target as HTMLImageElement).src = '/dummy-product.jpg'; }}
                  />
                  <div className="flex-1 min-w-0">
                    <h3 className="text-sm font-semibold text-gray-900 truncate">
                      {item.name}
                    </h3>
                    <p className="text-xs text-gray-500">{item.brand}</p>
                    <div className="flex items-center justify-between mt-2">
                      <div className="flex items-center border border-gray-200 rounded">
                        <button
                          onClick={() => handleUpdateQty(item.productId, item.quantity - 1)}
                          className="p-1 hover:bg-gray-100 text-gray-600"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="px-2.5 text-xs font-semibold">{item.quantity}</span>
                        <button
                          onClick={() => handleUpdateQty(item.productId, item.quantity + 1)}
                          className="p-1 hover:bg-gray-100 text-gray-600"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <div className="text-right">
                        <div className="text-sm font-bold text-gray-900">
                          Rs. {item.price * item.quantity}
                        </div>
                        {item.mrp > item.price && (
                          <div className="text-xs text-gray-400 line-through">
                            Rs. {item.mrp * item.quantity}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                  <button
                    onClick={() => handleRemove(item.productId)}
                    className="text-gray-400 hover:text-red-500 self-start p-1"
                    title="Remove item"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))
            )}
          </div>

          {/* Footer & Checkout */}
          {items.length > 0 && (
            <div className="p-4 border-t border-gray-100 bg-gray-50/50 space-y-3">
              {/* Coupon box */}
              {cart?.couponCode ? (
                <div className="flex items-center justify-between bg-emerald-50 border border-emerald-200 p-2.5 rounded text-xs text-emerald-800">
                  <span className="font-semibold">Coupon applied: {cart.couponCode}</span>
                  <button
                    onClick={handleRemoveCoupon}
                    className="text-red-600 hover:underline font-medium"
                  >
                    Remove
                  </button>
                </div>
              ) : (
                <form onSubmit={handleApplyCoupon} className="flex gap-2">
                  <input
                    type="text"
                    placeholder="Coupon code (e.g. WELCOME50)"
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                    className="flex-1 bg-white border border-gray-200 rounded px-3 py-1.5 text-xs uppercase focus:outline-none focus:ring-1 focus:ring-[#174E37]"
                  />
                  <button
                    type="submit"
                    disabled={isApplying}
                    className="bg-[#174E37] text-white px-3 py-1.5 rounded text-xs font-semibold hover:bg-[#123E2C] transition-colors"
                  >
                    Apply
                  </button>
                </form>
              )}
              {couponError && <p className="text-xs text-red-600">{couponError}</p>}

              {/* Price Breakdown */}
              <div className="space-y-1.5 text-xs text-gray-600 pt-1">
                <div className="flex justify-between">
                  <span>Subtotal</span>
                  <span>Rs. {subtotal}</span>
                </div>
                {discount > 0 && (
                  <div className="flex justify-between text-emerald-700 font-medium">
                    <span>Coupon discount</span>
                    <span>- Rs. {discount}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span>Delivery fee</span>
                  <span>{delivery === 0 ? <span className="text-emerald-700 font-medium">FREE</span> : `Rs. ${delivery}`}</span>
                </div>
                <div className="flex justify-between text-sm font-bold text-gray-900 pt-2 border-t border-gray-200">
                  <span>Estimated Total</span>
                  <span>Rs. {total}</span>
                </div>
              </div>

              {/* Checkout Button */}
              <button
                onClick={() => {
                  onClose();
                  navigate('/checkout');
                }}
                className="w-full bg-[#174E37] hover:bg-[#123E2C] text-white py-3 rounded-md font-semibold text-sm flex items-center justify-center gap-2 shadow-sm transition-colors mt-2"
              >
                <span>Proceed to checkout</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
