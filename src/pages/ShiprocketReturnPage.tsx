import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { CheckCircle2, Clock, AlertCircle, RefreshCw, ArrowRight, ShoppingBag } from 'lucide-react';
import { api, savePlacedOrderNumber } from '../lib/api';

interface ShiprocketReturnPageProps {
  onRefreshCart: () => void;
}

export const ShiprocketReturnPage: React.FC<ShiprocketReturnPageProps> = ({ onRefreshCart }) => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  // Untrusted query parameters per Shiprocket spec — used ONLY to trigger backend lookup
  const oid = searchParams.get('oid') || searchParams.get('order_id') || '';

  const [state, setState] = useState<'verifying' | 'pending' | 'success' | 'failed'>('verifying');
  const [order, setOrder] = useState<any>(null);
  const [message, setMessage] = useState('Verifying your order status securely with Shiprocket...');

  const verifyOrder = async (attempt = 1) => {
    if (!oid) {
      setState('failed');
      setMessage('Missing Shiprocket order reference in return URL.');
      return;
    }

    try {
      const res = await api.verifyShiprocketOrder(oid);
      const verifiedStatus = String(res?.data?.verifiedStatus || '').toUpperCase();
      const verifiedOrder = res?.data?.order || null;

      if (verifiedOrder) {
        setOrder(verifiedOrder);
        if (verifiedOrder.orderNumber) {
          savePlacedOrderNumber(verifiedOrder.orderNumber);
        }
      }

      if (verifiedStatus === 'SUCCESS' && verifiedOrder) {
        setState('success');
        setMessage('Order confirmed! Redirecting to tracking...');
        onRefreshCart();
        setTimeout(() => {
          navigate(`/orders/${verifiedOrder.orderNumber}`, { replace: true });
        }, 800);
        return;
      }

      if (verifiedStatus === 'FAILED') {
        setState('failed');
        setMessage('Payment was not completed.');
        setTimeout(() => {
          navigate(`/payment-failed?order=${encodeURIComponent(verifiedOrder?.orderNumber || oid)}`, { replace: true });
        }, 800);
        return;
      }

      // Still INITIATED or CREATED: poll up to 5 times with 2.5s backoff
      if (attempt < 5) {
        setState('pending');
        setMessage('Waiting for payment confirmation from Shiprocket...');
        setTimeout(() => {
          verifyOrder(attempt + 1);
        }, 2500);
      } else {
        setState('pending');
        setMessage('Your payment verification is taking longer than expected. You can retry verification or check My Orders shortly.');
      }
    } catch (err: any) {
      setState('pending');
      setMessage(err.message || 'Unable to verify order right now. Please retry.');
    }
  };

  useEffect(() => {
    verifyOrder(1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [oid]);

  return (
    <div className="min-h-[75vh] bg-[#F0F4EF] flex items-center justify-center px-4 py-12">
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm max-w-md w-full p-8 text-center space-y-5">
        {state === 'verifying' || state === 'pending' ? (
          <div className="w-16 h-16 mx-auto rounded-full bg-amber-50 border border-amber-200 flex items-center justify-center">
            {state === 'verifying' ? (
              <RefreshCw className="w-8 h-8 text-[#174E37] animate-spin" />
            ) : (
              <Clock className="w-8 h-8 text-amber-600" />
            )}
          </div>
        ) : state === 'success' ? (
          <div className="w-16 h-16 mx-auto rounded-full bg-emerald-50 border border-emerald-200 flex items-center justify-center">
            <CheckCircle2 className="w-8 h-8 text-emerald-700" />
          </div>
        ) : (
          <div className="w-16 h-16 mx-auto rounded-full bg-red-50 border border-red-200 flex items-center justify-center">
            <AlertCircle className="w-8 h-8 text-red-600" />
          </div>
        )}

        <div className="space-y-1.5">
          <h1 className="text-xl font-extrabold text-gray-900">
            {state === 'success'
              ? 'Order Verified & Confirmed'
              : state === 'failed'
                ? 'Checkout Not Completed'
                : 'Confirming Your Order'}
          </h1>
          <p className="text-xs sm:text-sm text-gray-600 leading-relaxed">{message}</p>
          {oid && (
            <p className="text-[11px] text-gray-400 font-mono pt-1">
              Ref: {order?.orderNumber || oid}
            </p>
          )}
        </div>

        <div className="space-y-2.5 pt-2">
          {state === 'pending' && oid && (
            <button
              type="button"
              onClick={() => {
                setState('verifying');
                verifyOrder(1);
              }}
              className="w-full py-3 px-4 bg-[#174E37] hover:bg-[#123E2C] text-white rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition-colors"
            >
              <RefreshCw className="w-4 h-4" />
              <span>Check Status Again</span>
            </button>
          )}

          {order?.orderNumber && (
            <button
              type="button"
              onClick={() => navigate(`/orders/${order.orderNumber}`)}
              className="w-full py-3 px-4 bg-[#174E37] hover:bg-[#123E2C] text-white rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition-colors"
            >
              <span>Track Order</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          )}

          <div className="flex items-center justify-center gap-4 text-xs text-gray-600 pt-2">
            <Link to="/orders" className="font-semibold hover:text-[#174E37] hover:underline">
              My Orders
            </Link>
            <span>·</span>
            <Link to="/" className="font-semibold hover:text-[#174E37] hover:underline inline-flex items-center gap-1">
              <ShoppingBag className="w-3.5 h-3.5" />
              Continue Shopping
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};
