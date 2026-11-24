import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Download, AlertTriangle, X, CheckSquare, Square, ChevronDown } from 'lucide-react';
import { api } from '../lib/api';

export const AdminOrdersPage: React.FC = () => {
  const navigate = useNavigate();

  const [orders, setOrders] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);

  // Filters matching Wireframe A3 and MA3
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('All');
  const [payment, setPayment] = useState('All');
  const [courier, setCourier] = useState('All');
  const [page, setPage] = useState(1);

  // Cancel Dialog matching Wireframe A4 & MA4
  const [cancellingOrder, setCancellingOrder] = useState<any>(null);
  const [cancelReason, setCancelReason] = useState('Customer requested cancellation');
  const [internalNote, setInternalNote] = useState('');
  const [refundSource, setRefundSource] = useState(true);
  const [cancelShipment, setCancelShipment] = useState(true);
  const [restock, setRestock] = useState(true);
  const [notify, setNotify] = useState(true);
  const [submittingCancel, setSubmittingCancel] = useState(false);

  const statusPills = ['All', 'Pending', 'Confirmed', 'Shipped', 'Delivered', 'Cancelled'];

  useEffect(() => {
    fetchOrders();
  }, [search, status, payment, courier, page]);

  const fetchOrders = async () => {
    setLoading(true);
    try {
      const params: Record<string, string> = {
        page: page.toString(),
        limit: '10'
      };
      if (search) params.search = search;
      if (status !== 'All') params.status = status;
      if (payment !== 'All') params.payment = payment;
      if (courier !== 'All') params.courier = courier;

      const res = await api.getAdminOrders(params);
      if (res.success) {
        setOrders(res.data);
        setTotal(res.total);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleOpenCancelDialog = (order: any) => {
    setCancellingOrder(order);
    setCancelReason('Customer requested cancellation');
    setInternalNote('');
    setRefundSource(true);
    setCancelShipment(true);
    setRestock(true);
    setNotify(true);
  };

  const handleConfirmCancel = async () => {
    if (!cancellingOrder) return;
    setSubmittingCancel(true);
    try {
      const payload = {
        reason: cancelReason,
        internalNote,
        refundSource,
        cancelShipment,
        restock,
        notify
      };
      await api.adminCancelOrder(cancellingOrder.id, payload);
      setCancellingOrder(null);
      fetchOrders();
    } catch (err: any) {
      alert(err.message || 'Error cancelling order');
    } finally {
      setSubmittingCancel(false);
    }
  };

  const getStatusColor = (st: string) => {
    switch (st) {
      case 'Confirmed':
        return 'bg-emerald-100 text-emerald-800';
      case 'Shipped':
      case 'In transit':
      case 'Out for delivery':
        return 'bg-amber-100 text-amber-800';
      case 'Delivered':
        return 'bg-green-100 text-green-800';
      case 'Cancelled':
      case 'Payment failed':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <div className="space-y-4 md:space-y-6">
      {/* Search & Header (Mobile MA3 + Desktop A3) */}
      <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-xs space-y-3">
        {/* Search input */}
        <div>
          <input
            type="text"
            placeholder="Order number, name or mobile"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-300 rounded-lg text-sm focus:ring-1 focus:ring-[#174E37] outline-none"
          />
        </div>

        {/* Status Pills horizontally scrollable matching MA3 */}
        <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-none">
          {statusPills.map(s => (
            <button
              key={s}
              type="button"
              onClick={() => setStatus(s)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-colors ${
                status === s
                  ? 'bg-[#174E37] text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              {s}
            </button>
          ))}
        </div>

        {/* Secondary filters */}
        <div className="grid grid-cols-2 gap-3 pt-1 border-t border-gray-100">
          <select
            value={payment}
            onChange={(e) => setPayment(e.target.value)}
            className="w-full p-2 border border-gray-300 rounded-lg text-xs font-semibold bg-white"
          >
            <option value="All">Payment: All</option>
            <option value="UPI">Payment: UPI</option>
            <option value="Cards">Payment: Cards</option>
            <option value="COD">Payment: COD</option>
          </select>

          <select
            value={courier}
            onChange={(e) => setCourier(e.target.value)}
            className="w-full p-2 border border-gray-300 rounded-lg text-xs font-semibold bg-white"
          >
            <option value="All">Courier: All</option>
            <option value="Delhivery">Delhivery</option>
            <option value="Shiprocket">Shiprocket</option>
          </select>
        </div>
      </div>

      {/* MOBILE ORDER CARDS (Matching MA3. Orders list.png) */}
      <div className="md:hidden space-y-3">
        {loading ? (
          <div className="p-8 text-center text-xs text-gray-500 bg-white rounded-xl">Loading orders...</div>
        ) : orders.length === 0 ? (
          <div className="p-8 text-center text-xs text-gray-500 bg-white rounded-xl">No orders found</div>
        ) : (
          orders.map((order) => {
            const canCancel = ['Confirmed', 'Packed', 'Shipped', 'In transit'].includes(order.status);

            return (
              <div
                key={order.id}
                className="bg-white rounded-xl border border-gray-200 p-4 shadow-xs space-y-2.5"
              >
                {/* Header row: Order # and Status pill */}
                <div className="flex items-center justify-between">
                  <span className="font-extrabold text-sm text-gray-900">
                    #{order.orderNumber}
                  </span>
                  <span className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full ${getStatusColor(order.status)}`}>
                    {order.status}
                  </span>
                </div>

                {/* Subtitle: Date, Customer, Mobile */}
                <div className="text-xs text-gray-500">
                  {order.placedAt ? new Date(order.placedAt).toLocaleDateString('en-IN') : '21 Nov 2026'} · {order.customerName} · {order.customerMobile}
                </div>

                {/* Items & Amount */}
                <div className="flex items-center justify-between text-xs font-semibold text-gray-800 pt-1">
                  <span>{order.items?.length || 1} items · {order.paymentMethod}</span>
                  <span className="text-sm font-extrabold text-gray-900">Rs. {order.total}</span>
                </div>

                {/* Courier info */}
                <div className="text-[11px] text-gray-500">
                  Courier: {order.courier || 'Delhivery'} {order.awbNumber ? `· ${order.awbNumber}` : ''}
                </div>

                {/* Action buttons matching MA3 */}
                <div className="grid grid-cols-2 gap-2 pt-2 border-t border-gray-100">
                  <button
                    type="button"
                    onClick={() => navigate(`/order-tracking/${order.orderNumber}`)}
                    className="py-2 border border-gray-300 hover:bg-gray-50 rounded-lg text-xs font-bold text-gray-800"
                  >
                    View
                  </button>
                  {canCancel ? (
                    <button
                      type="button"
                      onClick={() => handleOpenCancelDialog(order)}
                      className="py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg text-xs font-bold shadow-xs"
                    >
                      Cancel order
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled
                      className="py-2 border border-gray-200 text-gray-400 rounded-lg text-xs font-semibold cursor-not-allowed"
                    >
                      Cannot cancel
                    </button>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* DESKTOP ORDERS TABLE (Matching Wireframe A3) */}
      <div className="hidden md:block bg-white rounded-xl border border-gray-200 shadow-xs overflow-hidden">
        <table className="w-full text-left text-xs border-collapse">
          <thead>
            <tr className="bg-[#FAF9F6] border-b border-gray-200 text-gray-600 font-bold uppercase tracking-wider">
              <th className="p-3.5">Order #</th>
              <th className="p-3.5">Date</th>
              <th className="p-3.5">Customer</th>
              <th className="p-3.5">Items</th>
              <th className="p-3.5">Total</th>
              <th className="p-3.5">Payment</th>
              <th className="p-3.5">Courier</th>
              <th className="p-3.5">Status</th>
              <th className="p-3.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100 font-medium">
            {orders.map((order) => {
              const canCancel = ['Confirmed', 'Packed', 'Shipped', 'In transit'].includes(order.status);

              return (
                <tr key={order.id} className="hover:bg-gray-50/70">
                  <td className="p-3.5 font-bold text-gray-900">#{order.orderNumber}</td>
                  <td className="p-3.5 text-gray-500">
                    {order.placedAt ? new Date(order.placedAt).toLocaleDateString('en-IN') : '21 Nov 2026'}
                  </td>
                  <td className="p-3.5 text-gray-800">
                    <div>{order.customerName}</div>
                    <div className="text-[10px] text-gray-400">{order.customerMobile}</div>
                  </td>
                  <td className="p-3.5 text-gray-600">{order.items?.length || 1} items</td>
                  <td className="p-3.5 font-extrabold text-gray-900">Rs. {order.total}</td>
                  <td className="p-3.5 text-gray-600">{order.paymentMethod}</td>
                  <td className="p-3.5 text-gray-600">{order.courier || 'Delhivery'}</td>
                  <td className="p-3.5">
                    <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${getStatusColor(order.status)}`}>
                      {order.status}
                    </span>
                  </td>
                  <td className="p-3.5 text-right space-x-2">
                    <button
                      onClick={() => navigate(`/order-tracking/${order.orderNumber}`)}
                      className="text-xs text-[#174E37] hover:underline font-bold"
                    >
                      View
                    </button>
                    {canCancel && (
                      <button
                        onClick={() => handleOpenCancelDialog(order)}
                        className="text-xs text-red-600 hover:underline font-bold"
                      >
                        Cancel
                      </button>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* CANCEL ORDER BOTTOM SHEET FOR MOBILE (MA4) & MODAL FOR DESKTOP (A4) */}
      {cancellingOrder && (
        <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center p-0 md:p-4">
          {/* Backdrop */}
          <div
            className="fixed inset-0 bg-black/60 transition-opacity backdrop-blur-xs"
            onClick={() => setCancellingOrder(null)}
          />

          {/* Card matching Wireframe MA4 (mobile sheet) and A4 (desktop dialog) */}
          <div className="relative w-full md:max-w-md bg-[#FAF9F6] rounded-t-2xl md:rounded-2xl p-5 md:p-6 shadow-2xl z-10 space-y-4 max-h-[90vh] overflow-y-auto">
            {/* Header */}
            <div className="flex items-center justify-between pb-2 border-b border-gray-200">
              <h2 className="text-lg md:text-xl font-extrabold text-gray-900">
                Cancel order #{cancellingOrder.orderNumber}?
              </h2>
              <button
                type="button"
                onClick={() => setCancellingOrder(null)}
                className="text-xs font-bold text-gray-500 hover:text-black py-1 px-2"
              >
                Close
              </button>
            </div>

            {/* Subtitle summary */}
            <div className="text-xs text-gray-700">
              {cancellingOrder.customerName} · Rs. {cancellingOrder.total} · Paid by {cancellingOrder.paymentMethod} ·{' '}
              <span className={`px-2 py-0.5 rounded-full font-bold ${getStatusColor(cancellingOrder.status)}`}>
                {cancellingOrder.status}
              </span>
            </div>

            {/* Warning banner if already shipped matching MA4 */}
            {['Shipped', 'In transit'].includes(cancellingOrder.status) && (
              <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg text-xs text-amber-900 font-medium">
                <strong>Already shipped.</strong> A courier cancellation (RTO) will be raised.
              </div>
            )}

            {/* Reason selector (required) */}
            <div>
              <label className="block text-xs font-bold text-gray-800 mb-1">
                Reason (required)
              </label>
              <select
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
                className="w-full p-2.5 bg-white border border-gray-300 rounded-lg text-xs md:text-sm font-medium outline-none focus:ring-1 focus:ring-[#174E37]"
              >
                <option value="Customer requested cancellation">Customer requested cancellation</option>
                <option value="Out of stock / inventory issue">Out of stock / inventory issue</option>
                <option value="Address unreachable / pin code issue">Address unreachable / pin code issue</option>
                <option value="Suspected fraud or fake order">Suspected fraud or fake order</option>
                <option value="Other administrative reason">Other administrative reason</option>
              </select>
            </div>

            {/* Internal note */}
            <div>
              <label className="block text-xs font-bold text-gray-800 mb-1">
                Internal note
              </label>
              <textarea
                rows={2}
                value={internalNote}
                onChange={(e) => setInternalNote(e.target.value)}
                placeholder="Add optional notes for the audit trail"
                className="w-full p-2.5 bg-white border border-gray-300 rounded-lg text-xs outline-none focus:ring-1 focus:ring-[#174E37]"
              />
            </div>

            {/* 4 Action Checkboxes matching MA4 */}
            <div className="space-y-2.5 pt-1 text-xs text-gray-800">
              <label className="flex items-center gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={refundSource}
                  onChange={(e) => setRefundSource(e.target.checked)}
                  className="rounded text-[#174E37] focus:ring-[#174E37] w-4 h-4"
                />
                <span>Refund Rs. {cancellingOrder.total} to original source</span>
              </label>

              <label className="flex items-center gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={cancelShipment}
                  onChange={(e) => setCancelShipment(e.target.checked)}
                  className="rounded text-[#174E37] focus:ring-[#174E37] w-4 h-4"
                />
                <span>Cancel courier shipment</span>
              </label>

              <label className="flex items-center gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={restock}
                  onChange={(e) => setRestock(e.target.checked)}
                  className="rounded text-[#174E37] focus:ring-[#174E37] w-4 h-4"
                />
                <span>Restock items and restore coupon</span>
              </label>

              <label className="flex items-center gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={notify}
                  onChange={(e) => setNotify(e.target.checked)}
                  className="rounded text-[#174E37] focus:ring-[#174E37] w-4 h-4"
                />
                <span>Notify customer by SMS and email</span>
              </label>
            </div>

            <div className="text-[11px] text-gray-500 italic">
              Saved in the audit log with your name and time.
            </div>

            {/* Buttons matching MA4 */}
            <div className="grid grid-cols-2 gap-3 pt-2">
              <button
                type="button"
                onClick={() => setCancellingOrder(null)}
                className="w-full py-2.5 rounded-lg border border-gray-300 bg-white text-gray-700 font-bold text-xs hover:bg-gray-50"
              >
                Keep order
              </button>
              <button
                type="button"
                onClick={handleConfirmCancel}
                disabled={submittingCancel}
                className="w-full py-2.5 rounded-lg bg-red-600 hover:bg-red-700 text-white font-bold text-xs shadow-sm disabled:opacity-50"
              >
                {submittingCancel ? 'Cancelling...' : 'Confirm'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
