import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { X, Truck, Star, RefreshCw } from 'lucide-react';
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
  const [busyOrderId, setBusyOrderId] = useState<string | null>(null);
  const [actionNotice, setActionNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Manual Ship + Courier Selection Modal
  const [shippingOrder, setShippingOrder] = useState<any>(null);
  const [courierMeta, setCourierMeta] = useState<{
    pickupPostcode: string;
    deliveryPostcode: string;
    weightKg: number;
    cod: boolean;
  } | null>(null);
  const [availableCouriers, setAvailableCouriers] = useState<any[]>([]);
  const [selectedCourierId, setSelectedCourierId] = useState<number | null>(null);
  const [loadingCouriers, setLoadingCouriers] = useState(false);
  const [courierLoadError, setCourierLoadError] = useState<string | null>(null);
  const [confirmingShip, setConfirmingShip] = useState(false);

  const statusPills = ['All', 'Pending', 'Confirmed', 'Packed', 'Shipped', 'Delivered', 'Cancelled'];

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

  const fetchCouriersForOrder = async (orderId: string) => {
    setLoadingCouriers(true);
    setCourierLoadError(null);
    try {
      const res = await api.adminGetOrderCouriers(orderId);
      if (res.success && res.data) {
        setCourierMeta({
          pickupPostcode: res.data.pickupPostcode,
          deliveryPostcode: res.data.deliveryPostcode,
          weightKg: res.data.weightKg,
          cod: res.data.cod
        });
        const list = res.data.couriers || [];
        setAvailableCouriers(list);
        if (list.length > 0) {
          const preferred =
            list.find((c) => c.recommended) ||
            list.find((c) => c.courierCompanyId === res.data.recommendedCourierId) ||
            list[0];
          setSelectedCourierId(preferred.courierCompanyId);
        } else {
          setSelectedCourierId(null);
        }
      }
    } catch (err: any) {
      setCourierLoadError(err.message || 'Failed to load serviceable couriers from Shiprocket');
      setAvailableCouriers([]);
      setSelectedCourierId(null);
    } finally {
      setLoadingCouriers(false);
    }
  };

  const handleOpenShipDialog = (order: any) => {
    setShippingOrder(order);
    setCourierMeta(null);
    setAvailableCouriers([]);
    setSelectedCourierId(null);
    setCourierLoadError(null);
    void fetchCouriersForOrder(order.id);
  };

  const handleConfirmShip = async () => {
    if (!shippingOrder || !selectedCourierId) return;
    setConfirmingShip(true);
    setActionNotice(null);
    try {
      const res = await api.adminShipOrder(shippingOrder.id, { courierId: selectedCourierId });
      if (res.success) {
        const warningText =
          Array.isArray(res.data?.warnings) && res.data.warnings.length > 0
            ? ` (${res.data.warnings[0]})`
            : '';
        setActionNotice({
          type: 'success',
          text: `${res.message || `Shipment created for #${shippingOrder.orderNumber}`}${warningText}`
        });
        setShippingOrder(null);
        fetchOrders();
      }
    } catch (err: any) {
      setActionNotice({
        type: 'error',
        text: err.message || `Failed to ship #${shippingOrder.orderNumber}`
      });
    } finally {
      setConfirmingShip(false);
    }
  };

  const handleRefreshTracking = async (order: any) => {
    setBusyOrderId(order.id);
    setActionNotice(null);
    try {
      const res = await api.adminRefreshOrderTracking(order.id);
      if (res.success) {
        setActionNotice({
          type: 'success',
          text: res.message || `Tracking synced for #${order.orderNumber}`
        });
        fetchOrders();
      }
    } catch (err: any) {
      setActionNotice({
        type: 'error',
        text: err.message || `Failed to sync tracking for #${order.orderNumber}`
      });
    } finally {
      setBusyOrderId(null);
    }
  };

  const handleOpenLabel = async (order: any) => {
    if (order.shippingLabelUrl) {
      window.open(order.shippingLabelUrl, '_blank', 'noopener,noreferrer');
      return;
    }
    setBusyOrderId(order.id);
    setActionNotice(null);
    try {
      const res = await api.adminGetOrderLabel(order.id);
      if (res.success && res.data?.labelUrl) {
        window.open(res.data.labelUrl, '_blank', 'noopener,noreferrer');
        fetchOrders();
      }
    } catch (err: any) {
      setActionNotice({
        type: 'error',
        text: err.message || `Label unavailable for #${order.orderNumber}`
      });
    } finally {
      setBusyOrderId(null);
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

      {actionNotice && (
        <div
          className={`rounded-xl px-4 py-2.5 text-xs font-semibold flex items-center justify-between border ${
            actionNotice.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-red-50 border-red-200 text-red-700'
          }`}
        >
          <span>{actionNotice.text}</span>
          <button type="button" onClick={() => setActionNotice(null)} className="ml-3 underline">
            Dismiss
          </button>
        </div>
      )}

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
                  Courier: {order.courier || 'Shiprocket'} {order.awbNumber ? `· AWB: ${order.awbNumber}` : ''}
                </div>

                {/* Action buttons matching MA3 */}
                <div className="flex flex-wrap gap-2 pt-2 border-t border-gray-100">
                  <button
                    type="button"
                    onClick={() => navigate(`/orders/${order.orderNumber}`)}
                    className="flex-1 min-w-[70px] py-2 border border-gray-300 hover:bg-gray-50 rounded-lg text-xs font-bold text-gray-800"
                  >
                    View
                  </button>
                  {['Confirmed', 'Packed'].includes(order.status) && !order.awbNumber && (
                    <button
                      type="button"
                      disabled={busyOrderId === order.id}
                      onClick={() => handleOpenShipDialog(order)}
                      className="flex-1 min-w-[70px] py-2 bg-[#174E37] hover:bg-[#113B29] disabled:opacity-60 text-white rounded-lg text-xs font-bold"
                    >
                      Ship
                    </button>
                  )}
                  {(order.srShipmentId || order.shippingLabelUrl) && (
                    <button
                      type="button"
                      disabled={busyOrderId === order.id}
                      onClick={() => handleOpenLabel(order)}
                      className="flex-1 min-w-[70px] py-2 border border-[#174E37] text-[#174E37] rounded-lg text-xs font-bold"
                    >
                      Label
                    </button>
                  )}
                  {order.awbNumber && (
                    <button
                      type="button"
                      disabled={busyOrderId === order.id}
                      onClick={() => handleRefreshTracking(order)}
                      className="flex-1 min-w-[70px] py-2 border border-gray-300 text-gray-700 rounded-lg text-xs font-bold"
                    >
                      Sync
                    </button>
                  )}
                  {canCancel && (
                    <button
                      type="button"
                      onClick={() => handleOpenCancelDialog(order)}
                      className="flex-1 min-w-[90px] py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg text-xs font-bold shadow-xs"
                    >
                      Cancel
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
                  <td className="p-3.5 text-gray-600">
                    <div>{order.courier || 'Shiprocket'}</div>
                    {order.awbNumber && (
                      <div className="text-[10px] font-mono text-gray-400">AWB: {order.awbNumber}</div>
                    )}
                  </td>
                  <td className="p-3.5">
                    <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${getStatusColor(order.status)}`}>
                      {order.status}
                    </span>
                  </td>
                  <td className="p-3.5 text-right space-x-2 whitespace-nowrap">
                    <button
                      onClick={() => navigate(`/orders/${order.orderNumber}`)}
                      className="text-xs text-[#174E37] hover:underline font-bold"
                    >
                      View
                    </button>
                    {['Confirmed', 'Packed'].includes(order.status) && !order.awbNumber && (
                      <button
                        type="button"
                        disabled={busyOrderId === order.id}
                        onClick={() => handleOpenShipDialog(order)}
                        className="text-xs bg-[#174E37] text-white px-2.5 py-1 rounded font-bold hover:bg-[#113B29] disabled:opacity-60"
                      >
                        Ship
                      </button>
                    )}
                    {(order.srShipmentId || order.shippingLabelUrl) && (
                      <button
                        type="button"
                        disabled={busyOrderId === order.id}
                        onClick={() => handleOpenLabel(order)}
                        className="text-xs text-blue-700 hover:underline font-bold"
                      >
                        Label
                      </button>
                    )}
                    {order.awbNumber && (
                      <button
                        type="button"
                        disabled={busyOrderId === order.id}
                        onClick={() => handleRefreshTracking(order)}
                        className="text-xs text-gray-700 hover:underline font-bold"
                      >
                        Sync
                      </button>
                    )}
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

      {/* MANUAL SHIP + COURIER PICKER MODAL */}
      {shippingOrder && (
        <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center p-0 md:p-4">
          <div
            className="fixed inset-0 bg-black/60 transition-opacity backdrop-blur-xs"
            onClick={() => !confirmingShip && setShippingOrder(null)}
          />
          <div className="relative bg-white w-full md:max-w-lg rounded-t-2xl md:rounded-xl p-5 md:p-6 shadow-2xl space-y-4 z-10 max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <Truck className="w-4 h-4 text-[#174E37]" />
                  <h3 className="text-base md:text-lg font-extrabold text-gray-900">
                    Ship Order #{shippingOrder.orderNumber}
                  </h3>
                </div>
                <p className="text-xs text-gray-500 mt-0.5">
                  {shippingOrder.customerName} · {shippingOrder.address?.city || ''} {shippingOrder.address?.pincode ? `- ${shippingOrder.address.pincode}` : ''}
                </p>
              </div>
              <button
                type="button"
                disabled={confirmingShip}
                onClick={() => setShippingOrder(null)}
                className="text-gray-400 hover:text-gray-600 p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {courierMeta && (
              <div className="grid grid-cols-3 gap-2 bg-[#FAF9F6] border border-gray-200 rounded-lg p-2.5 text-[11px]">
                <div>
                  <div className="text-gray-500">Route</div>
                  <div className="font-bold text-gray-900">
                    {courierMeta.pickupPostcode} → {courierMeta.deliveryPostcode}
                  </div>
                </div>
                <div>
                  <div className="text-gray-500">Weight</div>
                  <div className="font-bold text-gray-900">{courierMeta.weightKg} kg</div>
                </div>
                <div>
                  <div className="text-gray-500">Mode</div>
                  <div className="font-bold text-gray-900">{courierMeta.cod ? 'COD' : 'Prepaid'}</div>
                </div>
              </div>
            )}

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-gray-800">Select serviceable courier</span>
                {!loadingCouriers && (
                  <button
                    type="button"
                    onClick={() => fetchCouriersForOrder(shippingOrder.id)}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#174E37] hover:underline"
                  >
                    <RefreshCw className="w-3 h-3" />
                    Refresh rates
                  </button>
                )}
              </div>

              {loadingCouriers ? (
                <div className="space-y-2 py-2">
                  <div className="h-14 bg-gray-100 rounded-lg animate-pulse" />
                  <div className="h-14 bg-gray-100 rounded-lg animate-pulse" />
                  <div className="h-14 bg-gray-100 rounded-lg animate-pulse" />
                </div>
              ) : courierLoadError ? (
                <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-xs text-red-700 space-y-2">
                  <div>{courierLoadError}</div>
                  <button
                    type="button"
                    onClick={() => fetchCouriersForOrder(shippingOrder.id)}
                    className="px-3 py-1 bg-white border border-red-300 rounded font-bold text-red-700 hover:bg-red-50"
                  >
                    Retry
                  </button>
                </div>
              ) : availableCouriers.length === 0 ? (
                <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg text-xs text-amber-800">
                  No serviceable couriers found for this pincode and payment method.
                </div>
              ) : (
                <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                  {availableCouriers.map((c) => {
                    const isSelected = selectedCourierId === c.courierCompanyId;
                    return (
                      <label
                        key={c.courierCompanyId}
                        className={`flex items-center justify-between gap-3 p-3 rounded-lg border cursor-pointer transition-colors ${
                          isSelected
                            ? 'border-[#174E37] bg-emerald-50/60'
                            : 'border-gray-200 hover:border-gray-300 bg-white'
                        }`}
                      >
                        <div className="flex items-start gap-2.5 min-w-0">
                          <input
                            type="radio"
                            name="selectedCourier"
                            checked={isSelected}
                            onChange={() => setSelectedCourierId(c.courierCompanyId)}
                            className="mt-1 accent-[#174E37]"
                          />
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="text-xs font-bold text-gray-900">{c.courierName}</span>
                              {c.recommended && (
                                <span className="text-[10px] font-bold bg-[#174E37] text-white px-1.5 py-0.5 rounded">
                                  Recommended
                                </span>
                              )}
                              <span className="text-[10px] font-semibold bg-gray-100 text-gray-600 px-1.5 py-0.5 rounded">
                                {c.isSurface ? 'Surface' : 'Air'}
                              </span>
                            </div>
                            <div className="flex flex-wrap items-center gap-2 text-[11px] text-gray-500 mt-0.5">
                              <span>
                                {c.etd ? `ETD: ${c.etd}` : `Est. ${c.estimatedDays} day${c.estimatedDays > 1 ? 's' : ''}`}
                              </span>
                              {c.rating ? (
                                <span className="inline-flex items-center gap-0.5 text-amber-600 font-semibold">
                                  <Star className="w-3 h-3 fill-amber-500 text-amber-500" />
                                  {c.rating}
                                </span>
                              ) : null}
                            </div>
                          </div>
                        </div>
                        <div className="text-right flex-shrink-0">
                          <div className="text-sm font-extrabold text-gray-900">Rs. {c.rate}</div>
                          {c.codCharges > 0 && (
                            <div className="text-[10px] text-gray-400">incl. COD Rs. {c.codCharges}</div>
                          )}
                        </div>
                      </label>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3 pt-2 border-t border-gray-100">
              <button
                type="button"
                disabled={confirmingShip}
                onClick={() => setShippingOrder(null)}
                className="w-full py-2.5 rounded-lg border border-gray-300 bg-white text-gray-700 font-bold text-xs hover:bg-gray-50 disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmShip}
                disabled={confirmingShip || loadingCouriers || !selectedCourierId}
                className="w-full py-2.5 rounded-lg bg-[#174E37] hover:bg-[#113B29] text-white font-bold text-xs shadow-sm disabled:opacity-50"
              >
                {confirmingShip ? 'Creating shipment...' : 'Confirm & Ship'}
              </button>
            </div>
          </div>
        </div>
      )}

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
