import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Check, FileText, RefreshCw, ExternalLink, X } from 'lucide-react';
import { api, savePlacedOrderNumber } from '../lib/api';
import { InvoiceModal } from '../components/InvoiceModal';

function formatTrackingTimestamp(raw?: string | null): string {
  if (!raw || typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  if (!trimmed) return '';
  const parsed = new Date(trimmed);
  if (Number.isNaN(parsed.getTime())) return trimmed;
  return parsed.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true
  });
}

function stripAwbFromDescription(desc?: string | null, awb?: string | null): string {
  if (!desc || typeof desc !== 'string') return '';
  let clean = desc.replace(/\s*\(AWB:\s*[^)]+\)/gi, '');
  if (awb && awb.trim()) {
    const escaped = awb.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    clean = clean.replace(new RegExp(`\\s*\\(${escaped}\\)`, 'gi'), '');
    clean = clean.replace(new RegExp(`\\bAWB:?\\s*${escaped}\\b`, 'gi'), '');
  }
  return clean.replace(/\s{2,}/g, ' ').replace(/\s+\./g, '.').trim();
}

export const OrderTrackingPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [order, setOrder] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [showInvoiceModal, setShowInvoiceModal] = useState(false);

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
  const timelineSteps: any[] = Array.isArray(order.timeline) ? order.timeline : [];

  return (
    <div className="max-w-3xl mx-auto px-4 md:px-8 py-5 md:py-8 pb-24 md:pb-12">
      {/* Top tracking reference: show AWB in place of My orders / #orderNumber */}
      <div className="text-xs text-gray-500 mb-2 flex items-center gap-1.5">
        {order.awbNumber ? (
          <>
            <span>AWB:</span>
            <span className="font-mono font-semibold text-gray-900">{order.awbNumber}</span>
          </>
        ) : (
          <span className="font-semibold text-gray-900">#{order.orderNumber}</span>
        )}
      </div>

      {/* Title & Live updates header */}
      <div className="mb-5">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-gray-900 tracking-tight">
            Track your order
          </h1>
          <div className="flex flex-wrap items-center gap-3 mt-1.5">
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#174E37] bg-emerald-50 border border-emerald-200/70 px-2.5 py-0.5 rounded-full">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 animate-pulse" />
              <span>Live updates on</span>
            </div>
            <button
              type="button"
              onClick={handleRefreshTracking}
              disabled={refreshingTracking}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#174E37] hover:underline disabled:opacity-60 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${refreshingTracking ? 'animate-spin' : ''}`} />
              <span>{refreshingTracking ? 'Syncing...' : 'Refresh status'}</span>
            </button>
          </div>
          {refreshNotice && (
            <p className="text-xs text-gray-600 mt-1.5">{refreshNotice}</p>
          )}
        </div>
      </div>

      <div className="space-y-4">
        {/* Card 1: Expected Delivery & Clean Vertical Timeline */}
        <div className="bg-white rounded-xl p-5 md:p-6 border border-gray-200/90 shadow-xs space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-gray-100">
            <div className="text-sm font-semibold text-gray-800">
              Expected delivery:{' '}
              <span className="font-bold text-[#174E37]">
                {order.expectedDeliveryDate || '3-5 business days'}
              </span>
            </div>
            {order.placedAt && (
              <div className="text-xs text-gray-500">
                Ordered on {formatTrackingTimestamp(order.placedAt)}
              </div>
            )}
          </div>

          {/* Vertical Stepper: simple green checkmarks + centered dotted connectors + dates */}
          <div>
            {timelineSteps.map((step: any, idx: number) => {
              const isDone = Boolean(step.completed);
              const isCurrent = Boolean(step.isCurrent);
              const isCancelledStep = String(step.status || '').toLowerCase() === 'cancelled';
              const isActive = isDone || isCurrent;
              const nextStep = timelineSteps[idx + 1];
              const isNextActive = Boolean(nextStep?.completed || nextStep?.isCurrent);

              const rawTimestamp =
                step.timestamp ||
                (isActive &&
                ['order placed', 'confirmed', 'order confirmed'].includes(
                  String(step.title || step.status || '').toLowerCase()
                )
                  ? order.placedAt
                  : '');
              const formattedDate = formatTrackingTimestamp(rawTimestamp);

              return (
                <div key={idx} className="flex items-stretch gap-3.5">
                  {/* Left Track Column: Circle centered horizontally with dotted connector below */}
                  <div className="w-6 flex-shrink-0 flex flex-col items-center">
                    <div
                      className={`w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0 transition-colors ${
                        isCancelledStep
                          ? 'bg-red-600 text-white'
                          : isActive
                            ? 'bg-emerald-600 text-white'
                            : 'bg-white border-2 border-gray-300'
                      }`}
                    >
                      {isCancelledStep ? (
                        <X className="w-3.5 h-3.5 stroke-[2.5]" />
                      ) : isActive ? (
                        <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                      ) : null}
                    </div>

                    {idx < timelineSteps.length - 1 && (
                      <div
                        className={`flex-1 w-0 my-1 min-h-6 border-l-2 border-dotted ${
                          isDone && isNextActive ? 'border-emerald-600/70' : 'border-gray-300'
                        }`}
                      />
                    )}
                  </div>

                  {/* Right Content Column */}
                  <div className={`flex-1 min-w-0 pt-0.5 ${idx < timelineSteps.length - 1 ? 'pb-5' : 'pb-0.5'}`}>
                    <h3
                      className={`text-sm font-semibold leading-tight ${
                        isCancelledStep
                          ? 'text-red-700'
                          : isActive
                            ? 'text-gray-900'
                            : 'text-gray-400'
                      }`}
                    >
                      {step.title || step.status}
                    </h3>
                    {formattedDate && (
                      <div className="text-[11px] font-medium text-gray-500 mt-0.5">
                        {formattedDate}
                      </div>
                    )}
                    {(() => {
                      const cleanDescription = stripAwbFromDescription(step.description, order.awbNumber);
                      return cleanDescription ? (
                        <p className={`text-xs mt-0.5 leading-relaxed ${isActive ? 'text-gray-600' : 'text-gray-400'}`}>
                          {cleanDescription}
                        </p>
                      ) : null;
                    })()}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Courier handover link */}
          {(order.courierTrackingUrl || order.courier) && (
            <div className="pt-2 flex flex-wrap items-center gap-3">
              {order.courier && (
                <span className="text-xs font-semibold text-gray-700 bg-gray-100 px-2.5 py-1 rounded-full">
                  Courier: {order.courier}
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
    </div>
  );
};
