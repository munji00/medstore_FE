import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { X, Trash2, Plus, Minus, Tag, ArrowRight, Truck, ShieldCheck, ShoppingBag } from 'lucide-react';
import { api } from '../lib/api';
import { launchShiprocketCheckout } from '../lib/shiprocket';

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
  const [isLaunchingCheckout, setIsLaunchingCheckout] = useState(false);

  if (!isOpen) return null;

  const items = cart?.items || [];
  const subtotal = cart?.subtotal || 0;
  const discount = cart?.couponDiscount || 0;
  const delivery = cart?.deliveryFee || 0;
  const total = cart?.total || 0;

  const totalQuantity = items.reduce((sum: number, it: any) => sum + (it.quantity || 1), 0);

  // Calculate total original MRP to show savings
  const totalMrp = items.reduce((sum: number, it: any) => {
    const pPrice = it.price ?? it.product?.price ?? 0;
    const pMrp = it.mrp ?? it.product?.mrp ?? pPrice;
    return sum + (pMrp * (it.quantity || 1));
  }, 0);
  const totalSavings = Math.max(0, (totalMrp - total) + discount);

  const handleUpdateQty = async (productId: string, newQty: number, comboId?: string) => {
    try {
      if (newQty <= 0) {
        await api.removeFromCart(productId, comboId);
      } else {
        await api.updateCartItem(productId, newQty, comboId);
      }
      onRefreshCart();
    } catch (e: any) {
      alert(e.message || 'Failed to update quantity');
    }
  };

  const handleRemove = async (productId: string, comboId?: string) => {
    try {
      await api.removeFromCart(productId, comboId);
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
        className="fixed inset-0 bg-black/60 backdrop-blur-xs transition-opacity cursor-pointer"
        aria-hidden="true"
      />

      {/* Drawer Container - Exactly fits viewport on mobile with no overflow or left-cropping */}
      <div className="fixed inset-y-0 right-0 flex max-w-full w-full sm:w-[450px] z-50 pointer-events-auto">
        <div
          onClick={(e) => e.stopPropagation()}
          className="w-full h-full bg-white shadow-2xl flex flex-col overflow-hidden"
        >
          {/* Header */}
          <div className="p-4 sm:p-5 border-b border-gray-100 flex items-center justify-between bg-white shrink-0">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-full bg-emerald-50 text-[#174E37] flex items-center justify-center">
                <ShoppingBag className="w-4 h-4" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-base sm:text-lg font-black text-gray-900 tracking-tight">
                    Shopping Cart
                  </h2>
                  <span className="bg-emerald-50 text-[#174E37] text-xs font-extrabold px-2 py-0.5 rounded-full border border-emerald-200/70">
                    {totalQuantity} {totalQuantity === 1 ? 'item' : 'items'}
                  </span>
                </div>
              </div>
            </div>

            <button
              onClick={onClose}
              className="w-8 h-8 flex items-center justify-center text-gray-400 hover:text-gray-700 hover:bg-gray-100 rounded-full transition-colors cursor-pointer"
              aria-label="Close cart drawer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Delivery perk / status bar */}
          {items.length > 0 && (
            <div className="px-4 py-2 bg-emerald-50/70 border-b border-emerald-100/80 flex items-center gap-2 text-xs text-emerald-900 font-semibold shrink-0">
              <Truck className="w-4 h-4 text-emerald-700 shrink-0" />
              <span>
                {delivery === 0
                  ? "🎉 You've unlocked FREE standard delivery!"
                  : `Add more items to unlock free delivery`}
              </span>
            </div>
          )}

          {/* Items List */}
          <div className="flex-1 overflow-y-auto p-3 sm:p-4 space-y-3">
            {items.length === 0 ? (
              <div className="text-center py-20 px-4 text-gray-500">
                <div className="w-16 h-16 mx-auto mb-4 bg-emerald-50 text-[#174E37] rounded-full flex items-center justify-center">
                  <Tag className="w-8 h-8" />
                </div>
                <p className="font-bold text-lg text-gray-800">Your cart is empty</p>
                <p className="text-xs sm:text-sm text-gray-500 mt-1 max-w-xs mx-auto">
                  Explore our authentic Ayurvedic formulations and wellness products.
                </p>
                <button
                  onClick={onClose}
                  className="mt-6 px-6 py-2.5 bg-[#174E37] hover:bg-[#123E2C] text-white rounded-xl text-xs font-semibold transition-all shadow-sm cursor-pointer"
                >
                  Start Shopping
                </button>
              </div>
            ) : (
              items.map((item: any) => {
                const itemKey = item.comboId ? `${item.productId}_${item.comboId}` : item.productId;
                const displayName = item.comboName
                  ? `${item.name || item.product?.name} (${item.comboName})`
                  : (item.name || item.product?.name);
                const displayImage = item.image || item.product?.primaryImage || '/dummy-product.jpg';
                const itemPrice = item.price ?? item.product?.price ?? 0;
                const itemMrp = item.mrp ?? item.product?.mrp ?? itemPrice;
                const itemSavings = (itemMrp - itemPrice) * item.quantity;

                return (
                  <div
                    key={itemKey}
                    className="p-3 bg-white rounded-xl border border-gray-150 hover:border-gray-300 transition-all shadow-2xs flex gap-3 relative group"
                  >
                    {/* Item Thumbnail */}
                    <div className="w-18 h-18 sm:w-20 sm:h-20 bg-gray-50 rounded-lg border border-gray-100 p-1 flex items-center justify-center shrink-0 overflow-hidden">
                      <img
                        src={displayImage}
                        alt={displayName}
                        className="w-full h-full object-contain mix-blend-multiply"
                        onError={(e) => { (e.target as HTMLImageElement).src = '/dummy-product.jpg'; }}
                      />
                    </div>

                    {/* Content */}
                    <div className="flex-1 min-w-0 pr-6">
                      <h3 className="text-xs sm:text-sm font-bold text-gray-900 leading-snug line-clamp-2">
                        {displayName}
                      </h3>

                      {item.comboName ? (
                        <div className="inline-flex items-center gap-1 bg-amber-50 text-amber-900 text-[10px] font-bold px-2 py-0.5 rounded-md border border-amber-200/80 mt-1">
                          <span>Pack Bundle</span>
                        </div>
                      ) : (
                        item.product?.dosageForm && (
                          <p className="text-[11px] text-gray-500 font-medium mt-0.5">
                            {item.product?.dosageForm}
                          </p>
                        )
                      )}

                      {/* Stepper & Price Row */}
                      <div className="flex items-center justify-between mt-2.5">
                        {/* Stepper */}
                        <div className="inline-flex items-center bg-gray-50 border border-gray-200 rounded-lg p-0.5">
                          <button
                            type="button"
                            onClick={() => handleUpdateQty(item.productId, item.quantity - 1, item.comboId)}
                            className="w-6 h-6 flex items-center justify-center rounded text-gray-600 hover:text-gray-900 hover:bg-white transition-colors cursor-pointer"
                            aria-label="Decrease quantity"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="w-7 text-center text-xs font-black text-gray-900">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleUpdateQty(item.productId, item.quantity + 1, item.comboId)}
                            className="w-6 h-6 flex items-center justify-center rounded text-gray-600 hover:text-gray-900 hover:bg-white transition-colors cursor-pointer"
                            aria-label="Increase quantity"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>

                        {/* Pricing */}
                        <div className="text-right">
                          <div className="text-sm sm:text-base font-black text-[#174E37]">
                            Rs. {itemPrice * item.quantity}
                          </div>
                          {itemMrp > itemPrice && (
                            <div className="flex items-center justify-end gap-1 text-[11px]">
                              <span className="text-gray-400 line-through">
                                Rs. {itemMrp * item.quantity}
                              </span>
                            </div>
                          )}
                        </div>
                      </div>

                      {itemSavings > 0 && (
                        <div className="text-[10px] text-emerald-700 font-extrabold mt-1">
                          You save Rs. {itemSavings}
                        </div>
                      )}
                    </div>

                    {/* Remove button */}
                    <button
                      type="button"
                      onClick={() => handleRemove(item.productId, item.comboId)}
                      className="absolute top-2.5 right-2.5 p-1 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-md transition-colors cursor-pointer"
                      title="Remove item"
                      aria-label="Remove item"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                );
              })
            )}
          </div>

          {/* Footer & Checkout */}
          {items.length > 0 && (
            <div className="p-4 sm:p-5 border-t border-gray-150 bg-gray-50/80 space-y-3.5 shrink-0">
              {/* Coupon Box */}
              {cart?.couponCode ? (
                <div className="flex items-center justify-between bg-emerald-50 border border-emerald-200/80 p-2.5 rounded-xl text-xs text-emerald-900">
                  <div className="flex items-center gap-2">
                    <Tag className="w-4 h-4 text-emerald-700 shrink-0" />
                    <div>
                      <span className="font-extrabold uppercase tracking-wide">{cart.couponCode}</span>
                      <span className="text-emerald-700 text-[10px] block font-medium">Coupon applied successfully</span>
                    </div>
                  </div>
                  <button
                    onClick={handleRemoveCoupon}
                    className="text-xs text-red-600 hover:text-red-700 font-semibold px-2 py-1 hover:bg-red-50 rounded-md transition-colors cursor-pointer"
                  >
                    Remove
                  </button>
                </div>
              ) : (
                <div>
                  <form onSubmit={handleApplyCoupon} className="flex gap-2">
                    <div className="relative flex-1">
                      <input
                        type="text"
                        placeholder="ENTER COUPON CODE"
                        value={couponInput}
                        onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                        className="w-full bg-white border border-gray-200 rounded-xl px-3 py-2 text-xs font-bold uppercase placeholder:font-normal placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#174E37]/20 focus:border-[#174E37] transition-all"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={isApplying || !couponInput.trim()}
                      className="bg-[#174E37] hover:bg-[#123E2C] disabled:opacity-40 text-white px-4 py-2 rounded-xl text-xs font-semibold transition-all shadow-xs shrink-0 cursor-pointer"
                    >
                      {isApplying ? 'Applying...' : 'Apply'}
                    </button>
                  </form>
                  {couponError && <p className="text-[11px] text-red-600 mt-1 font-semibold">{couponError}</p>}
                </div>
              )}

              {/* Bill Details */}
              <div className="bg-white rounded-xl p-3 border border-gray-150 space-y-2 text-xs text-gray-600">
                <div className="flex justify-between items-center">
                  <span className="text-gray-600">Subtotal</span>
                  <span className="font-bold text-gray-900">Rs. {subtotal}</span>
                </div>

                {discount > 0 && (
                  <div className="flex justify-between items-center text-emerald-700 font-semibold">
                    <span>Coupon Discount</span>
                    <span>- Rs. {discount}</span>
                  </div>
                )}

                <div className="flex justify-between items-center">
                  <span className="text-gray-600">Delivery Fee</span>
                  <span>
                    {delivery === 0 ? (
                      <span className="text-emerald-700 font-extrabold bg-emerald-50 px-2 py-0.5 rounded text-[10px] border border-emerald-200/60">
                        FREE
                      </span>
                    ) : (
                      <span className="font-bold text-gray-900">Rs. {delivery}</span>
                    )}
                  </span>
                </div>

                <div className="border-t border-gray-100 pt-2 flex justify-between items-center">
                  <div>
                    <div className="text-xs font-bold text-gray-500 uppercase tracking-wider">
                      Estimated Total
                    </div>
                    <div className="text-[10px] text-gray-400">Inclusive of all taxes</div>
                  </div>
                  <div className="text-lg font-black text-gray-900">
                    Rs. {total}
                  </div>
                </div>

                {totalSavings > 0 && (
                  <div className="pt-1">
                    <div className="bg-emerald-50/90 text-emerald-800 text-[11px] font-bold px-2.5 py-1.5 rounded-lg text-center border border-emerald-200/60">
                      🎉 You are saving Rs. {totalSavings} on this order!
                    </div>
                  </div>
                )}
              </div>

              {/* Checkout CTA */}
              <button
                type="button"
                disabled={isLaunchingCheckout}
                onClick={async (e) => {
                  setIsLaunchingCheckout(true);
                  try {
                    const launched = await launchShiprocketCheckout({
                      event: e,
                      onFallback: () => {
                        onClose();
                        navigate('/checkout');
                      }
                    });
                    if (launched) {
                      onClose();
                    }
                  } finally {
                    setIsLaunchingCheckout(false);
                  }
                }}
                className="w-full bg-[#174E37] hover:bg-[#123E2C] disabled:opacity-70 active:scale-[0.99] text-white py-3.5 px-4 rounded-xl font-semibold text-sm sm:text-base flex items-center justify-center gap-2 shadow-lg shadow-emerald-950/15 transition-all cursor-pointer"
              >
                <span>{isLaunchingCheckout ? 'Launching Checkout...' : 'Proceed to Checkout'}</span>
                <ArrowRight className="w-4.5 h-4.5" />
              </button>

              {/* Trust markers */}
              <div className="flex items-center justify-center gap-4 text-[11px] text-gray-400 font-medium pt-0.5">
                <span className="flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                  100% Genuine Ayurveda
                </span>
                <span>•</span>
                <span>Secure Checkout</span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
