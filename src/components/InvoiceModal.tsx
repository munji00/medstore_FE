import React from 'react';
import { X, Printer } from 'lucide-react';

interface InvoiceModalProps {
  isOpen: boolean;
  onClose: () => void;
  order: any;
}

export const InvoiceModal: React.FC<InvoiceModalProps> = ({ isOpen, onClose, order }) => {
  if (!isOpen || !order) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
      <div className="bg-white rounded-lg shadow-2xl max-w-2xl w-full max-h-[90vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="p-4 border-b flex items-center justify-between bg-gray-50">
          <div className="flex items-center gap-2">
            <h3 className="font-bold text-gray-900">Tax Invoice</h3>
            <span className="text-xs bg-emerald-100 text-emerald-800 font-semibold px-2 py-0.5 rounded">
              GST Compliant
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => window.print()}
              className="p-1.5 text-gray-600 hover:text-gray-900 hover:bg-gray-200 rounded flex items-center gap-1 text-xs font-semibold"
            >
              <Printer className="w-4 h-4" />
              <span>Print</span>
            </button>
            <button
              onClick={onClose}
              className="p-1.5 text-gray-400 hover:text-gray-700 rounded-full hover:bg-gray-200"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Invoice Content */}
        <div className="p-6 overflow-y-auto space-y-6 text-xs text-gray-700">
          <div className="flex justify-between items-start border-b pb-4">
            <div>
              <h2 className="text-lg font-bold text-[#174E37]">MedStore</h2>
              <p className="text-gray-500 mt-0.5">MedStore Health Technologies Pvt. Ltd.</p>
              <p>GSTIN: 29AABCM1234F1Z8</p>
              <p>Drug Licence No: DL-KA-BNG-2024-009182</p>
              <p>MG Road, Bengaluru, Karnataka 560001</p>
            </div>
            <div className="text-right">
              <p className="font-bold text-sm text-gray-900">
                Invoice #{order.orderNumber.replace('ORD-', 'INV-')}
              </p>
              <p>Date: {new Date(order.placedAt).toLocaleDateString('en-IN')}</p>
              <p>Order #{order.orderNumber}</p>
              <p>AWB: {order.awbNumber}</p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 border-b pb-4">
            <div>
              <p className="font-bold text-gray-900 mb-1">Billed & Shipped to:</p>
              <p className="font-semibold text-gray-800">{order.address?.fullName || order.customerName}</p>
              <p>{order.address?.addressLine}</p>
              <p>{order.address?.city}, {order.address?.state} - {order.address?.pincode}</p>
              <p>Phone: {order.address?.phone || order.customerMobile}</p>
            </div>
            <div className="text-right">
              <p className="font-bold text-gray-900 mb-1">Payment Details:</p>
              <p>Method: {order.paymentMethod}</p>
              <p>Status: <span className="font-bold text-emerald-700">{order.paymentStatus}</span></p>
              <p>Courier: {order.courier}</p>
            </div>
          </div>

          {/* Items Table */}
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b bg-gray-50 text-gray-600">
                <th className="py-2 px-2">Item Description</th>
                <th className="py-2 px-2 text-center">Qty</th>
                <th className="py-2 px-2 text-right">Unit Price</th>
                <th className="py-2 px-2 text-right">Tax (12%)</th>
                <th className="py-2 px-2 text-right">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {order.items.map((item: any, idx: number) => {
                const base = Math.round(item.price / 1.12);
                const tax = item.price - base;
                return (
                  <tr key={idx}>
                    <td className="py-2 px-2 font-medium text-gray-900">{item.name}</td>
                    <td className="py-2 px-2 text-center">{item.quantity}</td>
                    <td className="py-2 px-2 text-right">Rs. {base}</td>
                    <td className="py-2 px-2 text-right">Rs. {tax}</td>
                    <td className="py-2 px-2 text-right font-bold">Rs. {item.price * item.quantity}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          {/* Totals */}
          <div className="flex justify-end pt-2">
            <div className="w-64 space-y-1.5 text-right">
              <div className="flex justify-between">
                <span>Subtotal</span>
                <span>Rs. {order.subtotal}</span>
              </div>
              {order.couponDiscount > 0 && (
                <div className="flex justify-between text-emerald-700 font-semibold">
                  <span>Coupon discount</span>
                  <span>- Rs. {order.couponDiscount}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span>Delivery fee</span>
                <span>{order.deliveryFee === 0 ? 'FREE' : `Rs. ${order.deliveryFee}`}</span>
              </div>
              {order.codFee > 0 && (
                <div className="flex justify-between">
                  <span>COD charge</span>
                  <span>Rs. {order.codFee}</span>
                </div>
              )}
              <div className="flex justify-between text-sm font-bold text-gray-900 pt-2 border-t border-gray-200">
                <span>Total Amount Paid</span>
                <span>Rs. {order.total}</span>
              </div>
            </div>
          </div>

          <div className="pt-4 border-t text-[11px] text-gray-400 text-center">
            This is a computer generated invoice and does not require a physical signature.
          </div>
        </div>
      </div>
    </div>
  );
};
