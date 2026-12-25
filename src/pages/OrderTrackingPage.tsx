import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, Circle, Clock, FileText, AlertCircle, RefreshCw, ExternalLink } from 'lucide-react';
import { api, savePlacedOrderNumber } from '../lib/api';
import { InvoiceModal } from '../components/InvoiceModal';

export const OrderTrackingPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [order, setOrder] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [showInvoiceModal, setShowInvoiceModal] = useState(false);

  // Return Dialog State
  const [showReturnModal, setShowReturnModal] = useState(false);
  const [returnReason, setReturnReason] = useState('Damaged or opened seal upon delivery');
  const [submittingReturn, setSubmittingReturn] = useState(false);

  // Cancel Dialog State
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [cancelReason, setCancelReason] = useState('Ordered by mistake');
  const [refreshingTracking, setRefreshingTracking] = useState(false);
  const [refreshNotice, setRefreshNotice] = useState<string | null>(null);

  useEffect(() => {
    if (id) {
      loadOrder(id);
    }
  }, [id]);

  const loadOrder = async (orderId: string) => {
    setLoading(true);
    try {
      const res = await api.getOrder(orderId);
      if (res.success) {
        setOrder(res.data);
        if (res.data?.orderNumber) {
          savePlacedOrderNumber(res.data.orderNumber);
        }
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleCancelOrder = async () => {
    if (!order) return;
    try {
      const res = await api.cancelOrder(order.id, cancelReason);
      if (res.success) {
        setOrder(res.data);
        setShowCancelModal(false);
      }
    } catch (err: any) {
      alert(err.message || 'Cannot cancel order');
    }
  };

  const handleRefreshTracking = async () => {
    if (!order || refreshingTracking) return;
    setRefreshingTracking(true);
    setRefreshNotice(null);
    try {
      const res = await api.refreshOrderTracking(order.orderNumber || order.id);
      if (res.success) {
        if (res.data?.order) setOrder(res.data.order);
        setRefreshNotice(res.data?.message || 'Tracking synced with courier.');
      }
    } catch (err: any) {
      setRefreshNotice(err.message || 'Could not refresh courier tracking.');
    } finally {
      setRefreshingTracking(false);
    }
  };

  const handleSubmitReturn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!order) return;
    setSubmittingReturn(true);
    try {
      const returnPayload = {
        orderId: order.id,
        items: order.items.map((i: any) => ({
          productId: i.productId,
          productName: i.name,
          quantity: i.quantity,
          price: i.price
        })),
        reason: returnReason
      };
      const res = await api.createReturn(returnPayload);
      if (res.success) {
        alert('Return request placed successfully. Reverse pickup will be arranged.');
        setShowReturnModal(false);
      }
    } catch (err: any) {
      alert(err.message || 'Failed to submit return request');
    } finally {
      setSubmittingReturn(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto px-4 md:px-8 py-12">
        <div className="animate-pulse space-y-6">
          <div className="h-6 bg-gray-200 rounded w-1/4" />
          <div className="h-64 bg-gray-200 rounded-xl" />
          <div className="h-32 bg-gray-200 rounded-xl" />
        </div>
      </div>
    );
  }

  if (!order) {
    return (
      <div className="max-w-4xl mx-auto px-4 md:px-8 py-16 text-center">
        <h2 className="text-xl font-bold text-gray-900">Order not found</h2>
        <button
          onClick={() => navigate('/orders')}
          className="mt-4 px-4 py-2 bg-[#174E37] text-white rounded font-medium"
        >
          View all orders
        </button>
      </div>
    );
  }

  const isCancelled = order.status === 'Cancelled';
  const isDelivered = order.status === 'Delivered';
  const canCancel = ['Pending payment', 'Confirmed', 'Packed'].includes(order.status);
  const canReturn = isDelivered && order.items.some((i: any) => i.isReturnable);

  return (
    <div className="max-w-3xl mx-auto px-4 md:px-8 py-4 md:py-6 pb-24 md:pb-12">
      {/* Breadcrumb matching M4. Order tracking.png */}
      <nav className="text-xs text-gray-500 mb-2 flex items-center gap-1.5">
        <Link to="/orders" className="hover:text-gray-800">My orders</Link>
        <span>/</span>
        <span className="text-gray-900 font-medium">#{order.orderNumber}</span>
      </nav>

      {/* Title & Live updates badge */}
      <div className="flex items-center justify-between mb-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-extrabold text-gray-900 tracking-tight">
            Track your order
          </h1>
          <div className="flex flex-wrap items-center gap-3 mt-1">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-800">
              <span className="w-2 h-2 rounded-full bg-emerald-600 animate-pulse" />
              <span>Live updates on</span>
            </div>
            <button
              type="button"
              onClick={handleRefreshTracking}
              disabled={refreshingTracking}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#174E37] hover:underline disabled:opacity-60"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${refreshingTracking ? 'animate-spin' : ''}`} />
              <span>{refreshingTracking ? 'Syncing...' : 'Refresh status'}</span>
            </button>
          </div>
          {refreshNotice && (
            <p className="text-[11px] text-gray-600 mt-1">{refreshNotice}</p>
          )}
        </div>

        {canCancel && (
          <button
            onClick={() => setShowCancelModal(true)}
            className="text-xs font-bold text-red-600 border border-red-300 hover:bg-red-50 px-3 py-1.5 rounded-lg transition-colors"
          >
            Cancel order
          </button>
        )}
      </div>

      <div className="space-y-4">
        {/* Card 1: Expected Delivery & Vertical Stepper matching M4 */}
        <div className="bg-white rounded-xl p-5 md:p-6 border border-gray-200 shadow-xs space-y-5">
          <div className="text-sm font-bold text-gray-900">
            Expected delivery: <span className="text-[#174E37]">{order.expectedDeliveryDate || '3-5 business days'}</span>
          </div>

          {/* Stepper matching M4 */}
          <div className="space-y-6 relative pl-7 before:content-[''] before:absolute before:left-3 before:top-2 before:bottom-2 before:w-0.5 before:bg-gray-200">
            {order.timeline?.map((step: any, idx: number) => {
              const isDone = step.completed;
              const isCurrent = step.isCurrent;

              return (
                <div key={idx} className="relative flex items-start">
                  {/* Step Dot */}
                  <div
                    className={`absolute -left-7 top-0.5 w-5 h-5 rounded-full flex items-center justify-center transition-all ${
                      isDone || isCurrent
                        ? 'bg-[#174E37] text-white ring-4 ring-emerald-50'
                        : 'bg-white border-2 border-gray-300'
                    }`}
                  >
                    {isDone && <CheckCircle2 className="w-3.5 h-3.5" />}
                  </div>

                  <div className="flex-1">
                    <h3 className={`text-sm font-bold ${isDone || isCurrent ? 'text-gray-900' : 'text-gray-400'}`}>
                      {step.title}
                    </h3>
                    {step.description && (
                      <p className={`text-xs mt-0.5 ${isDone || isCurrent ? 'text-gray-600' : 'text-gray-400'}`}>
                        {step.description}
                      </p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Courier handover link */}
          {(order.courierTrackingUrl || order.awbNumber || order.courier) && (
            <div className="pt-2 flex flex-wrap items-center gap-3">
              {order.courier && (
                <span className="text-xs font-semibold text-gray-700 bg-gray-100 px-2.5 py-1 rounded-full">
                  Courier: {order.courier}
                </span>
              )}
              {order.awbNumber && (
                <span className="text-xs font-mono text-gray-700 bg-gray-50 border border-gray-200 px-2.5 py-1 rounded-full">
                  AWB: {order.awbNumber}
                </span>
              )}
              {order.courierTrackingUrl && (
                <a
                  href={order.courierTrackingUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="text-xs md:text-sm font-semibold text-[#174E37] hover:underline inline-flex items-center gap-1"
                >
                  <span>Track on courier site</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}
            </div>
          )}

          {Array.isArray(order.trackingScans) && order.trackingScans.length > 0 && (
            <div className="pt-3 border-t border-gray-100">
              <div className="text-xs font-bold text-gray-800 mb-2">Live Courier Scans</div>
              <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                {order.trackingScans.map((scan: any, idx: number) => (
                  <div key={idx} className="flex items-start justify-between gap-3 text-xs border-b border-gray-50 pb-1.5 last:border-b-0">
                    <div>
                      <div className="font-semibold text-gray-800">{scan.activity || scan.status}</div>
                      {scan.location && <div className="text-[11px] text-gray-500">{scan.location}</div>}
                    </div>
                    {scan.date && (
                      <div className="text-[11px] text-gray-400 whitespace-nowrap">{scan.date}</div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {isCancelled && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-xs text-red-700">
              <strong>Order Cancelled:</strong> {order.cancellationReason || 'Cancelled upon request.'}
            </div>
          )}
        </div>

        {/* Card 2: Items matching M4 */}
        <div className="bg-white rounded-xl p-5 border border-gray-200 shadow-xs">
          <h2 className="text-sm font-bold text-gray-900 mb-3">Items</h2>
          <div className="space-y-3">
            {order.items?.map((item: any) => (
              <div key={item.productId} className="flex items-center gap-3">
                <img
                  src={item.image || '/dummy-product.jpg'}
                  alt={item.name}
                  className="w-12 h-12 rounded-lg object-contain bg-gray-50 flex-shrink-0"
                  onError={(e) => { (e.target as HTMLImageElement).src = '/dummy-product.jpg'; }}
                />
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-bold text-gray-900 truncate">{item.name}</div>
                  <div className="text-xs text-gray-500">
                    Qty {item.quantity} · Rs. {item.price}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Card 3: Delivery address matching M4 */}
        <div className="bg-white rounded-xl p-5 border border-gray-200 shadow-xs">
          <h2 className="text-sm font-bold text-gray-900 mb-1.5">Delivery address</h2>
          <div className="text-xs text-gray-700 leading-relaxed">
            <div className="font-semibold text-gray-900">{order.address?.fullName || order.customerName}</div>
            <div>{order.address?.addressLine || [order.address?.line1, order.address?.line2].filter(Boolean).join(', ')}</div>
            <div>{order.address?.city}, {order.address?.state} - {order.address?.pincode}</div>
            <div className="text-gray-500 mt-0.5">Phone: {order.address?.phone || order.customerMobile}</div>
          </div>
        </div>

        {/* Card 4: Payment & Invoice matching M4 */}
        <div className="bg-white rounded-xl p-5 border border-gray-200 shadow-xs space-y-4">
          <div className="flex items-center justify-between text-xs md:text-sm">
            <span className="text-gray-600">Payment</span>
            <span className="font-bold text-gray-900">{order.paymentMethod}</span>
          </div>
          <div className="flex items-center justify-between text-sm md:text-base border-t border-gray-100 pt-3">
            <span className="font-extrabold text-gray-900">Total</span>
            <span className="font-extrabold text-gray-900">Rs. {order.total}</span>
          </div>

          <button
            type="button"
            onClick={() => setShowInvoiceModal(true)}
            className="w-full py-2.5 rounded-lg border border-[#174E37] text-[#174E37] hover:bg-emerald-50 font-bold text-sm transition-colors flex items-center justify-center gap-2"
          >
            <FileText className="w-4 h-4" />
            <span>Download Invoice</span>
          </button>
        </div>
      </div>

      {/* Invoice Modal */}
      {showInvoiceModal && (
        <InvoiceModal isOpen={showInvoiceModal} order={order} onClose={() => setShowInvoiceModal(false)} />
      )}

      {/* Cancel Order Dialog */}
      {showCancelModal && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl max-w-md w-full p-6 space-y-4 shadow-xl">
            <h3 className="text-lg font-bold text-gray-900">Cancel Order #{order.orderNumber}?</h3>
            <p className="text-xs text-gray-600">
              Please select a cancellation reason. Once cancelled, your refund (if paid online) will be processed immediately.
            </p>
            <select
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
              className="w-full p-2.5 border rounded-lg text-sm bg-white"
            >
              <option value="Ordered by mistake">Ordered by mistake</option>
              <option value="Found cheaper elsewhere">Found cheaper elsewhere</option>
              <option value="Delivery delayed">Delivery delayed</option>
              <option value="Doctor changed prescription">Doctor changed prescription</option>
            </select>
            <div className="flex justify-end gap-3 pt-2">
              <button
                onClick={() => setShowCancelModal(false)}
                className="px-4 py-2 border rounded-lg text-xs font-semibold text-gray-700 hover:bg-gray-50"
              >
                Keep Order
              </button>
              <button
                onClick={handleCancelOrder}
                className="px-4 py-2 bg-red-600 text-white rounded-lg text-xs font-bold hover:bg-red-700"
              >
                Confirm Cancellation
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
