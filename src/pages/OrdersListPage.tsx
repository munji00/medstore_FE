import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Package, ArrowRight, Search } from 'lucide-react';
import { api, savePlacedOrderNumber } from '../lib/api';

export const OrdersListPage: React.FC = () => {
  const navigate = useNavigate();
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [lookupInput, setLookupInput] = useState('');
  const [lookupLoading, setLookupLoading] = useState(false);
  const [lookupError, setLookupError] = useState<string | null>(null);

  useEffect(() => {
    fetchOrders();
  }, []);

  const fetchOrders = async () => {
    setLoading(true);
    try {
      const res = await api.getOrders();
      if (res.success) {
        setOrders(res.data);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleTrackByNumber = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = lookupInput.trim().replace(/^#/, '');
    if (!cleaned) return;
    setLookupLoading(true);
    setLookupError(null);
    try {
      const res = await api.getOrder(cleaned);
      if (res.success && res.data?.orderNumber) {
        savePlacedOrderNumber(res.data.orderNumber);
        navigate(`/orders/${res.data.orderNumber}`);
        return;
      }
      setLookupError(`No order found for "${cleaned}".`);
    } catch (err: any) {
      setLookupError(err.message || `No order found for "${cleaned}".`);
    } finally {
      setLookupLoading(false);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'Delivered':
        return 'bg-emerald-100 text-emerald-800';
      case 'Shipped':
      case 'In transit':
      case 'Out for delivery':
        return 'bg-amber-100 text-amber-800';
      case 'Confirmed':
      case 'Packed':
        return 'bg-blue-100 text-blue-800';
      case 'Cancelled':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 md:px-8 py-8 pb-24 md:pb-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 tracking-tight">My orders</h1>
          <p className="text-xs text-gray-500 mt-1">Track and manage your medicine deliveries</p>
        </div>

        <form onSubmit={handleTrackByNumber} className="flex items-center gap-2 w-full sm:w-auto">
          <div className="relative flex-1 sm:w-64">
            <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={lookupInput}
              onChange={(e) => {
                setLookupInput(e.target.value);
                if (lookupError) setLookupError(null);
              }}
              placeholder="Track Order ID (e.g. SR-479796789)"
              className="w-full pl-9 pr-3 py-2 text-xs bg-white border border-gray-300 rounded-lg focus:outline-none focus:border-[#174E37]"
            />
          </div>
          <button
            type="submit"
            disabled={lookupLoading || !lookupInput.trim()}
            className="px-3.5 py-2 bg-[#174E37] hover:bg-[#123E2C] disabled:opacity-50 text-white text-xs font-semibold rounded-lg transition-colors whitespace-nowrap"
          >
            {lookupLoading ? 'Checking...' : 'Track'}
          </button>
        </form>
      </div>

      {lookupError && (
        <div className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 font-medium">
          {lookupError}
        </div>
      )}

      {loading ? (
        <div className="space-y-4">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="bg-white rounded-lg p-5 h-28 animate-pulse border border-gray-200" />
          ))}
        </div>
      ) : orders.length === 0 ? (
        <div className="bg-white rounded-lg p-12 text-center border border-gray-200">
          <Package className="w-12 h-12 mx-auto text-gray-400 mb-3" />
          <h3 className="font-bold text-gray-800">No orders placed yet</h3>
          <p className="text-xs text-gray-500 mt-1">When you place an order, it will appear here for tracking.</p>
          <button
            onClick={() => navigate('/')}
            className="mt-4 px-4 py-2 bg-[#174E37] text-white rounded text-xs font-bold hover:bg-[#123E2C]"
          >
            Start shopping
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((ord) => (
            <div
              key={ord.id}
              onClick={() => navigate(`/orders/${ord.orderNumber}`)}
              className="bg-white rounded-lg p-5 border border-gray-200/90 shadow-2xs hover:border-[#174E37]/50 hover:shadow-md transition-all cursor-pointer flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="flex items-start gap-4">
                <div className="w-14 h-14 bg-gray-50 rounded border border-gray-100 overflow-hidden flex-shrink-0">
                  <img
                    src={ord.items[0]?.image || '/dummy-product.jpg'}
                    alt=""
                    className="w-full h-full object-contain"
                    onError={(e) => { (e.target as HTMLImageElement).src = '/dummy-product.jpg'; }}
                  />
                </div>
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="font-bold text-sm text-gray-900">
                      Order #{ord.orderNumber}
                    </span>
                    <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${getStatusBadge(ord.status)}`}>
                      {ord.status}
                    </span>
                  </div>
                  <p className="text-xs text-gray-500">
                    Placed on {new Date(ord.placedAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })} · {ord.items.length} {ord.items.length === 1 ? 'item' : 'items'}
                  </p>
                  <p className="text-xs font-semibold text-gray-800 mt-1">
                    Total: Rs. {ord.total} ({ord.paymentMethod})
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3 self-end sm:self-auto">
                <button className="text-xs font-bold text-[#174E37] flex items-center gap-1 hover:underline">
                  <span>Track order</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
